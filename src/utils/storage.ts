import { browser } from 'wxt/browser';
import { DEFAULT_SETTINGS, type ExtensionSettings, SETTINGS_STORAGE_KEY } from '../types/settings';

/**
 * Carrega as configurações do usuário do storage, aplicando os padrões para chaves ausentes.
 */
export async function loadExtensionSettings(): Promise<ExtensionSettings> {
  try {
    const result = await browser.storage.sync.get(SETTINGS_STORAGE_KEY);
    if (result && result[SETTINGS_STORAGE_KEY]) {
      return {
        ...DEFAULT_SETTINGS,
        ...result[SETTINGS_STORAGE_KEY],
      };
    }
  } catch (error) {
    console.warn('[Abrir na Steam] Erro ao ler storage.sync, usando valores padrão:', error);
  }

  return { ...DEFAULT_SETTINGS };
}

/**
 * Salva as configurações do usuário no storage.
 */
export async function saveExtensionSettings(settings: ExtensionSettings): Promise<void> {
  await browser.storage.sync.set({
    [SETTINGS_STORAGE_KEY]: settings,
  });
}
