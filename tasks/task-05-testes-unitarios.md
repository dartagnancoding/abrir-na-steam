# Tarefa 05: Testes Unitários das Funções Puras

## 🎯 Objetivos
- [x] Criar suíte de testes com `bun test` em `tests/steam-url.test.ts`.
- [x] Testar `parseUrlSafely`:
  - URLs válidas http e https.
  - Rejeição de URLs inválidas, vazias ou esquemas inseguros (`javascript:`, `data:`).
- [x] Testar `isSupportedSteamHost`:
  - Reconhecimento de `store.steampowered.com`, `steampowered.com`, `steamcommunity.com`, `help.steampowered.com`.
  - Rejeição de sites de terceiros ou domínios fraudulentos (`steamcommunity.com.phishing.net`, `steampowered.fake.com`).
  - Respeito às configurações granulares por domínio.
- [x] Testar `isIgnoredSteamPath`:
  - Bloqueio de rotas sensíveis (`/login`, `/checkout`, `/cart`, `/openid`, `/api`, `/linkfilter`).
  - Bloqueio de arquivos executáveis (.exe, .zip).
- [x] Testar `isEligibleSteamUrl`:
  - Validação de ponta a ponta (status ativado/desativado, domínio ativo, rota segura).
- [x] Testar `buildSteamProtocolUrl`:
  - Formatação exata `steam://openurl/<url>`.

---

## 📝 Critérios de Aceite
1. Todos os testes unitários executam e passam 100% via comando `bun test`.
