// Teste 12: confere no YouTube DE VERDADE se cada vídeo do catálogo existe e pode passar fora do YouTube.
// Precisa de internet. Sem acesso ao YouTube, o teste é pulado (e avisa).  Uso: node testes/12-youtube-de-verdade.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const { placar, RAIZ } = require('./util');
const { ok, secao, fim } = placar('YOUTUBE DE VERDADE');

const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(RAIZ, 'catalogo.js'), 'utf8'), ctx);
const lista = [];
for (const tv of ctx.window.MINHA_TV.tvs) for (const c of tv.canais) for (const v of c.videos) lista.push({ tv: tv.rotulo, canal: c.num + ' ' + c.nome, id: v.id, t: v.t });
vm.runInNewContext(fs.readFileSync(path.join(RAIZ, 'formatos.js'), 'utf8'), ctx);
const FORMATO = {};
Object.entries(ctx.window.MINHA_TV_FORMATOS).forEach(([tipo, l]) => [].concat(l).join(' ').split(/\s+/).forEach((id) => { FORMATO[id] = tipo; }));

async function consultar(id) {
  const url = 'https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id);
  for (let k = 0; k < 3; k++) {
    try { const r = await fetch(url, { signal: AbortSignal.timeout(15000) }); const j = r.ok ? await r.json() : {}; return { status: r.status, prop: j.width / j.height }; }
    catch (e) { if (k === 2) return { status: 'rede' }; await new Promise((ok) => setTimeout(ok, 1500 * (k + 1))); }
  }
}

(async () => {
  secao(`Consultando ${lista.length} vídeos no YouTube…`);
  const teste = await consultar(lista[0].id);
  if (teste.status === 'rede') { console.log('  – PULADO: sem acesso ao YouTube daqui (sem internet ou rede bloqueada)'); fim(); return; }
  let i = 0; const res = [];
  await Promise.all(Array.from({ length: 4 }, async () => { while (i < lista.length) { const v = lista[i++]; res.push(Object.assign(v, await consultar(v.id))); } }));
  const nome = { 401: 'o dono bloqueou fora do YouTube', 403: 'bloqueado ou particular', 404: 'apagado ou particular', 400: 'endereço inválido', rede: 'sem resposta' };
  const ruins = res.filter((v) => v.status !== 200);
  ruins.forEach((v) => ok(false, `${v.tv} · canal ${v.canal}: “${v.t}” (${v.id}) → ${nome[v.status] || 'erro ' + v.status}`));
  ok(!ruins.length, `${res.length - ruins.length} de ${res.length} vídeos existem e podem passar no site`);
  if (ruins.length) console.log('  Troque os vídeos acima no catalogo.js (ou esconda pelo botão "Meus vídeos"). O site já pula sozinho os que derem erro.');
  secao('Formato de cada vídeo (formatos.js):');
  const semFormato = res.filter((v) => !FORMATO[v.id]);
  ok(!semFormato.length, `todos os ${res.length} vídeos estão no formatos.js` + (semFormato.length ? ` (faltam ${semFormato.length}; eles são medidos sozinhos na hora, mas é melhor incluir: ${semFormato.slice(0, 5).map((v) => v.id).join(' ')})` : ''));
  const errado = res.filter((v) => v.status === 200 && FORMATO[v.id] && ((FORMATO[v.id] === '4:3') !== (Math.abs(v.prop - 4 / 3) < 0.06)));
  ok(!errado.length, 'o formato anotado bate com o do YouTube (4:3 ou largo) em todos' + (errado.length ? ' → diferentes: ' + errado.slice(0, 5).map((v) => `${v.id} (${FORMATO[v.id]}, YouTube ${v.prop.toFixed(2)})`).join(', ') : ''));
  await playerReal(res);
  fim();
})();

// No player de verdade do YouTube (precisa do navegador de teste): cada vídeo carrega sem o erro "o dono não
// deixa passar fora do YouTube" (101/150, que a consulta acima não mostra) e a duração bate com o "d" do catálogo.
async function playerReal(res) {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('  – player real: PULADO (sem o navegador de teste)'); return; }
  secao('No player de verdade do YouTube:');
  const http = require('http');
  const PAG = `<!DOCTYPE html><html><body><div id="a"></div><div id="b"></div><div id="c"></div><script>
  window.medir = (lista) => new Promise((ok) => { const r = {}; let i = 0, prontos = 0;
    const ps = ['a', 'b', 'c'].map((el) => new YT.Player(el, { host: 'https://www.youtube.com', width: 320, height: 180, playerVars: { autoplay: 0, controls: 0 },
      events: { onReady: () => { if (++prontos === 3) ps.forEach(prox); }, onStateChange: (e) => { if (e.data === 5) ler(e.target); }, onError: (e) => { r[e.target._id] = -e.data; prox(e.target); } } }));
    function ler(pl) { const d = pl.getDuration(); if (d > 0) { r[pl._id] = d; prox(pl); } else setTimeout(() => ler(pl), 300); }
    function prox(pl) { clearTimeout(pl._t); if (i >= lista.length) { if (Object.keys(r).length >= lista.length) ok(r); return; }
      const id = lista[i++]; pl._id = id; pl._t = setTimeout(() => { r[id] = 0; prox(pl); }, 12000); pl.cueVideoById(id); } });
  </script><script src="https://www.youtube.com/iframe_api"></script></body></html>`;
  const srv = http.createServer((q, s) => { s.writeHead(200, { 'Content-Type': 'text/html' }); s.end(PAG); }).listen(8798);
  let b;
  try {
    b = await chromium.launch(); const p = await b.newPage();
    await p.goto('http://localhost:8798/'); await p.waitForFunction(() => window.YT && YT.Player, null, { timeout: 30000 });
    const ids = [...new Set(res.map((v) => v.id))];
    const r = await p.evaluate((l) => window.medir(l), ids);
    const durCat = {}; for (const tv of ctx.window.MINHA_TV.tvs) for (const c of tv.canais) for (const v of c.videos) durCat[v.id] = v.d;
    const bloqueados = res.filter((v) => r[v.id] < 0), semResposta = res.filter((v) => r[v.id] === 0);
    bloqueados.forEach((v) => ok(false, `${v.tv} · canal ${v.canal}: “${v.t}” (${v.id}) → o dono não deixa passar fora do YouTube (erro ${-r[v.id]})`));
    ok(!bloqueados.length, `${ids.length - bloqueados.length - semResposta.length} de ${ids.length} vídeos carregam no player de verdade`);
    if (semResposta.length) console.log(`  (${semResposta.length} sem resposta a tempo: ${semResposta.slice(0, 5).map((v) => v.id).join(' ')})`);
    const difDur = ids.filter((id) => r[id] > 0 && durCat[id] && Math.abs(durCat[id] - r[id]) > 3);
    ok(!difDur.length, 'a duração do catálogo (d) bate com a do YouTube em todos' + (difDur.length ? ' → diferentes: ' + difDur.slice(0, 5).map((id) => `${id} (${durCat[id]} × ${Math.round(r[id])})`).join(', ') : ''));
  } catch (e) { console.log('  – player real: PULADO (' + e.message.split('\n')[0] + ')'); }
  finally { if (b) await b.close(); srv.close(); }
}
