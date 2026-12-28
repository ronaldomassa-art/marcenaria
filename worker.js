// Serragem & Caos: entrega o jogo e repassa as mensagens entre os aparelhos da mesma sala.
// Não grava nada: nem nome, nem e-mail, nem histórico. Quando todos saem, a sala some.
import { DurableObject } from 'cloudflare:workers';

const MAX_APARELHOS = 8, MAX_BYTES = 6000, POR_SEGUNDO = 45;

export default {
  async fetch(req, env) {
    const url = new URL(req.url), m = url.pathname.match(/^\/sala\/([A-Z0-9]{4})$/);
    if (!m) return env.ASSETS.fetch(req);
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Abra o jogo pela página inicial.', { status: 426 });
    let origem = ''; try { origem = new URL(req.headers.get('Origin')).host; } catch { }
    if (origem !== url.host) return new Response('Origem recusada.', { status: 403 });   // só a própria página do jogo conecta
    if (!/^[a-z0-9]{24}$/.test(url.searchParams.get('c') || '')) return new Response('Pedido inválido.', { status: 400 });
    return env.SALAS.get(env.SALAS.idFromName(m[1]), { locationHint: 'sam' }).fetch(req);
  }
};

export class Sala extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.uso = new Map(); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('p', 'q')); }
  todos(menos) { return this.ctx.getWebSockets().filter(w => w !== menos && w.readyState === 1); }
  async fetch(req) {
    // a chave do aparelho é secreta; os outros só veem o resumo dela
    const chave = new URL(req.url).searchParams.get('c'), h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(chave))), id = [...h.slice(0, 6)].map(b => b.toString(16).padStart(2, '0')).join('');
    const { 0: fora, 1: dentro } = new WebSocketPair();
    for (const w of this.todos()) if (w.deserializeAttachment() === id) { w.serializeAttachment(null); w.close(4000, 'reconectou'); }
    const outros = this.todos().filter(w => w.deserializeAttachment());
    this.ctx.acceptWebSocket(dentro);
    if (outros.length >= MAX_APARELHOS) { dentro.close(4001, 'sala cheia'); return new Response(null, { status: 101, webSocket: fora }); }
    dentro.serializeAttachment(id); dentro.send(JSON.stringify(['eu', id, outros.map(w => w.deserializeAttachment())])); this.manda(['oi'], dentro);
    return new Response(null, { status: 101, webSocket: fora });
  }
  manda(m, menos) { const s = JSON.stringify(m); for (const w of this.todos(menos)) if (w.deserializeAttachment()) try { w.send(s); } catch { } }
  webSocketMessage(ws, msg) {
    const id = ws.deserializeAttachment(); if (!id || typeof msg !== 'string' || msg.length > MAX_BYTES) return;
    const ag = Date.now(), u = this.uso.get(id) || { t: ag, n: POR_SEGUNDO }; u.n = Math.min(POR_SEGUNDO * 2, u.n + (ag - u.t) / 1000 * POR_SEGUNDO); u.t = ag; this.uso.set(id, u); if (u.n < 1) return; u.n--;
    this.manda(['d', id, msg], ws);
  }
  webSocketClose(ws, c) { this.saiu(ws); try { ws.close(c === 1005 || c === 1006 ? 1000 : c); } catch { } }
  webSocketError(ws) { this.saiu(ws); }
  saiu(ws) { const id = ws.deserializeAttachment(); if (!id) return; ws.serializeAttachment(null); this.uso.delete(id); this.manda(['s', id], ws); }
}
