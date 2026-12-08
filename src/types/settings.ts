export interface ExtensionSettings {
  isEnabled: boolean;
  interceptStore: boolean;
  interceptCommunity: boolean;
  interceptHelp: boolean;
  interceptTypedUrls: boolean;
  fallbackTimeoutMilliseconds: number;
}

export const DEFAULT_SETTINGS: ExtensionSettings = {
  isEnabled: true,
  interceptStore: true,
  interceptCommunity: true,
  interceptHelp: true,
  interceptTypedUrls: true,
  fallbackTimeoutMilliseconds: 1500,
};

export const SETTINGS_STORAGE_KEY = 'abrir_na_steam_settings';
