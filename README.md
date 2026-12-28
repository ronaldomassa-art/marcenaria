# Serragem & Caos

Jogo cooperativo de marcenaria para 1 a 4 pessoas, no celular e no computador, com sala por código.

- `publico/`: o jogo (roda no navegador).
- `worker.js`: servidor da sala. Só repassa as mensagens entre os aparelhos; não grava nada.
- `wrangler.jsonc`: configuração do Cloudflare. O `name` precisa ser igual ao nome do projeto lá.

## Para a equipe de TI

- Só HTTPS e WSS na porta 443, para um único endereço. Nada é instalado e nenhuma porta é aberta no PC.
- Sem conta, sem cookies, sem rastreamento e sem bibliotecas carregadas de outros sites.
- O progresso (estrelas) fica no `localStorage` do navegador.
- Câmera, microfone e localização são bloqueados pela própria página.

Usa three.js e qrcode-generator (licença MIT).
