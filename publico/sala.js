// Serragem & Caos: tela do código, QR code e link da sala.
(function () {
  const $ = i => document.getElementById(i), limpa = v => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4), pede = () => { $('ent').hidden = false; if (matchMedia('(pointer:fine)').matches) $('entC').focus(); };
  function desenha(cod) {
    $('codT').textContent = cod; const q = qrcode(0, 'M'); q.addData(location.origin + '/?sala=' + cod); q.make(); const n = q.getModuleCount(), c = $('qr'), m = 2; c.width = c.height = n + m * 2; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#2b2230'; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) x.fillRect(j + m, i + m, 1, 1);
  }
  function entra(cod) { history.replaceState(null, '', '/?sala=' + cod); $('ent').hidden = true; desenha(cod); document.activeElement?.blur?.(); Rede.entrar(cod); }
  // digitar aqui não pode mexer no jogo que está atrás
  for (const e of ['keydown', 'keyup', 'pointerdown']) $('ent').addEventListener(e, v => v.stopPropagation());
  $('entC').addEventListener('input', () => { $('entC').value = limpa($('entC').value); $('entE').textContent = ''; });
  $('entF').addEventListener('submit', e => { e.preventDefault(); const c = limpa($('entC').value); if (c.length < 4) { $('entE').textContent = 'O código tem 4 letras ou números.'; return; } entra(c); });
  $('entN').addEventListener('click', () => entra(Rede.sorteia()));
  $('codS').addEventListener('click', () => { location.href = '/'; });
  $('codL').addEventListener('click', async () => { const u = location.origin + '/?sala=' + Rede.sala, b = $('codL'); b.blur(); try { if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ title: 'Serragem & Caos', url: u }); else { await navigator.clipboard.writeText(u); b.textContent = 'Link copiado!'; setTimeout(() => b.textContent = 'Enviar link', 1800); } } catch { } });
  const c = limpa(new URLSearchParams(location.search).get('sala')); if (c.length === 4) entra(c); else pede();
})();
