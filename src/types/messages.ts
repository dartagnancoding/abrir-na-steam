export type ExtensionMessage =
  | { type: 'open-address-bar-url'; url: string }
  | { type: 'grant-browser-only-pass' };
