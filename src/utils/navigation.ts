export type NavigationKind = 'navigate' | 'reload' | 'back_forward' | 'prerender' | 'unknown';

export interface PageArrivalSignals {
  navigationKind: NavigationKind;
  referrer: string;
  isTopFrame: boolean;
}

/**
 * Uma página que chegou por navegação nova, sem referrer e no frame principal
 * veio da barra de endereços (digitada, colada, sugestão ou favorito), e não de um link.
 * Não depende do transitionType do webNavigation, que não detectou URL colada na barra do Zen.
 */
export function isAddressBarArrival(signals: PageArrivalSignals): boolean {
  return signals.isTopFrame && signals.navigationKind === 'navigate' && signals.referrer === '';
}

const LEGACY_NAVIGATION_KINDS: Record<number, NavigationKind> = {
  0: 'navigate',
  1: 'reload',
  2: 'back_forward',
};

export function toNavigationKind(entryType: string | undefined, legacyType: number | undefined): NavigationKind {
  if (entryType === 'navigate' || entryType === 'reload' || entryType === 'back_forward' || entryType === 'prerender') {
    return entryType;
  }
  if (legacyType !== undefined && legacyType in LEGACY_NAVIGATION_KINDS) {
    return LEGACY_NAVIGATION_KINDS[legacyType] ?? 'unknown';
  }
  return 'unknown';
}

/**
 * Cliques com Ctrl, botão do meio ou menu de contexto pedem para abrir no navegador.
 * A aba nova que nasce deles também chega sem referrer quando o site usa no-referrer,
 * então cada pedido vira um passe que a próxima chegada pela "barra" consome.
 */
export class BrowserOnlyPasses {
  private expirationTimes: number[] = [];

  constructor(private readonly validityMilliseconds: number) {}

  grant(now: number): void {
    this.expirationTimes.push(now + this.validityMilliseconds);
  }

  consume(now: number): boolean {
    this.expirationTimes = this.expirationTimes.filter((expiresAt) => expiresAt > now);
    return this.expirationTimes.shift() !== undefined;
  }
}
