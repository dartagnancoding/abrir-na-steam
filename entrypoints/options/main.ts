import { DEFAULT_SETTINGS, type ExtensionSettings } from '../../src/types/settings';
import { buildSteamProtocolUrl } from '../../src/utils/steam-url';
import { loadExtensionSettings, saveExtensionSettings } from '../../src/utils/storage';

const TEST_STEAM_URL = 'https://store.steampowered.com/app/1086940/';

document.addEventListener('DOMContentLoaded', async () => {
  const toggleEnabledInput = document.getElementById('toggle-enabled') as HTMLInputElement;
  const domainStoreInput = document.getElementById('domain-store') as HTMLInputElement;
  const domainCommunityInput = document.getElementById('domain-community') as HTMLInputElement;
  const domainHelpInput = document.getElementById('domain-help') as HTMLInputElement;
  const toggleTypedUrlsInput = document.getElementById('toggle-typed-urls') as HTMLInputElement;
  const timeoutRangeInput = document.getElementById('timeout-range') as HTMLInputElement;
  const timeoutValueSpan = document.getElementById('timeout-value') as HTMLSpanElement;
  const saveIndicator = document.getElementById('save-indicator') as HTMLDivElement;
  const btnTest = document.getElementById('btn-test') as HTMLButtonElement;
  const testFeedback = document.getElementById('test-feedback') as HTMLDivElement;

  // Carrega configurações persistidas
  const initialSettings = await loadExtensionSettings();

  toggleEnabledInput.checked = initialSettings.isEnabled;
  domainStoreInput.checked = initialSettings.interceptStore;
  domainCommunityInput.checked = initialSettings.interceptCommunity;
  domainHelpInput.checked = initialSettings.interceptHelp;
  toggleTypedUrlsInput.checked = initialSettings.interceptTypedUrls;
  timeoutRangeInput.value = String(initialSettings.fallbackTimeoutMilliseconds);
  timeoutValueSpan.textContent = String(initialSettings.fallbackTimeoutMilliseconds);

  let currentSettings: ExtensionSettings = { ...initialSettings };

  function showSaveFeedback(): void {
    saveIndicator.textContent = 'Salvo!';
    saveIndicator.style.opacity = '1';
    window.setTimeout(() => {
      saveIndicator.textContent = 'Sincronizado';
    }, 1200);
  }

  async function persistChanges(): Promise<void> {
    currentSettings = {
      isEnabled: toggleEnabledInput.checked,
      interceptStore: domainStoreInput.checked,
      interceptCommunity: domainCommunityInput.checked,
      interceptHelp: domainHelpInput.checked,
      interceptTypedUrls: toggleTypedUrlsInput.checked,
      fallbackTimeoutMilliseconds: Number(timeoutRangeInput.value),
    };

    await saveExtensionSettings(currentSettings);
    showSaveFeedback();
  }

  // Eventos de alteração dos inputs
  toggleEnabledInput.addEventListener('change', persistChanges);
  domainStoreInput.addEventListener('change', persistChanges);
  domainCommunityInput.addEventListener('change', persistChanges);
  domainHelpInput.addEventListener('change', persistChanges);
  toggleTypedUrlsInput.addEventListener('change', persistChanges);

  timeoutRangeInput.addEventListener('input', () => {
    timeoutValueSpan.textContent = timeoutRangeInput.value;
  });
  timeoutRangeInput.addEventListener('change', persistChanges);

  // Botão de Teste Interativo
  btnTest.addEventListener('click', () => {
    const timeout = Number(timeoutRangeInput.value) || DEFAULT_SETTINGS.fallbackTimeoutMilliseconds;
    btnTest.disabled = true;
    testFeedback.className = 'test-feedback running';
    testFeedback.textContent = `Aguardando foco do app da Steam (${timeout} ms)...`;

    const steamProtocolUrl = buildSteamProtocolUrl(TEST_STEAM_URL);
    let appResponded = false;
    let cleanupCompleted = false;

    const hiddenIframe = document.createElement('iframe');
    hiddenIframe.style.display = 'none';
    hiddenIframe.src = steamProtocolUrl;

    const onAppResponded = (): void => {
      appResponded = true;
      cleanup();
      testFeedback.className = 'test-feedback success';
      testFeedback.textContent = '✅ Sucesso! O aplicativo Steam respondeu (a janela perdeu o foco).';
      btnTest.disabled = false;
    };

    const handleWindowBlur = (): void => {
      onAppResponded();
    };

    const handleVisibilityChange = (): void => {
      if (document.hidden) {
        onAppResponded();
      }
    };

    const cleanup = (): void => {
      if (cleanupCompleted) {
        return;
      }
      cleanupCompleted = true;

      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      clearTimeout(testTimeoutId);

      if (hiddenIframe.parentNode) {
        hiddenIframe.parentNode.removeChild(hiddenIframe);
      }
    };

    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const testTimeoutId = window.setTimeout(() => {
      cleanup();
      btnTest.disabled = false;

      if (!appResponded) {
        testFeedback.className = 'test-feedback fallback';
        testFeedback.textContent = '⚠️ O app da Steam não respondeu no tempo limite. Se fosse um clique real, o fallback abriria a página no navegador.';
      }
    }, timeout);

    document.body.appendChild(hiddenIframe);
  });
});
