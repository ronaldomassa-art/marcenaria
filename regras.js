// Serragem & Caos — regras. Nenhum desenho aqui: só estado e lógica, para 1 a 4 jogadores.
// Quem começa a partida roda passo(); os outros aparelhos recebem empacota() e usam aplica().
(function (raiz) {
  const PE = { f: 'peca', m: '' }, BO = m => ({ f: 'borda', m }), KIT = { f: 'kit', m: '' };
  // partes que cada móvel leva; pontos, paciência do cliente (s) e trabalho estimado (s de uma pessoa)
  const MOVEL = {
    banco: { nome: 'Banco', partes: () => [PE, PE], pts: 30, pac: 62, e: 15 }, estante: { nome: 'Estante', partes: () => [PE, PE, PE], pts: 50, pac: 84, e: 21 },
    prateleira: { nome: 'Prateleira', um: true, partes: m => [BO(m)], pts: 30, pac: 58, e: 12 }, nicho: { nome: 'Nicho', partes: m => [BO(m), BO(m)], pts: 60, pac: 90, e: 25 },
    armario: { nome: 'Armário', partes: m => [BO(m), BO(m), KIT], pts: 85, pac: 112, e: 31 }, cozinha: { nome: 'Cozinha', partes: () => [BO('b'), BO('m'), KIT], pts: 95, pac: 116, e: 33 }
  };
  const TINTA = { R: 'r', U: 'a' }, CAIXA = { 1: ['tabua', ''], 3: ['chapa', 'b'], 4: ['chapa', 'm'], 6: ['kit', ''] };
  const DUR = { S: 1.5, M: 1.5, K: 1.2, R: 3.6, U: 3.6, B: 2.8, N: 3.4 }, AUTO = 'RUBN', ELET = 'SBNRUK';
  const AJ = {
    ima: 1, vel: 5.3, raio: .3, corrida: 2.4, tCorrida: .16, esperaCorrida: .75, multa: 10, esteira: 1.9, janela: { 1: 36, 2: 25, 3: 20, 4: 17 }, mult: [1, 1, 1.25, 1.5, 2], turbo: 9,
    maxPed: { 1: 3, 2: 4, 3: 5, 4: 6 }, forca: { 1: .92, 2: 1.75, 3: 2.45, 4: 3.05 }, calma: { 1: 1.4, 2: 1.18, 3: 1.06, 4: 1 }
  };
  const QUEIMA = { 1: 13, 2: 11, 3: 9, 4: 7.5 };
  const VIZ = [[1, 0], [-1, 0], [0, 1], [0, -1]], BELT = { '>': [1, 0], '<': [-1, 0], '^': [0, -1], v: [0, 1] };

  const cel = (g, x, z) => (g.fase.mapa[z] || '')[x] || '#', ehBelt = c => c in BELT, esteira = (g, x, z) => ehBelt(cel(g, x, z));
  const aberta = (g, c) => (c === 'a' ? 0 : 1) === g.pf || g.fase.portas - g.tp < 1.3;   // a que vai fechar espera um instante
  const livre = (g, x, z) => { const c = cel(g, x, z); return c === '.' || ehBelt(c) || ((c === 'a' || c === 'b') && aberta(g, c)); };
  const chave = i => i ? i.f + '-' + (i.m || '') + (i.k ? '-k' : '') : '', final = i => i.f === 'borda' ? 'prateleira' : i.f, movel = i => i.f in MOVEL;
  const novo = (g, f, m = '', k = 0) => ({ id: g.id++, f, m, k }); function sorte(g) { g.sem = g.sem * 16807 % 2147483647; return g.sem / 2147483647; }

  function criar(fase, { semente = Date.now() % 2147483647 || 1, guia = false, modo = 1 } = {}) {
    const m = fase.mapa, g = { fase, modo, L: m[0].length, P: m.length, t: fase.t, tempo: 0, n: 1, nMax: 1, aprendendo: guia, pontos: 0, combo: 0, serie: 0, melhor: 0, tCombo: 99, turbo: 0, entregues: 0, perdidos: 0, fim: false, ped: [], est: [], jog: [], chao: [], ev: [], prox: 0, nPed: 0, id: 1, sem: semente, ult: '', dir: 1, tInv: fase.inverte || 0, escuro: false, tLuz: fase.energia || 0, pf: 0, tp: fase.portas || 0, bx: fase.balsa ? fase.balsa.x0 : 0, bv: 1, tVip: 45 };
    m.forEach((l, z) => [...l].forEach((c, x) => { if (!'#.=~ab><^v'.includes(c)) g.est.push({ c, x, z, n: g.est.length, itens: [], prog: 0, pronto: false, calor: 0, fogo: false, apaga: 0, tFogo: 0 }); }));
    for (const s of g.est) if (s.c === 'X') s.itens.push(novo(g, 'extintor'));
    g.nasce = []; const v = []; for (let z = 1; z < g.P - 1; z++) for (let x = 1; x < g.L - 1; x++) if (m[z][x] === '.') v.push([x, z, Math.abs(x - (g.L - 1) / 2) * .8 + Math.abs(z - 2.6)]); v.sort((a, b) => a[2] - b[2]); for (const a of v) if (g.nasce.length < 4 && g.nasce.every(b => Math.hypot(a[0] - b[0], a[1] - b[1]) > 1.9)) g.nasce.push(a);
    // móveis que a bancada sabe montar nesta fase
    g.monta = []; for (const [f, c] of fase.rec) { const M = MOVEL[f], cor = f === 'nicho' || f === 'armario' ? c : ''; if (!M.um && !g.monta.some(o => o.f === f && o.m === cor)) g.monta.push({ f, m: cor, p: M.partes(cor) }); }
    pedir(g); return g;
  }
  function entrar(g, id, quem = 0) { if (g.jog.some(j => j.id === id) || g.jog.length >= 4) return; const [x, z] = g.nasce[g.jog.length] || g.nasce[0]; g.jog.push({ id, quem, x, z, dx: 0, dz: 1, vx: 0, vz: 0, item: null, alvo: null, chao: null, trab: null, corre: 0, espera: 0, buf: 0, st: [0, 0, 0, 0, 0, 0, 0], ent: { x: 0, z: 0, a: false, d: false } }); g.n = Math.max(1, g.jog.length); g.nMax = Math.max(g.nMax, g.n); }
  function sair(g, id) { const j = g.jog.find(j => j.id === id); if (!j) return; if (j.item) { const [x, z] = perto(g, j.x, j.z); g.chao.push({ i: j.item, x, z, y: 0 }); } g.jog.splice(g.jog.indexOf(j), 1); g.n = Math.max(1, g.jog.length); }

  // ---------- pedidos ----------
  const dados = (g, f, m) => { const M = MOVEL[f], cor = (m === 'r' || m === 'a') ? 1 : 0, k = g.fase.embala ? 1 : 0; return { pts: M.pts + cor * 15 + k * 12, pac: M.pac + cor * 18 + k * 14, e: M.e + cor * 6 + k * 5 }; };
  const RIT = { 0: [.8, 1.2], 1: [1, 1], 2: [1.18, .92] }, paciencia = g => (raiz.CALIBRA?.[g.fase.i]?.p?.[g.n - 1]) || 1, ritmo = g => ((raiz.CALIBRA?.[g.fase.i]?.r?.[g.n - 1]) || g.fase.ritmo || 1) * RIT[g.modo ?? 1][0];
  function pedir(g, vip) {
    const R0 = g.fase.rec; let o; if (g.nPed < Math.min(4, R0.length)) o = R0[g.nPed]; else { const l = R0.length > 1 ? R0.filter(o => o[0] + o[1] !== g.ult) : R0; let r = sorte(g) * l.reduce((s, o) => s + o[2], 0); o = l.find(o => (r -= o[2]) <= 0) || l[0]; }
    g.ult = o[0] + o[1]; g.nPed++; const d = dados(g, o[0], o[1]), v = d.pac * paciencia(g) * AJ.calma[g.n] * RIT[g.modo ?? 1][1] * (vip ? .85 : 1); g.ped.push({ id: g.nPed, f: o[0], m: o[1], vip: vip ? 1 : 0, vida: v, total: v }); g.prox = d.e / (AJ.forca[g.n] * ritmo(g)) * (g.t < 45 && g.fase.mundo > 0 ? .75 : 1); g.ev.push({ k: vip ? 'vip' : 'pedido' });
  }
  const atende = (g, o, i) => i && o.f === final(i) && o.m === (i.m || '') && !!i.k === !!g.fase.embala;

  // ---------- processos ----------
  function proc(g, c, i) {   // o que a máquina faz com a peça: [forma, cor, embalado] ou null
    if (i.k) return null; switch (c) { case 'S': return i.f === 'tabua' ? ['peca', ''] : i.f === 'chapa' ? ['painel', i.m] : null; case 'N': return i.f === 'chapa' ? ['painel', i.m] : null; case 'B': return i.f === 'painel' ? ['borda', i.m] : null; case 'R': case 'U': return (i.f === 'banco' || i.f === 'estante') && !i.m ? [i.f, TINTA[c]] : null; case 'K': return movel(i) && g.fase.embala ? [i.f, i.m, 1] : null; } return null;
  }
  function casa(itens, partes, tudo) { if (tudo ? itens.length !== partes.length : itens.length > partes.length) return false; const r = [...partes]; for (const i of itens) { const k = r.findIndex(p => p.f === i.f && p.m === (i.m || '')); if (k < 0) return false; r.splice(k, 1); } return true; }
  const vira = (g, itens) => g.monta.find(o => casa(itens, o.p, true));
  const semLuz = (g, s) => g.escuro && ELET.includes(s.c);

  function aceita(g, s, i) {   // true, ou o motivo de não caber
    if (s.fogo) return 'Fogo!'; if (i.f === 'extintor') return (s.c === 'X' || s.c === 'C') && !s.itens.length ? true : 'Mãos cheias';
    switch (s.c) {
      case 'C': return s.itens.length ? 'Ocupado' : true; case 'T': return true; case 'X': case 'Z': return 'Mãos cheias';
      case 'D': return g.ped.some(o => atende(g, o, i)) ? true : movel(i) || i.f === 'borda' ? (g.fase.embala && !i.k ? 'Falta embalar' : 'Ninguém pediu') : 'Ainda não está pronto';
      case 'M': if (s.pronto) return 'Ocupada'; if (g.monta.some(o => casa([...s.itens, i], o.p))) return true; return s.itens.length ? 'Não combina' : i.f === 'tabua' || i.f === 'chapa' ? 'Corte antes' : i.f === 'painel' ? 'Falta a borda' : 'Aqui não';
      default: if (CAIXA[s.c]) return i.f === CAIXA[s.c][0] && i.m === CAIXA[s.c][1] ? true : 'Mãos cheias'; if (proc(g, s.c, i)) return s.itens.length ? 'Ocupada' : true; return { S: 'Já cortado', N: 'Só chapa de MDF', B: i.f === 'chapa' ? 'Corte antes' : 'Só peça de MDF', R: i.m ? 'Já pintado' : 'Só banco e estante', U: i.m ? 'Já pintado' : 'Só banco e estante', K: 'Monte antes' }[s.c] || 'Aqui não';
    }
  }
  function colocar(g, s, i, j) {
    if (s.c === 'D') return entregar(g, g.ped.filter(o => atende(g, o, i)).sort((a, b) => b.vip - a.vip || a.vida - b.vida)[0], i, s, j); if (s.c === 'T') { g.ev.push({ k: 'lixo', n: s.n }); return; } if (CAIXA[s.c]) { g.ev.push({ k: 'poe', n: s.n }); return; }
    if (j && TINTA[s.c]) j.st[5]++; s.itens.push(i); s.prog = 0; s.calor = 0; if (s.c !== 'M') s.pronto = false; g.ev.push({ k: 'poe', n: s.n });
  }
  function acao(g, j) {
    const s = j.alvo, h = j.item, nao = l => ({ l, nao: true });
    if (h?.f === 'extintor') { const q = g.est.filter(q => q.fogo && Math.hypot(q.x - j.x, q.z - j.z) < 2).sort((a, b) => Math.hypot(a.x - j.x, a.z - j.z) - Math.hypot(b.x - j.x, b.z - j.z))[0]; if (q) return { l: 'Apagar', f() { j.trab = { s: q, apaga: true }; } }; }
    if (!s) return h ? { l: 'Soltar', f() { let x = j.x + j.dx * .62, z = j.z + j.dz * .62; if (!livre(g, Math.round(x), Math.round(z))) { x = j.x; z = j.z; } const o = { i: h, x, z, y: 0, de: j.id }; g.chao.push(o); j.item = null; if (!livre(g, Math.round(x), Math.round(z))) { const [a, b] = perto(g, x, z); o.voo = { x0: x, z0: z, x1: a, z1: b, t: 0, d: .3 }; } g.ev.push({ k: 'poe' }); } } : j.chao ? { l: 'Pegar', f() { j.item = j.chao.i; const k = g.chao.indexOf(j.chao); if (k >= 0) g.chao.splice(k, 1); j.chao = null; g.ev.push({ k: 'pega' }); } } : null;
    if (s.fogo) return nao('Traga o extintor'); if (s.c === 'Z') return g.escuro ? { l: 'Religar', f() { j.trab = { s, liga: true }; } } : nao('Está ligado');
    if (h) { const a = aceita(g, s, h); return a !== true ? nao(a) : { l: { D: 'Entregar', T: 'Jogar fora', R: 'Pintar', U: 'Pintar', M: 'Juntar', X: 'Guardar' }[s.c] || (CAIXA[s.c] ? 'Devolver' : 'Colocar'), f() { j.item = null; colocar(g, s, h, j); } }; }
    if (CAIXA[s.c]) return { l: 'Pegar', f() { j.item = novo(g, ...CAIXA[s.c]); g.ev.push({ k: 'pega', n: s.n }); } };
    const pegar = () => ({ l: 'Pegar', f() { j.item = s.itens.pop(); s.prog = 0; s.calor = 0; if (!s.itens.length) s.pronto = false; g.ev.push({ k: 'pega', n: s.n }); } });
    if (s.c === 'C' || s.c === 'X') return s.itens.length ? pegar() : null; if (s.c === 'T') return null; if (s.c === 'D') return nao('Traga um móvel'); if (!s.itens.length) return nao(s.c === 'M' ? 'Traga peças' : 'Traga uma peça'); if (s.pronto) return pegar();
    if (AUTO.includes(s.c)) return nao(g.escuro ? 'Sem energia' : 'Espere um pouco'); if (s.c === 'M') return vira(g, s.itens) ? { l: 'Montar', f() { j.trab = { s }; } } : pegar(); if (semLuz(g, s)) return nao('Sem energia'); return { l: s.c === 'S' ? 'Serrar' : 'Embalar', f() { j.trab = { s }; } };
  }

  // ---------- arremesso, chão e esteira ----------
  function perto(g, x, z) { let b = g.nasce[0], n = 99; for (let c = Math.round(z) - 3; c <= Math.round(z) + 3; c++) for (let a = Math.round(x) - 3; a <= Math.round(x) + 3; a++) if (cel(g, a, c) === '.') { const q = Math.hypot(a - x, c - z); if (q < n) { n = q; b = [a, c]; } } return b; }
  function mira(g, j) {
    let b = null, n = 99; const ver = (x, z, o, extra) => { const a = x - j.x, c = z - j.z, q = Math.hypot(a, c); if (q < 1.4 || q > 7) return; const h = Math.acos(Math.max(-1, Math.min(1, (a * j.dx + c * j.dz) / q))) * 57.3; if (h > 24) return; const v = q * .3 + h / 15 + extra; if (v < n) { n = v; b = { x, z, ...o }; } };
    for (const q of g.jog) if (q !== j && !q.item && !q.trab) ver(q.x, q.z, { j: q }, -.6); for (const s of g.est) if (!'TXZ1346'.includes(s.c) && aceita(g, s, j.item) === true) ver(s.x, s.z, { s }, s.c === 'C' ? 2.4 : 0); if (b) return b;
    let x = j.x, z = j.z; for (let k = .5; k <= 3.8; k += .25) { const a = j.x + j.dx * k, c = j.z + j.dz * k; if (cel(g, Math.round(a), Math.round(c)) === '#') break; if (livre(g, Math.round(a), Math.round(c))) { x = a; z = c; } } return { x, z };
  }
  function jogar(g, j) { const a = mira(g, j); g.chao.push({ i: j.item, x: j.x, z: j.z, y: .7, de: j.id, voo: { x0: j.x, z0: j.z, x1: a.x, z1: a.z, t: 0, d: Math.max(.22, Math.hypot(a.x - j.x, a.z - j.z) / 10), s: a.s, de: j.id } }); j.item = null; j.st[4]++; g.ev.push({ k: 'joga' }); }
  const donoDe = (g, o) => g.jog.find(j => j.id === o.de);
  function voar(g, o, dt) {
    const v = o.voo; v.t += dt; const k = Math.min(1, v.t / v.d); o.x = v.x0 + (v.x1 - v.x0) * k; o.z = v.z0 + (v.z1 - v.z0) * k; o.y = .7 + Math.sin(k * Math.PI) * 1.1 - (v.s ? 0 : .7 * k);
    if (k > .35 && v.de) { const q = g.jog.find(q => q.id !== v.de && !q.item && !q.trab && Math.hypot(q.x - o.x, q.z - o.z) < .8); if (q) { q.item = o.i; g.ev.push({ k: 'agarrou', x: q.x, z: q.z }); return true; } }
    if (k < 1) return false; o.voo = null; o.y = 0; if (v.s && aceita(g, v.s, o.i) === true) { colocar(g, v.s, o.i, donoDe(g, o)); return true; }
    if (!livre(g, Math.round(o.x), Math.round(o.z))) { const [x, z] = perto(g, o.x, o.z); o.voo = { x0: o.x, z0: o.z, x1: x, z1: z, t: 0, d: .25 }; } else g.ev.push({ k: 'poe' }); return false;
  }
  const rumoBelt = (g, x, z) => { const b = BELT[cel(g, x, z)]; return b ? [b[0] * g.dir, b[1] * g.dir] : null; };
  function rolar(g, o, dt) {
    const x = Math.round(o.x), z = Math.round(o.z), b = rumoBelt(g, x, z); if (!b) return false; const [a, c] = b, f = Math.min(1, dt * 9); if (a) o.z += (z - o.z) * f; else o.x += (x - o.x) * f; const v = AJ.esteira * dt, av = (o.x - x) * a + (o.z - z) * c;
    for (const p of g.chao) if (p !== o && !p.voo) { const d = (p.x - o.x) * a + (p.z - o.z) * c, l = Math.abs(a ? p.z - o.z : p.x - o.x); if (d > 0 && d < .8 && l < .4) return false; }
    const nx = x + a, nz = z + c, s = g.est.find(s => s.x === nx && s.z === nz);
    if (s && av >= 0) { if (!CAIXA[s.c] && s.c !== 'T' && aceita(g, s, o.i) === true) { o.x += a * v; o.z += c * v; if (av > .35) { colocar(g, s, o.i, donoDe(g, o)); return true; } } else if (s.c === 'D') { o.preso = (o.preso || 0) + dt; if (o.preso > 1.6) { o.preso = 0; const [px, pz] = perto(g, o.x, o.z); o.voo = { x0: o.x, z0: o.z, x1: px, z1: pz, t: 0, d: .35 }; g.ev.push({ k: 'nao', n: s.n, l: 'Ninguém pediu' }); } } return false; }
    if (!s && av >= 0 && !livre(g, nx, nz)) return false; o.x += a * v; o.z += c * v; return false;
  }
  function entregar(g, p, i, s, j) {
    if (!p) return; g.ped.splice(g.ped.indexOf(p), 1); const segue = g.tCombo < AJ.janela[g.n] || !g.entregues; g.combo = segue ? Math.min(4, g.combo + 1) : 1; g.serie = segue ? g.serie + 1 : 1; g.tCombo = 0; g.melhor = Math.max(g.melhor, g.serie); if (j) j.st[2]++;
    const v = Math.round(dados(g, p.f, p.m).pts * AJ.mult[g.combo] * (p.vip ? 2 : 1)); g.pontos += v; g.entregues++; if (g.aprendendo) { g.aprendendo = false; g.prox = 1.5; g.ev.push({ k: 'aprendeu' }); } if (g.serie % 5 === 0) { g.turbo = AJ.turbo; g.ev.push({ k: 'turbo' }); } if (!g.ped.length) pedir(g); g.ev.push({ k: 'entrega', v, c: g.serie, i: chave(i), n: s.n, vip: p.vip });
  }

  // ---------- ajuda de mira: perto de uma bancada útil para o que a pessoa segura, o corpo tende a se alinhar ----------
  function util(g, j, s) {   // 0 não serve agora, .5 serve, 1 é a certa
    const h = j.item; if (h) { if (h.f === 'extintor') return s.fogo ? 1 : 0; if (s.fogo) return 0; if (s.c === 'D') return g.ped.some(o => atende(g, o, h)) ? 1 : 0; if ('CTXZ'.includes(s.c) || CAIXA[s.c]) return 0; return aceita(g, s, h) === true ? 1 : 0; }
    if (s.fogo) return 0; if (s.c === 'Z') return g.escuro ? 1 : 0; if (CAIXA[s.c]) return .5; if (!s.itens.length || s.c === 'X') return 0; if (s.pronto) return 1; if (s.c === 'C') return .5; if (AUTO.includes(s.c)) return 0; return s.c === 'M' ? (vira(g, s.itens) ? 1 : 0) : semLuz(g, s) ? 0 : 1;
  }
  function ima(g, j, ix, iz, anda) {   // vaga em frente à bancada para onde vale a pena ir, ou null
    let b = null, n = 9; for (const s of g.est) { if (Math.abs(s.x - j.x) > 2 || Math.abs(s.z - j.z) > 2) continue; const u = util(g, j, s); if (!u) continue; for (const [a, c] of VIZ) { const x = s.x + a, z = s.z + c; if (!livre(g, x, z)) continue; const dx = x - a * .14 - j.x, dz = z - c * .14 - j.z, d = Math.hypot(dx, dz); if (d > (anda ? 1.3 : .62)) continue; const sx = s.x - j.x, sz = s.z - j.z, l = Math.hypot(sx, sz) || 1, o = anda ? (sx * ix + sz * iz) / l / (Math.hypot(ix, iz) || 1) : (sx * j.dx + sz * j.dz) / l; if (o < (anda ? .62 : .2)) continue; const v = d + (1 - o) * .9 + (1 - u) * .5; if (v < n) { n = v; b = { s, a, c, dx, dz, d, u }; } } } return b;
  }

  // ---------- movimento ----------
  function solidos(g, x, z) { const c = cel(g, x, z); if (livre(g, x, z)) return null; if (c === '~' && g.fase.balsa) { const a = g.bx - .5, b = g.bx + g.fase.balsa.l - .5; if (x + .5 <= a || x - .5 >= b) return [[x - .5, x + .5]]; const r = []; if (x - .5 < a) r.push([x - .5, a]); if (x + .5 > b) r.push([b, x + .5]); return r; } return [[x - .5, x + .5]]; }
  function mover(g, j, dt) {
    let { x: ix, z: iz } = j.ent; const m = Math.hypot(ix, iz); if (m > 1) { ix /= m; iz /= m; } const anda = m > .18, ve = AJ.vel * (g.turbo > 0 ? 1.25 : 1); if (anda) { const k = Math.hypot(ix, iz); j.dx = ix / k; j.dz = iz / k; }
    j.espera = Math.max(0, j.espera - dt); let vx = anda ? ix * ve : 0, vz = anda ? iz * ve : 0; if (j.corre > 0) { j.corre -= dt; vx = j.dx * AJ.vel * AJ.corrida; vz = j.dz * AJ.vel * AJ.corrida; }
    if (!j.trab && j.corre <= 0 && !esteira(g, Math.round(j.x), Math.round(j.z))) { const i = ima(g, j, ix, iz, anda); if (i) { const lat = i.a ? i.dz : i.dx, k = i.u * AJ.ima; if (anda) { const v = Math.max(-1, Math.min(1, lat * 4)) * 2.1 * k * (1 - i.d / 1.9); if (i.a) vz += v; else vx += v; } else { j.dx += (-i.a - j.dx) * Math.min(1, dt * 9 * k); j.dz += (-i.c - j.dz) * Math.min(1, dt * 9 * k); const l = Math.hypot(j.dx, j.dz) || 1; j.dx /= l; j.dz /= l; if (i.d > .05) { const q = Math.min(1.5, i.d * 5) * k; vx = i.dx / i.d * q; vz = i.dz / i.d * q; } } } }
    const f = 1 - Math.exp(-dt * 24); j.vx += (vx - j.vx) * f; j.vz += (vz - j.vz) * f; if (j.trab) { if (m > .35 || j.corre > 0) j.trab = null; else j.vx = j.vz = 0; }
    const cx0 = Math.round(j.x), cz0 = Math.round(j.z), b = !j.trab && rumoBelt(g, cx0, cz0), bal = cel(g, cx0, cz0) === '~' && g.fase.balsa ? g.bv * g.fase.balsa.vel : 0; j.x += (j.vx + (b ? b[0] * AJ.esteira * .4 : 0) + bal) * dt; j.z += (j.vz + (b ? b[1] * AJ.esteira * .4 : 0)) * dt;
    for (const q of g.jog) if (q !== j) { const a = j.x - q.x, c = j.z - q.z, d = Math.hypot(a, c); if (d < .52 && d > 1e-4) { const k = (.52 - d) * .35; j.x += a / d * k + c / d * k * .5; j.z += c / d * k - a / d * k * .5; } }   // esbarrou: escorrega de lado, ninguém trava ninguém
    for (let k = 0; k < 2; k++) { const cx = Math.round(j.x), cz = Math.round(j.z); for (let z = cz - 1; z <= cz + 1; z++) for (let x = cx - 1; x <= cx + 1; x++) for (const [a, c] of solidos(g, x, z) || []) { const px = Math.max(a, Math.min(j.x, c)), pz = Math.max(z - .5, Math.min(j.z, z + .5)), ex = j.x - px, ez = j.z - pz, q = Math.hypot(ex, ez); if (q < AJ.raio && q > 1e-6) { j.x = px + ex / q * AJ.raio; j.z = pz + ez / q * AJ.raio; } else if (q <= 1e-6) { const [u, w] = perto(g, j.x, j.z), l = Math.hypot(u - j.x, w - j.z) || 1; j.x += (u - j.x) / l * Math.min(l, .25); j.z += (w - j.z) / l * Math.min(l, .25); } } }
  }
  function mirar(g, j) {
    if (j.trab) { j.alvo = j.trab.s; j.chao = null; return; } let b = null, n = 9; const h = j.item;
    for (const s of g.est) {
      if (Math.abs(s.x - j.x) > 1.3 || Math.abs(s.z - j.z) > 1.3) continue; const px = Math.max(s.x - .5, Math.min(j.x, s.x + .5)), pz = Math.max(s.z - .5, Math.min(j.z, s.z + .5)), q = Math.hypot(px - j.x, pz - j.z); if (q > .72) continue; const cx = s.x - j.x, cz = s.z - j.z, o = (cx * j.dx + cz * j.dz) / (Math.hypot(cx, cz) || 1); if (o < .25) continue;
      let v = q + (1 - o) * .8 + (s === j.alvo ? -.08 : 0); if (!h && s.c === 'C' && !s.itens.length) v += .7; if (!h && s.c === 'T') v += .6; if (h && aceita(g, s, h) !== true) v += .2; if (h && s.c === 'T') v += .3; v -= util(g, j, s) * .24; if (v < n) { n = v; b = s; }
    }
    j.chao = null; if (!h) for (const o of g.chao) { if (o.voo) continue; const x = o.x - j.x, z = o.z - j.z, q = Math.hypot(x, z); if (q > 1.1) continue; const v = q * .5 + (q > .3 ? (1 - (x * j.dx + z * j.dz) / q) * .4 : 0); if (v < Math.min(n, 1)) { n = v; b = null; j.chao = o; } } j.alvo = b && !h && 'CXT'.includes(b.c) && !b.itens.length ? null : b;
  }
  // quem joga em outro aparelho anda lá, sem espera; aqui só acompanhamos a posição que ele manda
  function seguirAparelho(g, j, dt) { const f = j.fora, k = 1 - Math.exp(-dt * 26), ex = f.x - j.x, ez = f.z - j.z, d = Math.hypot(ex, ez), x0 = j.x, z0 = j.z; if (d > 3) { j.x = f.x; j.z = f.z; } else { j.x += ex * k; j.z += ez * k; } j.vx += ((j.x - x0) / dt - j.vx) * Math.min(1, dt * 14); j.vz += ((j.z - z0) / dt - j.vz) * Math.min(1, dt * 14); j.dx = f.dx; j.dz = f.dz; if (j.corre > 0) j.corre -= dt; j.espera = Math.max(0, j.espera - dt); if (j.trab && (Math.hypot(j.ent.x, j.ent.z) > .35 || j.corre > 0)) j.trab = null; }

  // ---------- passo ----------
  function passo(g, dt) {
    if (g.fim) return; g.tempo += dt; const F = g.fase; if (F.balsa) { const b = F.balsa, mx = b.x1 - b.l + 1; g.bx += g.bv * b.vel * dt; if (g.bx >= mx) { g.bx = mx; g.bv = -1; } if (g.bx <= b.x0) { g.bx = b.x0; g.bv = 1; } } const dm = dt * (g.turbo > 0 ? 1.45 : 1);
    for (const j of g.jog) {
      const fora = j.fora; if (j.ent.d) { j.ent.d = false; if (j.item && j.item.f !== 'extintor') { j.trab = null; jogar(g, j); } else if (j.espera <= 0) { j.corre = AJ.tCorrida; j.espera = AJ.esperaCorrida; j.st[6]++; g.ev.push({ k: 'corre', x: j.x, z: j.z }); } }
      if (fora) seguirAparelho(g, j, dt); else mover(g, j, dt); mirar(g, j); if (fora && fora.n >= 0 && g.est[fora.n] && !j.trab && Math.hypot(g.est[fora.n].x - j.x, g.est[fora.n].z - j.z) < 2) { j.alvo = g.est[fora.n]; j.chao = null; }
      if (j.ent.a) { j.ent.a = false; if (!j.trab) j.buf = .16; }   // apertar um pouco antes de chegar também conta
      if (j.buf > 0 && !j.trab) { j.buf -= dt; const a = acao(g, j), z = j.buf <= 0; if (a && !a.nao && (a.l !== 'Soltar' || z)) { j.buf = 0; a.f(); } else if (a?.nao && z) g.ev.push({ k: 'nao', l: a.l, n: j.alvo.n, j: j.id }); }
      const t = j.trab; if (!t) continue; const s = t.s;
      if (t.apaga) { if (!s.fogo) j.trab = null; else if ((s.apaga += dt / 1.1) >= 1) { s.fogo = false; s.apaga = 0; j.trab = null; j.st[3]++; g.ev.push({ k: 'apagou', n: s.n }); } continue; } if (t.liga) { if (!g.escuro) j.trab = null; else if ((s.prog += dt / .9) >= 1) { s.prog = 0; g.escuro = false; g.tLuz = F.energia; j.trab = null; j.st[3]++; g.ev.push({ k: 'ligou', n: s.n }); } continue; }
      if (s.fogo || !s.itens.length || s.pronto || semLuz(g, s)) { j.trab = null; continue; } const a = s.prog; s.prog += dm / DUR[s.c]; if (s.c !== 'S' && Math.floor(a * 4) !== Math.floor(s.prog * 4)) g.ev.push({ k: 'martelo', n: s.n });
      if (s.prog >= 1) { if (s.c === 'M') { const v = vira(g, s.itens); if (!v) { s.prog = 0; j.trab = null; continue; } s.itens = [novo(g, v.f, v.m)]; j.st[1]++; } else { const p = proc(g, s.c, s.itens[0]); s.itens = [novo(g, ...p)]; j.st[s.c === 'S' ? 0 : 1]++; } s.prog = 0; s.pronto = true; j.trab = null; g.ev.push({ k: 'pronto', n: s.n }); }
    }
    for (let k = g.chao.length - 1; k >= 0; k--) { const o = g.chao[k]; if (o.voo ? voar(g, o, dt) : rolar(g, o, dt)) g.chao.splice(k, 1); }
    for (const s of g.est) {
      if (AUTO.includes(s.c) && s.itens.length && !s.fogo) { if (!s.pronto) { if (!g.escuro) s.prog += dm / DUR[s.c]; if (s.prog >= 1) { const p = proc(g, s.c, s.itens[0]); s.itens = [novo(g, ...p)]; s.pronto = true; s.prog = 0; s.calor = 0; g.ev.push({ k: 'pintou', n: s.n }); } } else if (F.fogo && s.c !== 'N' && !g.aprendendo) { const a = s.calor; s.calor += dt / QUEIMA[g.n]; if (s.calor > .55 && Math.floor(a * 12) !== Math.floor(s.calor * 12)) g.ev.push({ k: 'alerta', n: s.n }); if (s.calor >= 1.2) queimar(g, s); } }
      if (s.fogo && (s.tFogo += dt) > 11) { s.tFogo = 0; const v = g.est.find(q => !q.fogo && 'CMSRUBNK'.includes(q.c) && Math.abs(q.x - s.x) + Math.abs(q.z - s.z) === 1); if (v && g.est.filter(q => q.fogo).length < 4) queimar(g, v); }
    }
    if (g.turbo > 0) g.turbo = Math.max(0, g.turbo - dt); if (g.aprendendo) return; g.tCombo += dt;   // no primeiro pedido o relógio espera
    if (F.inverte) { const a = g.tInv; g.tInv -= dt; if (a > 2.5 && g.tInv <= 2.5) g.ev.push({ k: 'vaiInverter' }); if (g.tInv <= 0) { g.dir *= -1; g.tInv = F.inverte; g.ev.push({ k: 'inverteu' }); } }
    if (F.portas) { const a = g.tp; g.tp -= dt; if (a > 1.5 && g.tp <= 1.5) g.ev.push({ k: 'vaiFechar' }); if (g.tp <= 0) { g.pf ^= 1; g.tp = F.portas; g.ev.push({ k: 'porta' }); } } if (F.energia && !g.escuro) { g.tLuz -= dt; if (g.tLuz <= 0) { g.escuro = true; g.ev.push({ k: 'escureceu' }); } }
    if (F.vip && (g.tVip -= dt) <= 0 && g.ped.length < AJ.maxPed[g.n] + 1 && g.t > 25) { g.tVip = 48; pedir(g, true); }
    const a = g.t; g.t = Math.max(0, g.t - dt); if (a > 30 && g.t <= 30) g.ev.push({ k: 'reta' }); if (g.t < 10 && Math.ceil(a) !== Math.ceil(g.t)) g.ev.push({ k: 'tique' });
    for (const p of [...g.ped]) if ((p.vida -= dt) <= 0) { g.ped.splice(g.ped.indexOf(p), 1); g.perdidos++; g.combo = 0; g.serie = 0; g.pontos = Math.max(0, g.pontos - AJ.multa); g.ev.push({ k: 'perdeu', v: AJ.multa }); }
    g.prox -= dt * (g.ped.length < 2 ? 1.8 : 1); if (g.ped.length < AJ.maxPed[g.n] && (g.prox <= 0 || !g.ped.length)) pedir(g); if (g.t <= 0) { g.fim = true; g.ev.push({ k: 'fim' }); }
  }
  function queimar(g, s) { s.fogo = true; s.tFogo = s.apaga = 0; s.itens = s.itens.filter(i => i.f === 'extintor'); s.prog = s.calor = 0; s.pronto = false; g.ev.push({ k: 'fogo', n: s.n }); }
  const estrelas = (fase, n, modo = 1) => { const k = Math.max(1, Math.min(4, n)) - 1; return ((raiz.CALIBRA?.[fase.i]?.e || [])[k] || [100, 200, 300]).map(v => Math.round(v * [.72, 1, 1.12][modo] / 10) * 10); };

  // ---------- rede: estado compacto ----------
  const r2 = v => Math.round(v * 100) / 100;
  const empacota = g => ({
    t: r2(g.t), a: g.aprendendo ? 1 : 0, p: g.pontos, c: g.combo, b: g.melhor, e: g.entregues, x: g.perdidos, f: g.fim ? 1 : 0, w: [g.dir, g.escuro ? 1 : 0, g.pf, r2(g.tp), r2(g.bx), g.bv, r2(g.turbo), g.nMax, r2(g.tInv)],
    j: g.jog.map(j => [j.id, j.quem, r2(j.x), r2(j.z), r2(j.dx), r2(j.dz), r2(j.vx), r2(j.vz), chave(j.item), j.trab ? j.trab.s.n : -1, j.trab ? (j.trab.apaga ? 1 : j.trab.liga ? 2 : 0) : 0, j.corre > 0 ? 1 : 0, ...(g.fim ? [j.st] : [])]),
    s: g.est.filter(s => s.itens.length || s.fogo || s.prog).map(s => [s.n, s.itens.map(chave).join(), r2(s.prog), (s.pronto ? 1 : 0) + (s.fogo ? 2 : 0), r2(s.calor), r2(s.apaga)]), h: g.chao.map(o => [o.i.id, chave(o.i), r2(o.x), r2(o.z), r2(o.y || 0), o.voo ? 1 : 0]), o: g.ped.map(p => [p.id, p.f, p.m, r2(p.vida), r2(p.total), p.vip])
  });
  // aparelho convidado: pegar, largar e começar a trabalhar aparecem na hora; o dono da partida confirma logo depois
  const PREVE = ['Pegar', 'Colocar', 'Juntar', 'Pintar', 'Devolver', 'Guardar'], TRABALHO = ['Serrar', 'Montar', 'Embalar'];
  function preve(g, j) {
    const s = j.alvo, a = !j.trab && s ? acao(g, j) : null; if (!a || a.nao) return; const ag = g.rel || 0; if (TRABALHO.includes(a.l)) { a.f(); j.pt = ag + .7; return; } if (!PREVE.includes(a.l)) return;
    const n = g.ev.length, k = j.item ? 'poe' : 'pega'; a.f(); g.ev.length = n; g.ev.push({ k, n: s.n, ja: 1 }); (g.eco ||= []).push({ k, n: s.n, t: ag + 1.2 }); j.prev = { k: chave(j.item), n: s.n, t: ag + .8 };
  }
  const abre = (k, id = 0) => { const [f, m, e] = String(k).split('-'); return { id, f, m: m || '', k: e === 'k' ? 1 : 0 }; }, N = v => +v || 0;
  function aplica(g, d, meus) {
    const w = d.w || []; Object.assign(g, { t: N(d.t), aprendendo: !!d.a, pontos: N(d.p), combo: Math.min(4, N(d.c)), melhor: N(d.b), entregues: N(d.e), perdidos: N(d.x), fim: !!d.f, dir: w[0] === -1 ? -1 : 1, escuro: !!w[1], pf: w[2] ? 1 : 0, tp: N(w[3]), bv: w[5] === -1 ? -1 : 1, turbo: N(w[6]), nMax: Math.max(1, Math.min(4, N(w[7]))), tInv: N(w[8]) }); g.bxr = N(w[4]); if (g.bx === undefined || Math.abs(g.bx - g.bxr) > 1.5) g.bx = g.bxr; const vivos = new Set(), segura = new Set();
    for (const a of d.j || []) { const eu = meus.has(a[0]); vivos.add(a[0]); let j = g.jog.find(j => j.id === a[0]); if (!j) { entrar(g, a[0], a[1]); j = g.jog.find(j => j.id === a[0]); if (!j) continue; j.x = N(a[2]); j.z = N(a[3]); } j.quem = N(a[1]); j.rx = N(a[2]); j.rz = N(a[3]); j.nova = true; if (eu && Math.hypot(j.rx - j.x, j.rz - j.z) > 3.4) { j.x = j.rx; j.z = j.rz; } if (!eu) { j.dx = N(a[4]); j.dz = N(a[5]); } j.rvx = N(a[6]); j.rvz = N(a[7]); if (eu && j.prev && ((a[8] || '') === (j.prev.k || '') || (g.rel || 0) > j.prev.t)) j.prev = null; if (eu && j.prev) segura.add(j.prev.n); else if (chave(j.item) !== a[8]) j.item = a[8] ? abre(a[8]) : null; const s = g.est[a[9]]; if (s) j.pt = 0; if (!(eu && j.trab && !s && j.pt > (g.rel || 0) && Math.hypot(j.ent.x, j.ent.z) <= .35)) j.trab = s && !(eu && Math.hypot(j.ent.x, j.ent.z) > .35) ? { s, apaga: a[10] === 1, liga: a[10] === 2 } : null; if (!eu) j.corre = a[11] ? .1 : 0; if (Array.isArray(a[12])) j.st = a[12].map(N); }
    g.jog = g.jog.filter(j => vivos.has(j.id)); g.n = Math.max(1, g.jog.length); const m = new Map((d.s || []).map(a => [a[0], a]));
    for (const s of g.est) { if (segura.has(s.n)) continue; const a = m.get(s.n); if (!a) { s.itens = []; s.prog = s.calor = s.apaga = 0; s.pronto = s.fogo = false; continue; } if (s.itens.map(chave).join() !== a[1]) s.itens = a[1] ? a[1].split(',').map(k => abre(k)) : []; const pr = !!(a[3] & 1), pg = N(a[2]); s.prog = !pr && pg > 0 && Math.abs(pg - s.prog) < .12 ? s.prog + (pg - s.prog) * .3 : pg; s.pronto = pr; s.fogo = !!(a[3] & 2); s.calor = N(a[4]); s.apaga = N(a[5]); }
    const v = new Map(g.chao.map(o => [o.i.id, o])); g.chao = (d.h || []).map(a => { const o = v.get(a[0]) || { i: abre(a[1], a[0]), x: N(a[2]), z: N(a[3]) }; o.rx = N(a[2]); o.rz = N(a[3]); o.y = N(a[4]); o.voo = a[5] ? { t: 0, d: 1 } : null; return o; });
    g.ped = (d.o || []).filter(a => a[1] in MOVEL).map(a => ({ id: N(a[0]), f: a[1], m: 'rabm'.includes(a[2]) ? a[2] : '', vida: N(a[3]), total: N(a[4]) || 1, vip: a[5] ? 1 : 0 }));
  }
  // aparelho convidado: cada um anda na hora no próprio aparelho; os colegas são desenhados com suavidade
  function acompanha(g, dt, meus) {
    const ag = (g.rel = (g.rel || 0) + dt), f = 1 - Math.exp(-dt * 18), dm = dt * (g.turbo > 0 ? 1.45 : 1); if (g.fase.balsa && !g.fim) { const b = g.fase.balsa; g.bxr += g.bv * b.vel * dt; g.bxr = Math.max(b.x0, Math.min(b.x1 - b.l + 1, g.bxr)); g.bx += (g.bxr - g.bx) * f; } g.t = g.aprendendo || g.fim ? g.t : Math.max(0, g.t - dt); for (const p of g.ped) if (!g.aprendendo) p.vida -= dt;
    for (const j of g.jog) {
      if (meus.has(j.id)) mover(g, j, dt);
      else if (j.rx !== undefined) { const h = j.hist ||= []; if (j.nova) { h.push([ag, j.rx, j.rz]); j.nova = false; if (h.length > 12) h.shift(); } const q = ag - .11; while (h.length > 2 && h[1][0] <= q) h.shift(); const [a, b] = h; let x = j.rx, z = j.rz; if (a && b) { const k = Math.max(0, Math.min(1.25, (q - a[0]) / (b[0] - a[0] || 1))); x = a[1] + (b[1] - a[1]) * k; z = a[2] + (b[2] - a[2]) * k; } else if (a) { x = a[1]; z = a[2]; } if (Math.hypot(x - j.x, z - j.z) > 3) { j.x = x; j.z = z; } else { j.x += (x - j.x) * Math.min(1, dt * 40); j.z += (z - j.z) * Math.min(1, dt * 40); } j.vx += (j.rvx - j.vx) * f; j.vz += (j.rvz - j.vz) * f; }
      mirar(g, j); if (j.trab && !j.trab.apaga && !j.trab.liga && DUR[j.trab.s.c]) j.trab.s.prog = Math.min(.995, j.trab.s.prog + dm / DUR[j.trab.s.c]);
    }
    for (const s of g.est) if (AUTO.includes(s.c) && s.itens.length && !s.pronto && !g.escuro) s.prog = Math.min(.995, s.prog + dm / DUR[s.c]);
    for (const o of g.chao) if (o.rx !== undefined) { const b = !o.voo && rumoBelt(g, Math.round(o.rx), Math.round(o.rz)); if (b) { o.rx += b[0] * AJ.esteira * dt * .7; o.rz += b[1] * AJ.esteira * dt * .7; } const k = Math.hypot(o.rx - o.x, o.rz - o.z) > 3 ? 1 : f; o.x += (o.rx - o.x) * k; o.z += (o.rz - o.z) * k; }
  }

  // ---------- próximo passo: alimenta a seta de ajuda e os robôs que calibram a dificuldade ----------
  function rumo(i, a) { if (i.k) return null; if (i.f === a.f && i.m === a.m) return 'M'; if (a.f === 'peca') return i.f === 'tabua' ? 'S' : null; if (a.f === 'borda' && i.m === a.m) return i.f === 'painel' ? 'B' : i.f === 'chapa' ? 'NS' : null; return null; }
  const NIV = { tabua: 0, chapa: 0, painel: 1, borda: 2, peca: 2, kit: 2 }, CX = a => a.f === 'peca' ? '1' : a.f === 'kit' ? '6' : a.m === 'b' ? '3' : '4';
  function tarefas(g, j) {
    const T = [], us = new Set(), todos = []; for (const q of g.jog) if (q.item) todos.push({ i: q.item, q }); for (const s of g.est) if (!s.fogo) for (const i of s.itens) { const p = AUTO.includes(s.c) && !s.pronto && proc(g, s.c, i); todos.push({ i, s, v: p ? { f: p[0], m: p[1], k: 0 } : i }); } for (const o of g.chao) todos.push({ i: o.i, o }); for (const t of todos) t.v ||= t.i;
    const pega = f => { let b = null, n = -1; for (const t of todos) { if (us.has(t.i)) continue; const r = f(t.v, t); if (r === null || r === false) continue; const v = 1 + (NIV[t.v.f] || 0) * 2 + (t.q === j ? .5 : 0); if (v > n) { n = v; b = t; } } if (b) us.add(b.i); return b; };
    const ps = g.ped.slice(0, Math.max(2, g.n + 1)); for (const o of ps) {
      const M = MOVEL[o.f], cor = o.m === 'r' ? 'R' : o.m === 'a' ? 'U' : '', cru = cor ? '' : o.m, fim = v => final(v) === o.f;
      if (g.fase.embala) { const t = pega(v => fim(v) && v.k && v.m === o.m ? 1 : null); if (t) { T.push({ ...t, d: 'D', k: o.id + 'd' }); continue; } }
      let t = pega(v => fim(v) && !v.k && v.m === o.m ? 1 : null); if (t) { T.push({ ...t, d: g.fase.embala ? 'K' : 'D', k: o.id + 'e' }); continue; } if (cor) { t = pega(v => v.f === o.f && !v.k && !v.m ? 1 : null); if (t) { T.push({ ...t, d: cor, k: o.id + 'c' }); continue; } }
      const partes = M.partes(cru); let falta = [...partes], B = null; if (!M.um) { B = g.est.filter(s => s.c === 'M' && !s.pronto && !s.fogo && s.itens.length && !s.itens.some(i => us.has(i)) && casa(s.itens, partes)).sort((a, b) => b.itens.length - a.itens.length)[0]; if (B) for (const i of B.itens) { us.add(i); falta.splice(falta.findIndex(p => p.f === i.f && p.m === i.m), 1); } if (!falta.length) { T.push({ monta: B, k: o.id + 'm' }); continue; } }
      falta.forEach((a, n) => { t = pega((v, t) => t.s?.c === 'M' ? null : rumo(v, a)); if (t) T.push({ ...t, d: rumo(t.v, a), B, k: o.id + 'p' + n, n }); else T.push({ cria: CX(a), k: o.id + 'n' + n }); });
    } return T;
  }
  function sugestao(g, j) {
    const h = j.item, dist = s => Math.hypot(s.x - j.x, s.z - j.z), outros = g.jog.filter(q => q !== j), outro = s => outros.some(q => q.meta === s), alc = s => VIZ.some(([a, b]) => { const c = cel(g, s.x + a, s.z + b); return c === '.' || ehBelt(c); });
    const acha = f => { let b = null, n = 1e9; for (const s of g.est) if (!s.fogo && !outro(s) && f(s) && alc(s)) { const d = dist(s); if (d < n) { n = d; b = s; } } return b; }, fogo = g.est.filter(s => s.fogo).sort((a, b) => dist(a) - dist(b))[0], larga = () => ({ s: acha(s => s.c === 'C' && !s.itens.length) || acha(s => s.c === 'T') });
    if (h?.f === 'extintor') return fogo ? { s: fogo, apaga: true } : { s: acha(s => s.c === 'X' && !s.itens.length) || larga().s }; const bomb = outros.some(q => q.item?.f === 'extintor' || q.meta?.c === 'X');
    if (fogo && !h && !bomb) { const x = acha(s => s.itens.some(i => i.f === 'extintor')); if (x) return { s: x }; const o = g.chao.find(o => o.i.f === 'extintor'); if (o) return { o }; } if (g.escuro && !h && !outros.some(q => q.meta?.c === 'Z' || q.trab?.liga)) { const z = acha(s => s.c === 'Z'); if (z) return { s: z }; }
    const T = tarefas(g, j), pegos = new Set(outros.map(q => q.tk)), dest = t => t.d === 'M' ? (t.B ? (aceita(g, t.B, t.i) === true ? t.B : null) : acha(s => s.c === 'M' && !s.itens.length)) : acha(s => t.d.includes(s.c) && aceita(g, s, t.i) === true);
    if (h) { const t = T.find(t => t.i === h); if (!t) { let liv = 0; for (const s of g.est) if (s.c === 'C' && !s.itens.length) liv++; return liv > 5 && !movel(h) ? larga() : { s: acha(s => s.c === 'T') || larga().s }; } const s = dest(t); return s ? { s, tk: t.k } : larga(); }
    const q = !j.solto && acha(s => AUTO.includes(s.c) && s.pronto && s.calor > .3); if (q) return { s: q }; const L = T.filter(t => j.solto || !pegos.has(t.k)), m = L.filter(t => t.monta && !outro(t.monta) && !outros.some(q => q.trab?.s === t.monta)).sort((a, b) => dist(a.monta) - dist(b.monta))[0]; if (m) return { s: m.monta, tk: m.k };
    const p = L.filter(t => t.s && !outro(t.s) && (t.s.pronto || t.s.c === 'C') && !t.d.includes(t.s.c) && dest(t)).sort((a, b) => (movel(b.i) - movel(a.i)) * 4 + dist(a.s) - dist(b.s))[0]; if (p) return { s: p.s, tk: p.k }; const o = L.filter(t => t.o && !t.o.voo && !(esteira(g, Math.round(t.o.x), Math.round(t.o.z)) && t.d === 'D') && dest(t)).sort((a, b) => dist(a.o) - dist(b.o))[0]; if (o) return { o: o.o, tk: o.k };
    const f = acha(s => 'SK'.includes(s.c) && s.itens.length && !s.pronto && !semLuz(g, s) && !g.jog.some(q => q.trab?.s === s)); if (f) return { s: f }; const r = acha(s => (AUTO + 'SMK').includes(s.c) && s.pronto); if (r) return { s: r }; const er = T.some(t => t.d === 'M') && acha(s => s.c === 'M' && s.itens.length && !s.pronto && !T.some(t => t.B === s || t.monta === s)); if (er && !acha(s => s.c === 'M' && !s.itens.length)) return { s: er };
    const c = L.find(t => t.cria); if (c) { const s = acha(s => s.c === c.cria) || g.est.find(s => s.c === c.cria); return { s, tk: c.k }; } const e = acha(s => AUTO.includes(s.c) && s.itens.length); return e ? { s: e, espera: true } : null;
  }
  raiz.Regras = { MOVEL, TINTA, AUTO, CAIXA, DUR, AJ, VIZ, criar, entrar, sair, passo, acao, aceita, chave, abre, final, livre, cel, esteira, aberta, rumoBelt, movel, vira, proc, semLuz, estrelas, sugestao, preve, empacota, aplica, acompanha, mirar };
})(typeof window !== 'undefined' ? window : globalThis);
