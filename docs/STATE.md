# Estado do Projeto — Abrir na Steam

**Data de Conclusão da Fase 1:** 30/10/2026  
**Stack:** TypeScript, Manifest V3, WXT (Vite), Bun  
**Repositório Local:** `D:\Projetos\pessoais\abrir-na-steam`

---

## 🎯 Objetivo
Extensão de navegador ultraleve e focada em privacidade (zero telemetria, zero requisições externas, permissões mínimas justificadas) que intercepta links e URLs da Steam (`store.steampowered.com`, `steamcommunity.com`, `help.steampowered.com`) e os abre diretamente no cliente desktop da Steam via protocolo nativo `steam://openurl/<url>`, com detecção de falha e fallback automático para o navegador quando o app não estiver instalado ou não responder.

---

## 📋 Status Atual — Etapas Concluídas

- [x] **Etapa 1: Pesquisa Técnica e Arquitetura**
  - Mapeamento do protocolo `steam://openurl/<url>`.
  - Exclusão estrita de rotas sensíveis (`/login`, `/checkout`, `/cart`, `/openid`, `/api/`, downloads `.exe`).
  - Análise comparativa das extensões existentes no mercado (*Open in Steam*, *Steam URL Opener*).
  - Definição da heurística de detecção por perda de foco (`window.blur`, `visibilitychange`, `pagehide`).
- [x] **Etapa 2: Setup do Projeto e Protótipo do Clique**
  - Configuração do WXT com TypeScript e Bun.
  - Módulo core puro em `src/utils/steam-url.ts`.
  - Content script com delegação de eventos em fase de captura no `document`.
  - Respeito a modificadores de navegação: `Ctrl`, `Meta/Cmd`, `Shift`, `Alt` e clique com o botão do meio (`button === 1`) abrem normalmente no navegador.
- [x] **Etapa 3: Mecanismo de Fallback e Timeout**
  - Disparo de protocolo através de `iframe` oculto dinâmico.
  - Listener de foco e visibilidade cancela o fallback assim que o app rouba o foco ou o diálogo do Chrome aparece.
  - Timer configurável (padrão 1,5s) redireciona a página para a web caso o cliente desktop não responda.
  - Remoção imediata do iframe e prevenção de concorrência entre cliques consecutivos.
- [x] **Etapa 4: Página de Opções e Configurações**
  - UI moderna e responsiva em `entrypoints/options/` com suporte a Dark Mode / Light Mode do sistema operacional.
  - Toggle geral liga/desliga.
  - Filtro granular por domínios (Loja, Comunidade/Workshop, Ajuda/Suporte).
  - Toggle para URLs digitadas na barra de endereços (Omnibox) via `webNavigation`, com fechamento automático da aba em branco.
  - Slider e indicador numérico para timeout de fallback (500ms a 5000ms).
  - Botão interativo **"Testar agora"** com feedback visual em tempo real.
- [x] **Etapa 5: Testes Unitários**
  - 13 testes unitários com Bun Test (`tests/steam-url.test.ts`), 100% aprovados com 38 asserções em 27ms.
  - Verificação estrita de TypeScript (`bun run compile`) com 0 erros.
- [x] **Etapa 6: Documentação e Builds**
  - README bilíngue completo (Português e Inglês) com guia passo a passo para carregar em modo desenvolvedor.
  - Ícones profissionais de 16px, 48px e 128px gerados em `public/`.
  - Builds de produção gerados para Chrome (`.output/chrome-mv3`) e Firefox (`.output/firefox-mv2`).

---

## 🚀 Próximos Passos (Publicação e Distribuição)

1. **Publicação na Chrome Web Store:**
   - Criar conta de desenvolvedor no [Google Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole) (taxa única de registro de $5 USD cobrada pelo Google).
   - Gerar o pacote zip da extensão (`.output/chrome-mv3.zip` ou via comando `wxt zip`).
   - Preencher a justificativa de permissões no formulário da loja (usar a tabela detalhada do README: `host_permissions` necessária para capturar cliques em fóruns externos sem ler conteúdo; `storage` apenas para preferências; `webNavigation` para barra de endereços).
2. **Publicação no Firefox Add-ons (AMO):**
   - Conta gratuita no [Mozilla Add-on Developer Hub](https://addons.mozilla.org/).
   - Gerar pacote zip do Firefox com `wxt zip -b firefox`.
   - Submissão com revisão automatizada.
