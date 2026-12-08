# Tarefa 03: Mecanismo de Fallback e Timeout

## 🎯 Objetivos
- [x] Detecção de resposta do aplicativo desktop da Steam via perda de foco da janela (`window.blur`, `visibilitychange`, `pagehide`).
- [x] Timer configurável (padrão 1500ms) que executa fallback seguro (`window.location.href = targetUrl`) se o app não estiver instalado ou não responder.
- [x] Prevenção de concorrência: cancelamento seguro de requisições anteriores se um novo link for clicado.
- [x] Limpeza completa de elementos DOM injetados (`iframe.remove()`) e desvinculação de event listeners para evitar memory leaks.
- [x] Garantia de que abas em branco (`about:blank` ou `steam://`) não fiquem órfãs ao navegar via barra de endereços.

---

## 📝 Critérios de Aceite
1. Se o aplicativo Steam responder e a janela perder o foco, o timer é imediatamente cancelado.
2. Se o aplicativo não responder dentro do tempo estipulado, o navegador redireciona para a página web original sem travar.
3. Iframe temporário é removido logo após o acionamento.
