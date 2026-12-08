# Tarefa 01: Pesquisa Técnica e Arquitetura

## 1. Funcionamento do Protocolo Steam
- **Comando:** `steam://openurl/<url-completa>`
  - Exemplo: `steam://openurl/https://store.steampowered.com/app/1086940/Baldurs_Gate_3/`
  - Suporta qualquer rota da loja (`store.steampowered.com`), comunidade (`steamcommunity.com`), workshop (`steamcommunity.com/workshop/`) e suporte (`help.steampowered.com`).
- **Rotas que NUNCA devem abrir no app (segurança e usabilidade):**
  - Autenticação e contas: `/login`, `/join`, `/openid/`
  - Transações financeiras e checkout: `/checkout`, `/cart`
  - Endpoints de API e feeds: `/api/`, `*.json`, `*.xml`
  - Rotas de redirecionamento externo da Steam: `steamcommunity.com/linkfilter/?url=...`

---

## 2. Benchmark de Extensões Existentes

| Extensão | O que faz bem | O que faz mal / limitações | Oportunidade para a nossa |
|---|---|---|---|
| **Open in Steam (PurplProto)** | Simples, adiciona botão na página da Steam. | Só funciona quando você já abriu a página no navegador. Não intercepta cliques em links em outros sites (Reddit, YouTube, Discord). | Interceptar cliques diretamente na origem, evitando carregar a página web se não quiser. |
| **Steam URL Opener (veteran29)** | Abre URLs no cliente. Suporte a Firefox e Chrome. | Focado em atalhos ou menu de contexto; frequentemente deixa abas `about:blank` ou não tem fallback dinâmico suave se o cliente não responder. | Fallback sem aba órfã e respeito imediato a modificadores (Ctrl / botão do meio). |
| **Extensões genéricas de redirect** | Tentam redirecionar via webRequest ou declarativeNetRequest. | Se o Steam não estiver instalado, quebra a navegação completamente e deixa o usuário em tela de erro ou popup travado. Quebra o Ctrl+clique. | Deteção heurística de foco (`blur`/`visibilityState`) com timeout e cancelamento seletivo. |

---

## 3. Heurística de Fallback (Detecção de Protocolo)
Como o navegador não expõe uma API direta para saber se um manipulador de protocolo está instalado no sistema operacional:
1. Interceptamos o clique com `event.preventDefault()` no link.
2. Inserimos um `iframe` oculto apontando para `steam://openurl/<url>` (ou navegação via window se em contexto isolado).
3. Monitoramos perda de foco:
   - Se o cliente Steam abrir (ou o prompt nativo do Chrome aparecer), a janela do navegador emite o evento `blur` ou altera `document.visibilityState`.
   - Um timer de segurança (por padrão ~1500ms, configurável na página de opções) é disparado.
   - Se o evento `blur` for registrado antes do timeout, assumimos sucesso e limpamos os listeners e o iframe.
   - Se o timeout estourar sem perda de foco, consideramos que o app não respondeu / não está instalado: o fallback é executado abrindo a URL original no navegador (`window.location.href = url`).
4. **Primeira execução no Chrome:** O Chrome pergunta *"Abrir o Steam?"*. Durante essa caixa de diálogo, o navegador perde o foco (`blur`), o que garante que o fallback não atropela a decisão do usuário. Uma vez marcada a opção *"Sempre permitir que store.steampowered.com abra esses tipos de links"*, o processo se torna instantâneo.

---

## 4. Política de Permissões Mínimas

| Permissão | Justificativa |
|---|---|
| `storage` | Salva as preferências do usuário (quais domínios interceptar, ativar/desativar, tempo de fallback). |
| `webNavigation` *(Opcional / Condicional)* | Necessária **somente** se o usuário ativar o recurso opcional de interceptar URLs digitadas/coladas diretamente na barra de endereço (Omnibox). |
| `host_permissions: ["<all_urls>"]` | Necessária para o content script escutar cliques em links da Steam que estão presentes em sites externos (fóruns, Reddit, Twitter, YouTube, etc.). Sem isso, a extensão só funcionaria se o usuário já estivesse em um site da Steam. No README, isso será documentado explicitamente explicando que nenhum dado é lido, gravado ou transmitido. |

---

## 5. Próximo Passo
Apresentar a pesquisa para o usuário e, após validação, avançar para a **Etapa 2: Protótipo do Clique e Setup do Projeto (WXT + Bun)**.
