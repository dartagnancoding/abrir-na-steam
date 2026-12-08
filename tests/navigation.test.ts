import { describe, expect, it } from 'bun:test';
import { BrowserOnlyPasses, isAddressBarArrival, toNavigationKind } from '../src/utils/navigation';

describe('isAddressBarArrival', () => {
  it('reconhece URL colada ou digitada: navegação nova, sem referrer, no frame principal', () => {
    expect(isAddressBarArrival({ navigationKind: 'navigate', referrer: '', isTopFrame: true })).toBe(true);
  });

  it('ignora chegada por link, recarregamento, voltar/avançar e iframes', () => {
    expect(
      isAddressBarArrival({ navigationKind: 'navigate', referrer: 'https://www.reddit.com/', isTopFrame: true })
    ).toBe(false);
    expect(isAddressBarArrival({ navigationKind: 'reload', referrer: '', isTopFrame: true })).toBe(false);
    expect(isAddressBarArrival({ navigationKind: 'back_forward', referrer: '', isTopFrame: true })).toBe(false);
    expect(isAddressBarArrival({ navigationKind: 'navigate', referrer: '', isTopFrame: false })).toBe(false);
    expect(isAddressBarArrival({ navigationKind: 'unknown', referrer: '', isTopFrame: true })).toBe(false);
  });
});

describe('toNavigationKind', () => {
  it('usa o tipo da Navigation Timing e cai para a API antiga quando ele falta', () => {
    expect(toNavigationKind('navigate', undefined)).toBe('navigate');
    expect(toNavigationKind('reload', 0)).toBe('reload');
    expect(toNavigationKind(undefined, 0)).toBe('navigate');
    expect(toNavigationKind(undefined, 2)).toBe('back_forward');
    expect(toNavigationKind(undefined, 255)).toBe('unknown');
    expect(toNavigationKind(undefined, undefined)).toBe('unknown');
  });
});

describe('BrowserOnlyPasses', () => {
  it('cada passe libera uma única chegada', () => {
    const passes = new BrowserOnlyPasses(10_000);
    passes.grant(0);
    passes.grant(0);
    expect(passes.consume(1_000)).toBe(true);
    expect(passes.consume(1_000)).toBe(true);
    expect(passes.consume(1_000)).toBe(false);
  });

  it('passe vencido não libera nada', () => {
    const passes = new BrowserOnlyPasses(10_000);
    passes.grant(0);
    expect(passes.consume(10_001)).toBe(false);
  });
});
