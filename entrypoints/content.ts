import { browser } from 'wxt/browser';
import { defineContentScript } from 'wxt/sandbox';
import { DEFAULT_SETTINGS, type ExtensionSettings, SETTINGS_STORAGE_KEY } from '../src/types/settings';
import type { ExtensionMessage } from '../src/types/messages';
import { isAddressBarArrival, toNavigationKind } from '../src/utils/navigation';
import { buildSteamProtocolUrl, isEligibleSteamUrl, resolveAddressBarTarget } from '../src/utils/steam-url';
import { loadExtensionSettings } from '../src/utils/storage';

export default defineContentScript({
  matches: ['*://*/*'],
  runAt: 'document_start',
  main() {
    let currentSettings: ExtensionSettings = { ...DEFAULT_SETTINGS };
    let activeAttemptCleanup: (() => void) | null = null;

    // Carrega as configurações salvas e, se esta página veio da barra de endereços, manda para o app
    void loadExtensionSettings().then((loadedSettings) => {
      currentSettings = loadedSettings;
      void handleAddressBarArrival();
    });

    // Escuta atualizações de configurações em tempo real
    browser.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === 'sync' && changes[SETTINGS_STORAGE_KEY]) {
        currentSettings = {
          ...DEFAULT_SETTINGS,
          ...(changes[SETTINGS_STORAGE_KEY].newValue as Partial<ExtensionSettings>),
        };
      }
    });

    // Escuta cliques na fase de captura para interceptação prioritária
    document.addEventListener('click', handleDocumentClick, true);
    // Botão do meio abre no navegador: a aba nova não pode ser confundida com URL colada na barra
    document.addEventListener('auxclick', handleBrowserOnlyLinkOpen, true);

    function sendToBackground(message: ExtensionMessage): void {
      try {
        void browser.runtime.sendMessage(message);
      } catch (error) {
        console.warn('[Abrir na Steam] Falha ao falar com o script de fundo:', error);
      }
    }

    function readCurrentNavigationKind() {
      const navigationEntry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
      return toNavigationKind(navigationEntry?.type, performance.navigation?.type);
    }

    async function waitUntilPageIsShown(): Promise<void> {
      // O Chrome pré-carrega URLs da barra antes do Enter; só age quando a página aparece de fato
      const prerenderingDocument = document as Document & { prerendering?: boolean };
      if (!prerenderingDocument.prerendering) {
        return;
      }
      await new Promise<void>((resolve) => {
        document.addEventListener('prerenderingchange', () => resolve(), { once: true });
      });
    }

    async function handleAddressBarArrival(): Promise<void> {
      if (!currentSettings.isEnabled || !currentSettings.interceptTypedUrls) {
        return;
      }
      if (!resolveAddressBarTarget(location.href, currentSettings)) {
        return;
      }
      await waitUntilPageIsShown();
      const cameFromAddressBar = isAddressBarArrival({
        navigationKind: readCurrentNavigationKind(),
        referrer: document.referrer,
        isTopFrame: window.top === window,
      });
      if (!cameFromAddressBar) {
        return;
      }
      sendToBackground({ type: 'open-address-bar-url', url: location.href });
    }

    function findEligibleSteamLinkUrl(event: MouseEvent): string | null {
      const targetElement = event.target as HTMLElement | null;
      const anchorElement = targetElement?.closest('a') as HTMLAnchorElement | null;
      if (!anchorElement || !anchorElement.href) {
        return null;
      }

      // Ignora links marcados para download
      if (anchorElement.hasAttribute('download')) {
        return null;
      }

      return isEligibleSteamUrl(anchorElement.href, currentSettings) ? anchorElement.href : null;
    }

    function handleBrowserOnlyLinkOpen(event: MouseEvent): void {
      if (event.button === 2 || !findEligibleSteamLinkUrl(event)) {
        return;
      }
      sendToBackground({ type: 'grant-browser-only-pass' });
    }

    function handleDocumentClick(event: MouseEvent): void {
      // Se a extensão estiver desativada globalmente, não interfere
      if (!currentSettings.isEnabled) {
        return;
      }

      // Permite cliques que não sejam o botão principal esquerdo (ex: botão do meio para nova aba)
      if (event.button !== 0) {
        return;
      }

      // Respeita teclas modificadoras do navegador (Ctrl/Cmd para nova aba, Shift para nova janela, Alt para download)
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
        handleBrowserOnlyLinkOpen(event);
        return;
      }

      const destinationUrl = findEligibleSteamLinkUrl(event);
      if (!destinationUrl) {
        return;
      }

      // Intercepta a navegação padrão do navegador
      event.preventDefault();
      event.stopPropagation();

      // Cancela tentativa anterior ainda pendente, se houver
      if (activeAttemptCleanup) {
        activeAttemptCleanup();
        activeAttemptCleanup = null;
      }

      activeAttemptCleanup = launchSteamWithFallback(destinationUrl, currentSettings.fallbackTimeoutMilliseconds);
    }

    /**
     * Tenta abrir a URL no aplicativo desktop da Steam via protocolo steam://openurl/.
     * Se o aplicativo não roubar o foco ou a janela não perder foco dentro de timeoutMs,
     * executa o fallback abrindo a URL no navegador.
     * Retorna uma função de cancelamento e limpeza.
     */
    function launchSteamWithFallback(targetUrl: string, timeoutMilliseconds: number): () => void {
      const steamProtocolUrl = buildSteamProtocolUrl(targetUrl);
      let appLaunchedSuccessfully = false;
      let hasFinished = false;

      // Cria um iframe invisível para invocar o protocolo sem recarregar nem alterar a página atual
      const hiddenIframe = document.createElement('iframe');
      hiddenIframe.style.display = 'none';
      hiddenIframe.setAttribute('aria-hidden', 'true');
      hiddenIframe.src = steamProtocolUrl;

      const markAppAsLaunched = (): void => {
        appLaunchedSuccessfully = true;
        cleanup();
      };

      const handleWindowBlur = (): void => {
        markAppAsLaunched();
      };

      const handleVisibilityChange = (): void => {
        if (document.hidden) {
          markAppAsLaunched();
        }
      };

      const handlePageHide = (): void => {
        markAppAsLaunched();
      };

      window.addEventListener('blur', handleWindowBlur);
      document.addEventListener('visibilitychange', handleVisibilityChange);
      window.addEventListener('pagehide', handlePageHide);

      const fallbackTimerId = window.setTimeout(() => {
        cleanup();

        // Se a janela manteve o foco o tempo todo, o cliente Steam não respondeu
        if (!appLaunchedSuccessfully) {
          console.warn('[Abrir na Steam] App da Steam não respondeu dentro de', timeoutMilliseconds, 'ms. Executando fallback para o navegador.');
          sendToBackground({ type: 'grant-browser-only-pass' });
          window.location.href = targetUrl;
        }
      }, timeoutMilliseconds);

      const cleanup = (): void => {
        if (hasFinished) {
          return;
        }
        hasFinished = true;

        window.removeEventListener('blur', handleWindowBlur);
        document.removeEventListener('visibilitychange', handleVisibilityChange);
        window.removeEventListener('pagehide', handlePageHide);
        clearTimeout(fallbackTimerId);

        if (hiddenIframe.parentNode) {
          hiddenIframe.parentNode.removeChild(hiddenIframe);
        }

        if (activeAttemptCleanup === cleanup) {
          activeAttemptCleanup = null;
        }
      };

      // Garante que o iframe seja inserido após o DOM estar pronto
      if (document.body) {
        document.body.appendChild(hiddenIframe);
      } else {
        document.documentElement.appendChild(hiddenIframe);
      }

      return cleanup;
    }
  },
});
