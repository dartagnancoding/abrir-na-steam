# Tarefa 02: Setup do Projeto e Protótipo do Clique

## 🎯 Objetivos
- [x] Inicializar o projeto com Bun, WXT e TypeScript.
- [x] Configurar `wxt.config.ts` com Manifest V3, metadados semânticos e permissões mínimas.
- [x] Implementar módulo utilitário puro `src/utils/steam-url.ts` para validação de URLs, filtros de rotas sensíveis e montagem do protocolo `steam://openurl/`.
- [x] Implementar content script (`entrypoints/content.ts`) com delegação de eventos no DOM:
  - Interceptar clique esquerdo (`button === 0`).
  - Respeitar modificadores (`Ctrl`, `Meta`, `Shift`, `Alt`) e botão do meio (`button === 1`), deixando o navegador abrir a página normalmente.
  - Ignorar links com atributo `download` ou não-HTTP(S).
- [x] Compilar com Bun e verificar o output em `.output/chrome-mv3`.

---

## 📝 Critérios de Aceite
1. O projeto compila com sucesso usando `bun run build`.
2. Cliques esquerdos comuns em links elegíveis da Steam são interceptados.
3. Ctrl+clique, clique do meio e rotas sensíveis abrem normalmente no navegador.
