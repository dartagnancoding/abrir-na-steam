# Abrir na Steam (Open in Steam)

> Extensão de navegador ultraleve que abre links e páginas da Steam diretamente no aplicativo desktop com detecção e fallback automático para o navegador.  
> *Ultra-lightweight browser extension that opens Steam links directly in the desktop app with automatic fallback to the web browser.*

---

## 🇧🇷 Português

### O que é e o que faz
Quando você clica em um link da loja, comunidade, workshop ou perfil da Steam em qualquer site (Reddit, Twitter, YouTube, fóruns de games), a extensão o abre instantaneamente dentro do seu aplicativo instalado da Steam usando o protocolo `steam://openurl/<url>`.

- **Clique esquerdo padrão:** Abre direto no cliente Steam.
- **Ctrl + clique, Cmd + clique ou clique com botão do meio:** Abre normalmente no navegador (útil quando você quer pesquisar ou comparar em nova aba).
- **Fallback inteligente:** Se o aplicativo Steam não estiver aberto, não estiver instalado ou não responder dentro do tempo configurado (padrão de 1,5 segundos), o link abre normalmente no navegador web sem travar.
- **Segurança integrada:** Páginas sensíveis (`/login`, `/cart`, `/checkout`, `/openid`, rotas de API e downloads executáveis) **nunca** são enviadas para o app; elas sempre abrem no navegador.
- **Barra de endereços (ligada por padrão):** Opção configurável para interceptar URLs digitadas/coladas na barra de endereços (Omnibox) e fechar a aba em branco remanescente.

### Primeira vez no Chrome ("Abrir o Steam?")
Na primeira vez que você clicar em um link da Steam pelo Chrome, o navegador exibirá um alerta do sistema perguntando:
> **"Abrir o Steam?"**

Basta marcar a caixa **"Sempre permitir que [site] abra links desse tipo no app associado"** e clicar em **Abrir**. A partir desse momento, a abertura será instantânea e silenciosa.

---

### Como instalar (Chrome, Edge, Brave, Opera)

