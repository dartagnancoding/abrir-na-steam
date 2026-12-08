import { describe, expect, it } from 'bun:test';
import { DEFAULT_SETTINGS, type ExtensionSettings } from '../src/types/settings';
import {
  buildSteamProtocolUrl,
  isEligibleSteamUrl,
  isIgnoredSteamPath,
  isSupportedSteamHost,
  findLoginRedirectTarget,
  parseUrlSafely,
  resolveAddressBarTarget,
  toCanonicalSteamUrl,
} from '../src/utils/steam-url';

describe('steam-url utils', () => {
  describe('parseUrlSafely', () => {
    it('deve converter URLs http e https válidas', () => {
      const urlHttp = parseUrlSafely('http://store.steampowered.com/app/10/');
      expect(urlHttp).not.toBeNull();
      expect(urlHttp?.hostname).toBe('store.steampowered.com');

      const urlHttps = parseUrlSafely('https://steamcommunity.com/id/gaben/');
      expect(urlHttps).not.toBeNull();
      expect(urlHttps?.hostname).toBe('steamcommunity.com');
    });

    it('deve rejeitar URLs vazias, com espaços ou esquemas não-web', () => {
      expect(parseUrlSafely('')).toBeNull();
      expect(parseUrlSafely('   ')).toBeNull();
      expect(parseUrlSafely('javascript:alert(1)')).toBeNull();
      expect(parseUrlSafely('steam://run/10')).toBeNull();
      expect(parseUrlSafely('notaurl')).toBeNull();
    });
  });

  describe('isSupportedSteamHost', () => {
    const defaultHostSettings = {
      interceptStore: true,
      interceptCommunity: true,
      interceptHelp: true,
    };

    it('deve aceitar domínios oficiais da Steam', () => {
      expect(isSupportedSteamHost('store.steampowered.com', defaultHostSettings)).toBe(true);
      expect(isSupportedSteamHost('steampowered.com', defaultHostSettings)).toBe(true);
      expect(isSupportedSteamHost('steamcommunity.com', defaultHostSettings)).toBe(true);
      expect(isSupportedSteamHost('help.steampowered.com', defaultHostSettings)).toBe(true);
      expect(isSupportedSteamHost('s.team', defaultHostSettings)).toBe(true);
    });

    it('deve rejeitar domínios não suportados e tentativas de phishing', () => {
      expect(isSupportedSteamHost('google.com', defaultHostSettings)).toBe(false);
      expect(isSupportedSteamHost('steamcommunity.com.phishing.site', defaultHostSettings)).toBe(false);
      expect(isSupportedSteamHost('fakesteampowered.com', defaultHostSettings)).toBe(false);
    });

    it('deve respeitar domínios desativados individualmente', () => {
      const semCommunity = {
        interceptStore: true,
        interceptCommunity: false,
        interceptHelp: true,
      };

      expect(isSupportedSteamHost('store.steampowered.com', semCommunity)).toBe(true);
      expect(isSupportedSteamHost('steamcommunity.com', semCommunity)).toBe(false);
      expect(isSupportedSteamHost('s.team', semCommunity)).toBe(false);
    });
  });

  describe('isIgnoredSteamPath', () => {
    it('deve ignorar rotas sensíveis como login, checkout, cart e openid', () => {
      expect(isIgnoredSteamPath('/login')).toBe(true);
      expect(isIgnoredSteamPath('/login/')).toBe(true);
      expect(isIgnoredSteamPath('/join')).toBe(true);
      expect(isIgnoredSteamPath('/checkout')).toBe(true);
      expect(isIgnoredSteamPath('/checkout/order/123')).toBe(true);
      expect(isIgnoredSteamPath('/cart')).toBe(true);
      expect(isIgnoredSteamPath('/openid/login')).toBe(true);
      expect(isIgnoredSteamPath('/api/features')).toBe(true);
      expect(isIgnoredSteamPath('/linkfilter/?url=https://example.com')).toBe(true);
    });

    it('deve ignorar arquivos executáveis ou para download direto', () => {
      expect(isIgnoredSteamPath('/client/installer/SteamSetup.exe')).toBe(true);
      expect(isIgnoredSteamPath('/download/archive.zip')).toBe(true);
    });

    it('não deve ignorar páginas normais de loja, comunidade, workshop ou perfil', () => {
      expect(isIgnoredSteamPath('/app/1086940/Baldurs_Gate_3/')).toBe(false);
      expect(isIgnoredSteamPath('/profiles/76561198000000000')).toBe(false);
      expect(isIgnoredSteamPath('/workshop/filedetails/?id=123456')).toBe(false);
      expect(isIgnoredSteamPath('/wizard/HelpWithGame/?appid=730')).toBe(false);
    });
  });

  describe('isEligibleSteamUrl', () => {
    it('deve aprovar links normais com configurações padrão ativas', () => {
      const url = 'https://store.steampowered.com/app/730/CounterStrike_2/';
      expect(isEligibleSteamUrl(url, DEFAULT_SETTINGS)).toBe(true);
    });

    it('deve reprovar se a extensão estiver desligada globalmente', () => {
      const disabledSettings: ExtensionSettings = {
        ...DEFAULT_SETTINGS,
        isEnabled: false,
      };
      const url = 'https://store.steampowered.com/app/730/CounterStrike_2/';
      expect(isEligibleSteamUrl(url, disabledSettings)).toBe(false);
    });

    it('deve reprovar rotas sensíveis', () => {
      const url = 'https://store.steampowered.com/checkout/?cart=1';
      expect(isEligibleSteamUrl(url, DEFAULT_SETTINGS)).toBe(false);
    });

    it('deve aprovar links rápidos de amizade do s.team', () => {
      expect(isEligibleSteamUrl('https://s.team/p/abcd-efgh/xxxxxxxx', DEFAULT_SETTINGS)).toBe(true);
    });

    it('deve reprovar domínios externos', () => {
      const url = 'https://reddit.com/r/steam';
      expect(isEligibleSteamUrl(url, DEFAULT_SETTINGS)).toBe(false);
    });
  });

  describe('buildSteamProtocolUrl', () => {
    it('deve formatar a URL com o prefixo steam://openurl/', () => {
      const target = 'https://store.steampowered.com/app/1086940/Baldurs_Gate_3/';
      expect(buildSteamProtocolUrl(target)).toBe('steam://openurl/https://store.steampowered.com/app/1086940/Baldurs_Gate_3/');
    });
  });

  describe('toCanonicalSteamUrl', () => {
    it('deve converter link rápido de amizade no endereço da comunidade', () => {
      expect(toCanonicalSteamUrl('https://s.team/p/abcd-efgh/xxxxxxxx')).toBe(
        'https://steamcommunity.com/user/abcd-efgh/xxxxxxxx/'
      );
      expect(toCanonicalSteamUrl('https://s.team/p/abcd-efgh/xxxxxxxx/')).toBe(
        'https://steamcommunity.com/user/abcd-efgh/xxxxxxxx/'
      );
    });

    it('deve manter outras URLs como estão', () => {
      const storeUrl = 'https://store.steampowered.com/app/730/';
      expect(toCanonicalSteamUrl(storeUrl)).toBe(storeUrl);
      expect(toCanonicalSteamUrl('https://s.team/a/730')).toBe('https://s.team/a/730');
    });

    it('deve usar o endereço completo no protocolo steam://', () => {
      expect(buildSteamProtocolUrl('https://s.team/p/abcd-efgh/xxxxxxxx')).toBe(
        'steam://openurl/https://steamcommunity.com/user/abcd-efgh/xxxxxxxx/'
      );
    });
  });

  describe('redirecionamento para o login', () => {
    const friendLoginUrl =
      'https://steamcommunity.com/login/home/?msg=loginfirst&goto=%2Fuser%2Fabcd-efgh%2Fxxxxxxxx%2F';

    it('deve extrair o destino do goto quando o navegador não está logado', () => {
      expect(findLoginRedirectTarget(friendLoginUrl)).toBe('https://steamcommunity.com/user/abcd-efgh/xxxxxxxx/');
    });

    it('deve ignorar login sem goto, goto para fora do domínio ou para rota sensível', () => {
      expect(findLoginRedirectTarget('https://steamcommunity.com/login/home/')).toBeNull();
      expect(findLoginRedirectTarget('https://steamcommunity.com/login/home/?goto=%2F%2Fevil.com%2F')).toBeNull();
      expect(findLoginRedirectTarget('https://steamcommunity.com/login/home/?goto=%2F%5Cevil.com%2F')).toBeNull();
      expect(findLoginRedirectTarget('https://steamcommunity.com/login/home/?goto=https%3A%2F%2Fevil.com')).toBeNull();
      expect(findLoginRedirectTarget('https://steamcommunity.com/login/home/?goto=%2Fopenid%2Flogin')).toBeNull();
      expect(findLoginRedirectTarget('https://store.steampowered.com/login/?goto=%2Fapp%2F730')).toBeNull();
    });

    it('deve mandar para o app o destino do login, respeitando a opção da comunidade', () => {
      expect(resolveAddressBarTarget(friendLoginUrl, DEFAULT_SETTINGS)).toBe(
        'https://steamcommunity.com/user/abcd-efgh/xxxxxxxx/'
      );
      expect(resolveAddressBarTarget(friendLoginUrl, { ...DEFAULT_SETTINGS, interceptCommunity: false })).toBeNull();
      expect(resolveAddressBarTarget(friendLoginUrl, { ...DEFAULT_SETTINGS, isEnabled: false })).toBeNull();
    });

    it('deve continuar mandando URLs normais como estão', () => {
      const storeUrl = 'https://store.steampowered.com/app/730/';
      expect(resolveAddressBarTarget(storeUrl, DEFAULT_SETTINGS)).toBe(storeUrl);
    });
  });
});
