import { defineBackground } from 'wxt/sandbox';
import type { ExtensionMessage } from '../src/types/messages';
import { type ExtensionSettings, DEFAULT_SETTINGS, SETTINGS_STORAGE_KEY } from '../src/types/settings';
import { BrowserOnlyPasses } from '../src/utils/navigation';
import { buildSteamProtocolUrl, isEligibleSteamUrl } from '../src/utils/steam-url';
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
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'sync' && changes[SETTINGS_STORAGE_KEY]) {
      cachedSettings = {
        ...DEFAULT_SETTINGS,
        ...changes[SETTINGS_STORAGE_KEY].newValue,
      };
    }
  });

  // MV3 (Chrome) expõe chrome.action; MV2 (Firefox/Zen) expõe chrome.browserAction
  const toolbarAction = chrome.action ?? chrome.browserAction;
  toolbarAction?.onClicked.addListener(() => {
    void chrome.runtime.openOptionsPage();
  });

  chrome.runtime.onMessage.addListener((message: ExtensionMessage, sender) => {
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
      if (!cachedSettings.interceptTypedUrls || !isEligibleSteamUrl(message.url, cachedSettings)) {
        return;
      }
      void openTabUrlInSteam(tabId, message.url);
    }
  });

  async function openTabUrlInSteam(tabId: number, pageUrl: string): Promise<void> {
    try {
      // Dispara o app da Steam atualizando a aba para o protocolo steam://
      await chrome.tabs.update(tabId, { url: buildSteamProtocolUrl(pageUrl) });
    } catch (error) {
      console.warn('[Abrir na Steam] Erro ao abrir URL da barra de endereços no app:', error);
      return;
    }

    // Desfaz a navegação na aba: volta à página anterior ou fecha a aba se ela não tiver histórico.
    // A aba continua mostrando a página da Steam depois do steam://, por isso a comparação com pageUrl.
    setTimeout(async () => {
      try {
        const tab = await chrome.tabs.get(tabId);
        const isLeftoverTab =
          !tab.url || tab.url === pageUrl || tab.url.startsWith('steam://') || tab.url.startsWith('about:blank');
        if (!isLeftoverTab) {
          return;
        }
        try {
          await chrome.tabs.goBack(tabId);
        } catch {
          await chrome.tabs.remove(tabId);
        }
      } catch {
        // Aba já fechada
      }
    }, LEFTOVER_TAB_CHECK_DELAY_MILLISECONDS);
  }
});