1. Baixe o arquivo `abrir-na-steam-X.Y.Z-chrome.zip` na página de [**Releases**](https://github.com/dartagnancoding/abrir-na-steam/releases/latest).
2. Extraia o zip numa pasta que você **não vai apagar** (ex.: `Documentos\abrir-na-steam`). Se a pasta sumir, a extensão some junto.
3. Abra `chrome://extensions/` (no Edge: `edge://extensions/`).
4. Ative a chave **Modo do desenvolvedor** (*Developer mode*).
5. Clique em **Carregar sem compactação** (*Load unpacked*) e selecione a pasta extraída (a que tem o arquivo `manifest.json`).
6. Pronto! Clique no ícone da extensão para abrir as **Configurações**.

**Atualizar:** baixe o zip novo, extraia por cima da mesma pasta e clique no botão ↻ da extensão em `chrome://extensions/`. Ela não atualiza sozinha, porque não está na Chrome Web Store.

### Como instalar no Firefox

O Firefox normal só instala extensões assinadas pela Mozilla, e esta ainda não está na loja de complementos. Por enquanto:

- **Teste rápido (some ao fechar o Firefox):** baixe `abrir-na-steam-X.Y.Z-firefox.zip`, abra `about:debugging#/runtime/this-firefox`, clique em **Carregar extensão temporária** e escolha o zip.
- **Firefox Developer Edition ou Nightly (permanente):** em `about:config`, mude `xpinstall.signatures.required` para `false`, abra `about:addons`, clique na engrenagem e escolha **Instalar extensão a partir de arquivo** com o zip do Firefox.

### Compilar a partir do código

```bash
bun install
bun run build           # Chrome → .output/chrome-mv3
bun run build:firefox   # Firefox → .output/firefox-mv2
bunx wxt zip            # gera os zips de release em .output/
```

---

### Permissões e Privacidade
Esta extensão **não coleta dados, não faz telemetria e não realiza nenhuma conexão com servidores externos**.

| Permissão | Justificativa |
|---|---|
| `storage` | Utilizada exclusivamente para armazenar localmente as preferências do usuário (quais domínios interceptar, tempo de espera e status geral). |
| `host_permissions: ["*://*/*"]` | Permite que o script leve em segundo plano intercepte cliques em links da Steam quando você está navegando em sites externos (fóruns, Reddit, YouTube, notícias). O script não lê nem altera os dados das páginas. |

---

### Limitações Conhecidas
- **Heurística de Detecção do App:** O protocolo nativo do Windows/macOS não expõe uma API no navegador para avisar "o app está instalado". A extensão utiliza a perda de foco da janela (`blur` / `visibilitychange`). Em computadores com alto uso de CPU onde o Steam demore mais de 1,5s para focar, o fallback pode disparar antes. É possível aumentar esse tempo facilmente na tela de configurações da extensão.
- **Janelas em popups isolados:** Links dentro de popups muito restritos podem ter políticas de segurança do site de origem (CSP estrito) que impeçam a inserção de iframes.

---

## 🇺🇸 English

### What it does
When you click on a Steam store, community, workshop, or profile link anywhere on the web (Reddit, YouTube, Twitter/X, Discord Web), this extension intercepts it and immediately opens it inside your native Steam desktop client using `steam://openurl/<url>`.

- **Standard Left Click:** Opens directly in the Steam desktop client.
- **Ctrl+Click, Cmd+Click, or Middle Click:** Opens normally in your browser (when you deliberately want a web tab).
- **Intelligent Fallback:** If Steam is not installed or doesn't steal window focus within the configured threshold (default: 1.5s), it safely navigates to the web page in your browser.
- **Privacy & Safety First:** Sensitive URLs (`/login`, `/checkout`, `/cart`, `/openid`, APIs, executable downloads) always open in the browser.
- **Address bar interception (on by default):** Can intercept URLs typed or pasted into the address bar and close the leftover blank tab.

### First time prompt in Chrome
The first time you trigger a Steam link, Chrome will ask:
> **"Open Steam?"**

Check the box **"Always allow [domain] to open links of this type in the associated app"** and click **Open**. Future clicks will open seamlessly.

---

### How to Install (Chrome, Edge, Brave, Opera)

1. Download `abrir-na-steam-X.Y.Z-chrome.zip` from [**Releases**](https://github.com/dartagnancoding/abrir-na-steam/releases/latest).
2. Extract it to a folder you **won't delete** — the extension is loaded from there.
3. Open `chrome://extensions/` (Edge: `edge://extensions/`) and toggle **Developer mode**.
4. Click **Load unpacked** and pick the extracted folder (the one containing `manifest.json`).

**Updating:** extract the new zip over the same folder and hit ↻ on the extension card. No auto-updates outside the Web Store.

### Firefox

Regular Firefox only installs Mozilla-signed add-ons, and this one isn't on AMO yet:
- **Quick test (removed on restart):** `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on** → pick the Firefox zip.
- **Developer Edition / Nightly (permanent):** set `xpinstall.signatures.required` to `false` in `about:config`, then `about:addons` → gear → **Install Add-on From File**.

---

### Permissions & Privacy
Zero data collection. Zero external network requests. Zero telemetry.

| Permission | Reason |
|---|---|
| `storage` | Used exclusively to persist user settings (domains, timeouts, toggles) across sessions. |
| `host_permissions: ["*://*/*"]` | Required to detect clicks on Steam links found on external websites (e.g. Reddit, Twitter, blogs). No page data is read, modified, or saved. |

---

### Scripts
- `bun test`: Runs unit tests with Bun test runner.
- `bun run compile`: Performs strict TypeScript verification.
- `bun run build`: Builds Chrome Manifest V3 extension into `.output/chrome-mv3`.
- `bun run build:firefox`: Builds Firefox extension into `.output/firefox-mv2`.

---

*Projeto independente, sem afiliação com a Valve Corporation. Steam é marca registrada da Valve Corporation.*
*Independent project, not affiliated with Valve Corporation. Steam is a trademark of Valve Corporation.*
