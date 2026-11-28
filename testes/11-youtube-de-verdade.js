// Teste 11: confere no YouTube DE VERDADE se cada vídeo do catálogo existe e pode passar fora do YouTube.
// Precisa de internet. Sem acesso ao YouTube, o teste é pulado (e avisa).  Uso: node testes/11-youtube-de-verdade.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const { placar, RAIZ } = require('./util');
const { ok, secao, fim } = placar('YOUTUBE DE VERDADE');

const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(RAIZ, 'catalogo.js'), 'utf8'), ctx);
const lista = [];
for (const tv of ctx.window.MINHA_TV.tvs) for (const c of tv.canais) for (const v of c.videos) lista.push({ tv: tv.rotulo, canal: c.num + ' ' + c.nome, id: v.id, t: v.t });

async function consultar(id) {
  const url = 'https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id);
  for (let k = 0; k < 3; k++) {
    try { const r = await fetch(url, { signal: AbortSignal.timeout(15000) }); return r.status; }
    catch (e) { if (k === 2) return 'rede'; await new Promise((ok) => setTimeout(ok, 1500 * (k + 1))); }
  }
}

(async () => {
  secao(`Consultando ${lista.length} vídeos no YouTube…`);
  const teste = await consultar(lista[0].id);
  if (teste === 'rede') { console.log('  – PULADO: sem acesso ao YouTube daqui (sem internet ou rede bloqueada)'); fim(); return; }
  let i = 0; const res = [];
  await Promise.all(Array.from({ length: 4 }, async () => { while (i < lista.length) { const v = lista[i++]; res.push(Object.assign(v, { status: await consultar(v.id) })); } }));
  const nome = { 401: 'o dono bloqueou fora do YouTube', 403: 'bloqueado ou particular', 404: 'apagado ou particular', 400: 'endereço inválido', rede: 'sem resposta' };
  const ruins = res.filter((v) => v.status !== 200);
  ruins.forEach((v) => ok(false, `${v.tv} · canal ${v.canal}: “${v.t}” (${v.id}) → ${nome[v.status] || 'erro ' + v.status}`));
  ok(!ruins.length, `${res.length - ruins.length} de ${res.length} vídeos existem e podem passar no site`);
  if (ruins.length) console.log('  Troque os vídeos acima no catalogo.js (ou esconda pelo botão "Meus vídeos"). O site já pula sozinho os que derem erro.');
  fim();
})();
