# Tarefa 04: Página de Opções e Configurações

## 🎯 Objetivos
- [x] Criar UI moderna, acessível e sem dependências pesadas em `entrypoints/options/`.
- [x] Controles funcionais:
  - Toggle geral: Ativar/desativar extensão.
  - Seleção granular de domínios: Loja (`store.steampowered.com`), Comunidade (`steamcommunity.com`), Ajuda/Suporte (`help.steampowered.com`).
  - Toggle para URLs digitadas/coladas na barra de endereços (Omnibox).
  - Slider e campo numérico sincronizados para tempo de espera de fallback (ex: 500ms a 5000ms, padrão 1500ms).
  - Botão "Testar Conexão com a Steam": aciona o protocolo em tempo real e exibe feedback visual se o aplicativo roubou o foco da janela ou se expirou.
- [x] Persistência em `chrome.storage.sync` com feedback imediato de status "Salvo".

---

## 📝 Critérios de Aceite
1. Todas as opções refletem imediatamente sem necessidade de recarregar a página.
2. O botão de teste valida a resposta do app em tempo real.
3. Layout agradável com suporte a tema escuro/claro nativo do sistema.
