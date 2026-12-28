// Serragem & Caos: conversa entre os aparelhos que estão na mesma sala (código de 4 letras no endereço).
// Tudo passa pelo servidor do próprio jogo, em conexão segura. Nada é gravado e nenhum dado pessoal é enviado.
// Tudo que chega de fora é tratado como número ou descartado.
(function () {
  const LETRAS = 'BCDFGHJKLMNPQRSTVWXZ23456789', alea = (n, l) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => l[b % l.length]).join(''), chave = alea(24, 'abcdefghijklmnopqrstuvwxyz0123456789');
  let ws = null, eu = 'eu', cb = {}, sala = '', aberta = false, espera = 400, sujo = false, rel = 0, ultimo = 0, ouvi = 0, caiuEm = 0; const meu = {}, outros = new Map(), N = (v, a, b) => Math.max(a, Math.min(b, +v || 0));
  function limpo(p) {
    const d = p.presence || {}, ps = [], vis = new Set(); for (const a of Array.isArray(d.p) ? d.p.slice(0, 4) : []) if (Array.isArray(a)) { const k = Math.floor(N(a[0], 0, 9)); if (!vis.has(k)) { vis.add(k); ps.push({ k, id: p.peer + '.' + k, quem: Math.floor(N(a[1], 0, 33)), dev: ['cel', 't1', 't2', 'g'].includes(a[2]) ? a[2] : 'cel' }); } }
    return { id: p.peer, eu: p.sameTab, ap: d.d === 'cel' ? 'cel' : 'pc', dentro: d.s === 1, ord: N(d.o, 0, 1e15), ps, i: Array.isArray(d.i) ? d.i.slice(0, 4).map(l => Array.isArray(l) ? l.slice(0, 9).map(v => N(v, -1e6, 1e6)) : []) : [], h: d.h && typeof d.h === 'object' ? d.h : null };
  }
  function mudou() { const l = [{ peer: eu, sameTab: true, presence: meu }]; for (const [peer, presence] of outros) l.push({ peer, presence }); cb.gente?.(l.map(limpo).sort((a, b) => a.ord - b.ord || (a.id < b.id ? -1 : 1))); }
  function sai() { rel = 0; if (!sujo || !aberta) return; sujo = false; ultimo = performance.now(); const o = {}; for (const k in meu) if (meu[k] !== null) o[k] = meu[k]; try { ws.send(JSON.stringify(o)); } catch { } }
  function diz(p) { Object.assign(meu, p); sujo = true; if (!aberta || rel) return; const f = 45 - (performance.now() - ultimo); if (f <= 0) sai(); else rel = setTimeout(sai, f); }
  function liga() {
    let w; try { w = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/sala/' + sala + '?c=' + chave); } catch { return; } ws = w;
    w.onmessage = e => { if (w !== ws) return; ouvi = Date.now(); if (e.data === 'q') return; let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m[0] === 'eu') { eu = String(m[1]); aberta = true; espera = 400; caiuEm = 0; const v = new Set(m[2]); for (const k of outros.keys()) if (!v.has(k)) outros.delete(k); sujo = true; sai(); cb.pronto?.(); mudou(); estado(); }
      else if (m[0] === 'oi') { sujo = true; sai(); } else if (m[0] === 's') { outros.delete(m[1]); mudou(); }
      else if (m[0] === 'd') { let d; try { d = JSON.parse(m[2]); } catch { return; } if (!d || typeof d !== 'object') return; const novo = !outros.has(m[1]); outros.set(m[1], d); if (outros.size > 12) outros.delete(outros.keys().next().value); mudou(); if (novo) { sujo = true; sai(); } } };
    w.onclose = e => { if (w !== ws) return; ws = null; if (aberta) caiuEm = Date.now(); aberta = false; estado(e.code); if (e.code === 4000 || e.code === 4001) { if (e.code === 4001) cb.cheia?.(); return; } setTimeout(liga, espera); espera = Math.min(4000, espera * 1.7); };
  }
  // sinal de vida a cada 20 s; se o servidor calar, reconecta. Gente que sumiu na queda sai depois de 5 s
  setInterval(() => { if (aberta && ws) { if (Date.now() - ouvi > 45000) ws.close(); else if (Date.now() - ouvi > 18000) try { ws.send('p'); } catch { } } }, 9000);
  setInterval(() => { if (!aberta && caiuEm && Date.now() - caiuEm > 5000 && outros.size) { outros.clear(); mudou(); } estado(); }, 1000);
  function estado(c) { const e = document.getElementById('rede'); if (!e) return; const t = c === 4001 ? 'Esta sala está cheia. Entre com outro código.' : sala && !aberta && c !== 4000 && (!caiuEm || Date.now() - caiuEm > 1200) && ws === null ? 'Sem conexão com a sala. Tentando de novo…' : ''; if (c === 4001) e.dataset.fixo = '1'; if (e.dataset.fixo && c !== 4001) return; e.hidden = !t; e.textContent = t; }
  window.Rede = { iniciar(c) { cb = c; }, entrar(cod) { sala = cod; liga(); }, sorteia: () => alea(4, LETRAS), diz, get eu() { return eu; }, web: true, get sala() { return sala; }, get ligada() { return aberta; } };
})();
