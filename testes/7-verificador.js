// Teste 7: a página verificar.html (com respostas falsas do YouTube)
const { servidor, navegador, pagina, placar } = require('./util');
const { ok, secao, fim } = placar('VERIFICADOR');
const PORTA = 8775, URL = `http://localhost:${PORTA}/verificar.html`;
const APAGADO = 'Lu3V0ySM4lY', BLOQUEADO = 'CXbe4M-A70I', CAIU = 'EHlZEcy24q8';
// player falso para o plano B: decide o resultado pelo código do vídeo
const YT_B = `window.YT = { Player: function (el, o) { const self = this; let id = o.videoId;
  const decide = () => setTimeout(() => { if (id === '${APAGADO}') o.events.onError({ data: 100 }); else if (id === '${BLOQUEADO}') o.events.onError({ data: 150 }); else o.events.onStateChange({ data: 1 }); }, 5);
  this.mute = () => {}; this.stopVideo = () => {}; this.playVideo = () => decide(); this.loadVideoById = (x) => { id = x; decide(); };
  setTimeout(() => o.events.onReady({ target: self }), 5); } };
  setTimeout(() => window.onYouTubeIframeAPIReady(), 5);`;

(async () => {
  const srv = await servidor(PORTA, { '/meus-videos.json': { tipo: 'application/json', corpo: JSON.stringify({ adicionados: { anos2000: { '13': [{ id: 'SeuVideo001', t: 'Meu vídeo' }] } } }) } });
  const b = await navegador();
  try {
    secao('Jeito rápido (oEmbed):');
    let p = await pagina(b);
    await p.context().route(/youtube\.com\/oembed/, (r) => {
      const id = decodeURIComponent(r.request().url()).match(/v=([A-Za-z0-9_-]{11})/)[1];
      if (id === APAGADO) return r.fulfill({ status: 404, body: 'Not Found' });
      if (id === BLOQUEADO) return r.fulfill({ status: 401, body: 'Unauthorized' });
      if (id === CAIU) return r.fulfill({ status: 500, body: 'erro' });
      return r.fulfill({ contentType: 'application/json', body: '{"title":"ok"}' });
    });
    await p.goto(URL); await p.click('#btComecar'); await p.waitForFunction(() => /Pronto/.test(document.querySelector('#estado').textContent), null, { timeout: 60000 });
    const texto = await p.textContent('#lista');
    const total = await p.evaluate(() => { const s = new Set(); window.MINHA_TV.tvs.forEach((t) => t.canais.forEach((c) => c.videos.forEach((v) => s.add(v.id)))); return s.size + 1; });
    ok((await p.textContent('#estado')).includes('3 vídeo(s) com problema'), 'acha exatamente os 3 vídeos com problema');
    ok(texto.includes('Apagado ou privado') && texto.includes('Bloqueado fora do YouTube') && texto.includes('Não deu para checar'), 'separa apagado, bloqueado e "não deu para checar"');
    ok((await p.textContent('#resumo')).includes('OK: ' + (total - 3)), `confere todos os ${total} vídeos (inclui o do meus-videos.json)`);
    ok(!p.erros.length, 'nenhum erro de JavaScript' + (p.erros.length ? ': ' + p.erros.join(' | ') : ''));

    secao('Plano B (navegador não deixa usar o oEmbed):');
    p = await pagina(b);
    await p.context().unrouteAll({ behavior: 'ignoreErrors' });
    await p.context().route(/youtube\.com\/oembed/, (r) => r.abort());
    await p.context().route('https://www.youtube.com/iframe_api', (r) => r.fulfill({ contentType: 'text/javascript', body: YT_B }));
    await p.goto(URL); await p.click('#btComecar'); await p.waitForFunction(() => /Pronto/.test(document.querySelector('#estado').textContent), null, { timeout: 120000 });
    const t2 = await p.textContent('#lista');
    ok((await p.textContent('#estado')).includes('2 vídeo(s) com problema') && t2.includes('Apagado ou privado') && t2.includes('Bloqueado fora do YouTube'), 'pelo player escondido também acha o apagado e o bloqueado');
    ok(!p.erros.length, 'nenhum erro de JavaScript' + (p.erros.length ? ': ' + p.erros.join(' | ') : ''));

    secao('Aberto direto do arquivo:');
    p = await pagina(b); await p.goto('file://' + require('./util').RAIZ + '/verificar.html'); await p.click('#btComecar'); await p.waitForTimeout(300);
    ok((await p.textContent('#estado')).includes('http'), 'avisa que precisa abrir por http');
  } catch (e) { ok(false, 'o teste parou: ' + e.message.split('\n')[0]); }
  await b.close(); srv.close(); fim();
})();
