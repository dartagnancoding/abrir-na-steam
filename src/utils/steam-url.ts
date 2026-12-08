import { type ExtensionSettings, DEFAULT_SETTINGS } from '../types/settings';

const SENSITIVE_PATH_PATTERNS = [
  /^\/login(?:\/|$)/i,
  /^\/join(?:\/|$)/i,
  /^\/openid(?:\/|$)/i,
  /^\/checkout(?:\/|$)/i,
  /^\/cart(?:\/|$)/i,
  /^\/api(?:\/|$)/i,
  /^\/linkfilter(?:\/|$)/i,
];

const DOWNLOADABLE_EXTENSIONS = [
  '.exe',
  '.zip',
  '.msi',
  '.dmg',
  '.pkg',
  '.tar.gz',
  '.json',
  '.xml',
];

/**
 * Valida e converte uma string de URL bruta em um objeto URL válido.
 */
export function parseUrlSafely(rawUrl: string): URL | null {
  try {
    const trimmed = rawUrl.trim();
    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
      return null;
    }
    return new URL(trimmed);
  } catch {
    return null;
  }
}

/**
 * Verifica se o host informado corresponde a um domínio suportado da Steam,
 * respeitando as preferências ativas do usuário.
 */
export function isSupportedSteamHost(
  hostname: string,
  settings: Pick<ExtensionSettings, 'interceptStore' | 'interceptCommunity' | 'interceptHelp'>
): boolean {
  const normalizedHost = hostname.toLowerCase();

  if (settings.interceptStore && (normalizedHost === 'store.steampowered.com' || normalizedHost === 'steampowered.com')) {
    return true;
  }

  if (settings.interceptCommunity && normalizedHost === 'steamcommunity.com') {
    return true;
  }

  if (settings.interceptHelp && normalizedHost === 'help.steampowered.com') {
    return true;
  }

  return false;
}

/**
 * Identifica se a rota é sensível (login, checkout, pagamentos, APIs)
 * ou se é um arquivo baixável que deve permanecer exclusivamente no navegador.
 */
export function isIgnoredSteamPath(pathname: string): boolean {
  const normalizedPath = pathname.toLowerCase();

  const isSensitive = SENSITIVE_PATH_PATTERNS.some((pattern) => pattern.test(normalizedPath));
  if (isSensitive) {
    return true;
  }

  const isDownloadable = DOWNLOADABLE_EXTENSIONS.some((extension) => normalizedPath.endsWith(extension));
  if (isDownloadable) {
    return true;
  }

  return false;
}

/**
 * Determina se uma URL é qualificada para ser aberta no cliente desktop da Steam.
 */
export function isEligibleSteamUrl(
  rawUrl: string,
  settings: ExtensionSettings = DEFAULT_SETTINGS
): boolean {
  if (!settings.isEnabled) {
    return false;
  }

  const parsedUrl = parseUrlSafely(rawUrl);
  if (!parsedUrl) {
    return false;
  }

  if (!isSupportedSteamHost(parsedUrl.hostname, settings)) {
    return false;
  }

  if (isIgnoredSteamPath(parsedUrl.pathname)) {
    return false;
  }

  return true;
}

/**
 * Monta a URL no formato de protocolo nativo da Steam.
 */
export function buildSteamProtocolUrl(originalUrl: string): string {
  return `steam://openurl/${originalUrl}`;
}
