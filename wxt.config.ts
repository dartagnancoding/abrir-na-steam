import { defineConfig } from 'wxt';

export default defineConfig({
  manifest: ({ browser }) => ({
    ...(browser === 'firefox' && {
      browser_specific_settings: { gecko: { id: 'abrir-na-steam@local' } },
    }),
    name: 'Abrir na Steam (Open in Steam)',
    description: 'Abre links da Steam diretamente no aplicativo desktop com fallback inteligente para o navegador.',
    version: '1.0.2',
    icons: {
      16: 'icon-16.png',
      48: 'icon-48.png',
      128: 'icon-128.png',
    },
    permissions: [
      'storage',
    ],
    host_permissions: [
      '*://*/*',
    ],
    action: {
      default_title: 'Abrir na Steam',
      default_icon: {
        16: 'icon-16.png',
        48: 'icon-48.png',
        128: 'icon-128.png',
      },
    },
  }),
});
