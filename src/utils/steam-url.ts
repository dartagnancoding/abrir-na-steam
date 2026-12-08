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

const STEAM_SHORT_LINK_HOST = 's.team';

// Link rápido de amizade: s.team/p/<código>/<token> redireciona para steamcommunity.com/user/<código>/<token>/
const FRIEND_QUICK_LINK_PATH = /^\/p\/([^/]+)\/([^/]+)\/?$/;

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

  if (settings.interceptCommunity && (normalizedHost === 'steamcommunity.com' || normalizedHost === STEAM_SHORT_LINK_HOST)) {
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

const COMMUNITY_HOST = 'steamcommunity.com';
const LOGIN_PATH = /^\/login(?:\/|$)/i;

/**
 * Sem login no navegador, a comunidade manda páginas que exigem conta (como o convite de amizade)
 * para /login/home/?goto=<caminho>. O app já está logado, então o destino real é o goto.
 */
export function findLoginRedirectTarget(rawUrl: string): string | null {
  const parsedUrl = parseUrlSafely(rawUrl);
  if (!parsedUrl || parsedUrl.hostname.toLowerCase() !== COMMUNITY_HOST || !LOGIN_PATH.test(parsedUrl.pathname)) {
    return null;
  }

  const gotoPath = parsedUrl.searchParams.get('goto');
  if (!gotoPath || !gotoPath.startsWith('/')) {
    return null;
  }

  let targetUrl: URL;
  try {
    targetUrl = new URL(gotoPath, `https://${COMMUNITY_HOST}`);
  } catch {
    return null;
  }

  // Bloqueia goto que escapa do domínio (//outro.site, /\outro.site) ou volta para rota sensível
  if (targetUrl.hostname !== COMMUNITY_HOST || isIgnoredSteamPath(targetUrl.pathname)) {
    return null;
  }

  return targetUrl.href;
}

/**
 * URL que deve ir para o app quando a página chega pela barra de endereços, ou null se nenhuma.
 */
export function resolveAddressBarTarget(rawUrl: string, settings: ExtensionSettings = DEFAULT_SETTINGS): string | null {
  if (isEligibleSteamUrl(rawUrl, settings)) {
    return rawUrl;
  }
  if (!settings.isEnabled || !settings.interceptCommunity) {
    return null;
  }
  return findLoginRedirectTarget(rawUrl);
}

/**
 * Troca links curtos do s.team pelo endereço completo da comunidade,
 * que o navegador interno do app abre sem depender do redirecionamento.
 */
export function toCanonicalSteamUrl(originalUrl: string): string {
  const parsedUrl = parseUrlSafely(originalUrl);
  if (!parsedUrl || parsedUrl.hostname.toLowerCase() !== STEAM_SHORT_LINK_HOST) {
    return originalUrl;
  }

  const friendLinkMatch = FRIEND_QUICK_LINK_PATH.exec(parsedUrl.pathname);
  if (!friendLinkMatch) {
    return originalUrl;
  }

  const [, friendCode, inviteToken] = friendLinkMatch;
  return `https://steamcommunity.com/user/${friendCode}/${inviteToken}/`;
}

/**
 * Monta a URL no formato de protocolo nativo da Steam.
 */
export function buildSteamProtocolUrl(originalUrl: string): string {
  return `steam://openurl/${toCanonicalSteamUrl(originalUrl)}`;
}
