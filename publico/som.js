// Serragem & Caos — sons feitos na hora pelo navegador, sem nenhum arquivo de áudio.
(function () {
  let ac, sai, mus, ruido, mudo = false, maq = {}, passoM = 0, prox = 0, rapido = false, tocando = false;
  function ligar() {
    if (ac) { ac.resume?.(); return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      sai = ac.createGain(); sai.gain.value = mudo ? 0 : .8; sai.connect(ac.destination); mus = ac.createGain(); mus.gain.value = .3; mus.connect(sai);
      const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; ruido = b;
      maq.S = motor('sawtooth', 190, 2600, .05, .11); maq.T = motor('triangle', 95, 1300, .12, .06);
    } catch (e) { ac = null; }
  }
  function motor(tipo, f, corte, vo, vr) {
    const g = ac.createGain(); g.gain.value = 0; g.connect(sai);
    const o = ac.createOscillator(); o.type = tipo; o.frequency.value = f; const a = ac.createGain(); a.gain.value = vo; const lp = ac.createBiquadFilter(); lp.frequency.value = corte; o.connect(a); a.connect(lp); lp.connect(g); o.start();
    const n = ac.createBufferSource(); n.buffer = ruido; n.loop = true; const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = corte; const c = ac.createGain(); c.gain.value = vr; n.connect(bp); bp.connect(c); c.connect(g); n.start();
    return g;
  }
  function nota(f, d = .15, tipo = 'sine', v = .2, em = 0, alvo = sai, ate) {
    if (!ac) return; const t = ac.currentTime + em, o = ac.createOscillator(), g = ac.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (ate) o.frequency.exponentialRampToValueAtTime(ate, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .005); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); g.connect(alvo); o.start(t); o.stop(t + d + .02);
  }
  function sopro(d, f, v, em = 0) { if (!ac) return; const t = ac.currentTime + em, n = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = ruido; b.type = 'bandpass'; b.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); n.connect(b); b.connect(g); g.connect(sai); n.start(t, Math.random() * .5, d); }
  const S = {
    pega() { nota(420, .09, 'triangle', .22, 0, sai, 620); }, poe() { nota(210, .1, 'triangle', .3, 0, sai, 130); sopro(.05, 900, .2); },
    martelo() { nota(330, .07, 'square', .06, 0, sai, 180); sopro(.05, 1900, .4); }, corre() { sopro(.16, 700, .16); }, lixo() { sopro(.2, 400, .4); nota(150, .2, 'triangle', .2, 0, sai, 70); },
    nao() { nota(170, .1, 'square', .05); nota(140, .14, 'square', .05, .09); }, pronto() { nota(784, .16, 'sine', .2); nota(1175, .24, 'sine', .18, .08); },
    pintou() { [988, 1319, 1568].forEach((f, i) => nota(f, .3, 'sine', .16, i * .08)); }, alerta() { nota(1250, .07, 'square', .05); nota(1250, .07, 'square', .05, .12); },
    estragou() { nota(260, .5, 'sawtooth', .1, 0, sai, 70); }, entrega() { [523, 659, 784, 1047].forEach((f, i) => nota(f, .28, 'triangle', .22, i * .07)); sopro(.12, 5200, .14, .28); },
    pedido() { nota(660, .12, 'sine', .14); nota(880, .18, 'sine', .14, .1); }, perdeu() { nota(330, .22, 'triangle', .2, 0, sai, 220); nota(220, .34, 'triangle', .2, .18, sai, 140); },
    tique() { nota(880, .06, 'square', .06); }, conta() { nota(523, .14, 'triangle', .24); }, vai() { nota(1047, .35, 'triangle', .26); }, fim() { [784, 659, 784, 1047, 1319].forEach((f, i) => nota(f, .4, 'triangle', .22, i * .13)); },
    serra() { sopro(.24, 2300, .28); sopro(.2, 1500, .22, .3); }, toc() { nota(190, .16, 'triangle', .4, 0, sai, 90); sopro(.07, 1200, .4); }, pulo() { nota(392, .12, 'sine', .2, 0, sai, 620); }, plim() { [1319, 1760, 2637].forEach((f, i) => nota(f, .7, 'sine', .15, i * .07)); }, ergue() { [262, 330, 392, 523, 659, 784].forEach((f, i) => nota(f, 1.1, 'triangle', .17, i * .05)); }, cai() { nota(130, .13, 'triangle', .3, 0, sai, 60); sopro(.05, 700, .25); }, logo() { [196, 262, 330, 392, 523].forEach(f => nota(f, 1.3, 'triangle', .16)); sopro(.18, 3000, .25); [1047, 1319, 1568].forEach((f, i) => nota(f, .5, 'sine', .12, .25 + i * .08)); }, chegou() { [523, 784].forEach((f, i) => nota(f, .22, 'triangle', .22, i * .09)); },
    estrela() { nota(1319, .4, 'sine', .22); nota(1976, .4, 'sine', .12, .06); }
  };
  // música: marimba (som de madeira) em pentatônica
  const BASE = [[131, 196], [110, 165], [147, 220], [98, 147]], MEL = [523, 587, 659, 784, 880, 1047], DES = [[0, 2, , 3, , 2, 4, ,], [3, , 2, 1, , 0, , 1], [2, 4, , 5, , 4, 2, ,], [1, , 2, , 3, 2, , 0]];
  function madeira(f, v, em) { nota(f, .34, 'sine', v, em, mus); nota(f * 4, .07, 'sine', v * .35, em, mus); }
  function musica() {
    if (!ac || !tocando) return; const colc = rapido ? .165 : .215;
    if (prox < ac.currentTime) prox = ac.currentTime + .05;
    while (prox < ac.currentTime + .25) {
      const e = passoM % 8, c = Math.floor(passoM / 8) % 4, em = prox - ac.currentTime, v = Math.floor(passoM / 32) % 3;
      if (e % 4 === 0) madeira(BASE[c][e ? 1 : 0], .5, em); if (e === 6 && v) madeira(BASE[c][1] * 2, .18, em);
      const n = DES[(c + v) % 4][e]; if (n !== undefined && (v < 2 || passoM % 3)) madeira(MEL[n], .26, em); passoM++; prox += colc;
    }
  }
  window.Som = {
    ligar, musica, toca(k) { if (ac && S[k]) S[k](); }, maquina(c) { if (!ac) return; for (const k of ['S', 'T']) maq[k].gain.setTargetAtTime(k === c ? 1 : 0, ac.currentTime, .04); },
    mudo(v) { if (v !== undefined) { mudo = v; if (ac) sai.gain.setTargetAtTime(v ? 0 : .8, ac.currentTime, .02); } return mudo; }, tema(v, r = false) { tocando = v; rapido = r; }
  };
})();
