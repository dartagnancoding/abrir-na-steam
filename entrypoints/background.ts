import { browser, type Runtime } from 'wxt/browser';
import { defineBackground } from 'wxt/sandbox';
import type { ExtensionMessage } from '../src/types/messages';
import { type ExtensionSettings, DEFAULT_SETTINGS, SETTINGS_STORAGE_KEY } from '../src/types/settings';
import { BrowserOnlyPasses } from '../src/utils/navigation';
import { buildSteamProtocolUrl, resolveAddressBarTarget } from '../src/utils/steam-url';
import { loadExtensionSettings } from '../src/utils/storage';

const BROWSER_ONLY_PASS_VALIDITY_MILLISECONDS = 10_000;
const LEFTOVER_TAB_CHECK_DELAY_MILLISECONDS = 800;

export default defineBackground(() => {
  let cachedSettings: ExtensionSettings = { ...DEFAULT_SETTINGS };
  const browserOnlyPasses = new BrowserOnlyPasses(BROWSER_ONLY_PASS_VALIDITY_MILLISECONDS);

  // Inicializa configurações
  void loadExtensionSettings().then((settings) => {
    cachedSettings = settings;
  });

  // Atualiza cache quando opções mudam
  browser.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'sync' && changes[SETTINGS_STORAGE_KEY]) {
      cachedSettings = {
        ...DEFAULT_SETTINGS,
        ...(changes[SETTINGS_STORAGE_KEY].newValue as Partial<ExtensionSettings>),
      };
    }
  });

  // MV3 (Chrome) expõe action; MV2 (Firefox/Zen) expõe browserAction
  const toolbarAction = browser.action ?? browser.browserAction;
  toolbarAction?.onClicked.addListener(() => {
    void browser.runtime.openOptionsPage();
  });

  browser.runtime.onMessage.addListener((rawMessage: unknown, sender: Runtime.MessageSender) => {
    const message = rawMessage as ExtensionMessage;
    if (message.type === 'grant-browser-only-pass') {
      browserOnlyPasses.grant(Date.now());
      return;
    }

    if (message.type === 'open-address-bar-url') {
      const tabId = sender.tab?.id;
      if (tabId === undefined) {
        return;
      }
      if (browserOnlyPasses.consume(Date.now())) {
        return;
      }
      if (!cachedSettings.interceptTypedUrls) {
        return;
      }
      const appTargetUrl = resolveAddressBarTarget(message.url, cachedSettings);
      if (!appTargetUrl) {
        return;
      }
      void openTabUrlInSteam(tabId, message.url, appTargetUrl);
    }
  });

  async function openTabUrlInSteam(tabId: number, pageUrl: string, appTargetUrl: string): Promise<void> {
    try {
      // Dispara o app da Steam atualizando a aba para o protocolo steam://
      await browser.tabs.update(tabId, { url: buildSteamProtocolUrl(appTargetUrl) });
    } catch (error) {
      console.warn('[Abrir na Steam] Erro ao abrir URL da barra de endereços no app:', error);
      return;
    }

    // Desfaz a navegação na aba: volta à página anterior ou fecha a aba se ela não tiver histórico.
    // A aba continua mostrando a página da Steam depois do steam://, por isso a comparação com pageUrl.
    setTimeout(() => void undoLeftoverTab(tabId, pageUrl), LEFTOVER_TAB_CHECK_DELAY_MILLISECONDS);
  }

  async function isLeftoverTab(tabId: number, pageUrl: string): Promise<boolean> {
    const tab = await browser.tabs.get(tabId);
    return !tab.url || tab.url === pageUrl || tab.url.startsWith('steam://') || tab.url.startsWith('about:blank');
  }

  async function undoLeftoverTab(tabId: number, pageUrl: string): Promise<void> {
    try {
      if (!(await isLeftoverTab(tabId, pageUrl))) {
        return;
      }
      // Numa aba sem histórico o goBack não faz nada (no Zen, nem falha): confere a aba depois
      // e fecha se ela continuar na mesma página
      browser.tabs.goBack(tabId).catch(() => undefined);
      setTimeout(async () => {
        try {
          if (await isLeftoverTab(tabId, pageUrl)) {
            await browser.tabs.remove(tabId);
          }
        } catch {
          // Aba já fechada
        }
      }, LEFTOVER_TAB_CHECK_DELAY_MILLISECONDS);
    } catch {
      // Aba já fechada
    }
  }
});
