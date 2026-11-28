// Teste 14: "cara de TV, sem cara de YouTube" — a imagem inteira na tela, sem cortar nada, e o título, os botões
// e o logo do YouTube na folga escondida em cima e embaixo; o vídeo não recebe toques, nada de pausa nem botão de play, corte antes do fim,
// troca de programa com corte seco, "sinal fraco" quando a internet engasga.
const { servidor, navegador, pagina, placar, devices } = require('./util');
const { ok, secao, fim } = placar('CARA DE TV');
const PORTA = 8788, URL = `http://localhost:${PORTA}/`;
const cfg = (c) => `window.__ytConfig = ${JSON.stringify(c)};`;
const perto = (a, b, tol) => Math.abs(a - b) <= tol;

// O que aparece da imagem: o player tem a largura do vídeo e uma folga em cima e embaixo (recortada).
// Calcula, para o vídeo que está passando, onde fica a imagem e se ela cabe inteira na tela.
const medidas = (p) => p.evaluate(() => {
  const tela = document.querySelector('.tela'), f = tela.querySelector('iframe');
  const t = tela.getBoundingClientRect(), r = f.getBoundingClientRect();
  const id = (__yt.loads.at(-1) || {}).videoId;
  const F = window.MINHA_TV_FORMATOS, tipo = ['4:3', '16:9', 'janela'].find((k) => [].concat(F[k]).join(' ').split(' ').includes(id)) || '';
  const folga = parseFloat(tela.style.getPropertyValue('--yt-folga')) || 0, tarja = parseFloat(tela.style.getPropertyValue('--tarja')) || 0;
  const quadro = tipo === '4:3' ? 4 / 3 : 16 / 9, imagem = tipo === '16:9' ? 16 / 9 : 4 / 3;
  // o YouTube encaixa o quadro dentro do player: largura toda, centralizado na altura
  const qh = r.width / quadro, qTop = r.top + (r.height - qh) / 2;
  const iw = qh * imagem, iLeft = r.left + (r.width - iw) / 2;       // a imagem de verdade (sem as faixas do quadro)
  return { id, tipo, folga, t: { l: t.left, t: t.top, w: t.width, h: t.height }, img: { l: iLeft, t: qTop, w: iw, h: qh },
    // parte do player que aparece: dentro da tela e fora das tarjas pretas
    visTop: Math.max(r.top, t.top + tarja), visBot: Math.min(r.bottom, t.bottom - tarja), qTop, qBot: qTop + qh,
    semEfeito: ['filter', 'clipPath', 'transform'].every((k) => { const v = getComputedStyle(f)[k]; return !v || v === 'none'; }),
    toques: getComputedStyle(f).pointerEvents, noMeio: (() => { const e = document.elementFromPoint(t.left + t.width / 2, t.top + t.height / 2); return e ? e.tagName : ''; })(),
    corte: getComputedStyle(tela).overflow, formatoTela: tela.dataset.formato };
});
const confere = (m, nome) => {
  const dentro = m.img.l >= m.t.l - 1.5 && m.img.t >= m.t.t - 1.5 && m.img.l + m.img.w <= m.t.l + m.t.w + 1.5 && m.img.t + m.img.h <= m.t.t + m.t.h + 1.5;
  const cheia = Math.abs(m.img.w - m.t.w) <= 2 || Math.abs(m.img.h - m.t.h) <= 2;        // encosta em dois lados: maior possível
  const semYT = m.folga >= 60 && Math.abs(m.visTop - m.qTop) <= 1.5 && Math.abs(m.visBot - m.qBot) <= 1.5 && m.semEfeito;   // só o quadro do vídeo aparece, sem filtro/recorte no vídeo
  return { ok: dentro && cheia && semYT, txt: `${nome} — vídeo ${m.tipo || '?'}: imagem ${Math.round(m.img.w)}×${Math.round(m.img.h)} na tela ${Math.round(m.t.w)}×${Math.round(m.t.h)}${dentro ? ', inteira' : ', CORTADA'}${cheia ? ', no maior tamanho' : ', PEQUENA'}${semYT ? `, faixa do YouTube (${Math.round(m.folga)} px) escondida` : ', YOUTUBE APARECE'}` };
};

(async () => {
  const srv = await servidor(PORTA); const b = await navegador();
  try {
    /* ---------- a imagem inteira, sem cortar nada, e o YouTube escondido ---------- */
    secao('Imagem inteira, no maior tamanho, sem nada do YouTube (como o modo "sem corte"):');
    for (const [nome, contexto, url, prep] of [
      ['computador', { viewport: { width: 1366, height: 768 } }, '', null],
      ['celular', { ...devices['iPhone 13'] }, '', null],
      ['modo TV (/tv)', { viewport: { width: 1280, height: 720 } }, 'index.html?modo=tv', null],
      ['tela cheia no iPhone em pé (modo cinema)', { ...devices['iPhone 13'] }, '', 'cinema']
    ]) {
      const p = await pagina(b, { contexto });
      await p.goto(URL + url); await p.waitForTimeout(1300);
      if (url) await p.keyboard.press('Enter'); else await p.click('.botoeira [data-acao=liga]');
      await p.waitForTimeout(600);
      if (prep === 'cinema') { await p.evaluate(() => document.querySelector('.tv').classList.add('cinema')); await p.waitForTimeout(250); }
      // passa por vários canais até ver os três formatos
      const vistos = {}; let ruins = [];
      for (let k = 0; k < 40 && Object.keys(vistos).length < 3; k++) {
        const m = await medidas(p);
        const c = confere(m, nome);
        if (!vistos[m.tipo]) { vistos[m.tipo] = c; ok(c.ok, c.txt); }
        else if (!c.ok) ruins.push(c.txt);
        if (k === 0) ok(m.toques === 'none' && m.noMeio !== 'IFRAME' && m.corte === 'hidden', `${nome}: o vídeo não recebe toques (sem pausa, menu ou título do YouTube)`);
        await p.keyboard.press(k % 7 === 6 ? 'a' : 'ArrowUp'); await p.waitForTimeout(250);
      }
      ok(!ruins.length, `${nome}: todos os vídeos que passaram couberam inteiros` + (ruins.length ? ' → ' + ruins[0] : ''));
      ok(['4:3', '16:9', 'janela'].every((k) => vistos[k]), `${nome}: passou pelos três formatos (4:3, 16:9 e janela)`);
      ok(p.erros.length === 0, `${nome}: nenhum erro no console`);
      await p.context().close();
    }

    secao('Vídeo novo (Meus vídeos) é medido sozinho:');
    {
      const capa = '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180" fill="#000"/><rect x="40" width="240" height="180" fill="#c84"/></svg>';
      const p = await pagina(b, { capas: true });
      await p.route(/i\.ytimg\.com/, (r) => r.fulfill({ contentType: 'image/svg+xml', headers: { 'Access-Control-Allow-Origin': '*' }, body: capa }));
      await p.goto(URL + '#anos90'); await p.waitForTimeout(800);
      await p.click('[data-acao=painel]'); await p.selectOption('#pCanal', '05');
      await p.fill('#pLinks', 'https://youtu.be/zzzzzzzzzz1'); await p.click('#pAdd'); await p.waitForTimeout(300); await p.keyboard.press('Escape');
      await p.evaluate(() => localStorage.setItem('minhatv:estado:anos90', JSON.stringify({ canal: 2, modo: 'classico' })));
      await p.reload(); await p.waitForTimeout(1300);
      await p.click('.botoeira [data-acao=liga]');
      let achou = false;
      for (let i = 0; i < 80 && !achou; i++) { await p.keyboard.press('0'); await p.keyboard.press('5'); await p.waitForTimeout(150); achou = (await p.evaluate(() => (__yt.loads.at(-1) || {}).videoId)) === 'zzzzzzzzzz1'; }
      await p.waitForTimeout(600);
      const f = await p.evaluate(() => ({ mem: JSON.parse(localStorage.getItem('minhatv:formatos') || '{}').zzzzzzzzzz1, tela: document.querySelector('.tela').dataset.formato }));
      ok(achou && f.mem === 'janela' && f.tela === 'janela', `vídeo largo com faixas pretas dos lados é reconhecido como "janela" e encaixado (${f.mem || '?'})`);
      ok(p.erros.length === 0, 'nenhum erro no console');
      await p.context().close();
    }

    /* ---------- corte antes do fim ---------- */
    secao('Corte antes do fim (a tela de "mais vídeos" do YouTube nunca aparece):');
    // cada vídeo começa perto do fim (comecaEm) para o teste não demorar
    for (const [dur, comeca, vel, cortaEm, tol] of [[20, 16, 1, 19.4, 0.45], [60, 52, 2, 57, 0.9], [200, 182, 3, 190, 1.4], [1800, 1768, 3, 1780, 1.4]]) {
      const p = await pagina(b, { antes: cfg({ duracao: dur, velocidade: vel, comecaEm: comeca }) });
      await p.goto(URL); await p.waitForTimeout(1300);
      await p.click('.botoeira [data-acao=liga]');
      await p.waitForFunction(() => __yt.cortes.length >= 1, null, { timeout: 8000 }).catch(() => {});
      const r = await p.evaluate(() => ({ cortes: __yt.cortes.slice(), fins: __yt.fins, loads: __yt.loads.length }));
      const c = r.cortes[0];
      ok(c && perto(c.t, cortaEm, tol) && r.fins === 0, `vídeo de ${dur < 120 ? dur + ' s' : Math.round(dur / 60) + ' min'}: cortado em ${c ? c.t.toFixed(1) : '?'} s (perto de ${cortaEm} s), sem chegar ao fim`);
      await p.context().close();
    }
    let p = await pagina(b, { antes: cfg({ duracao: 30, velocidade: 15 }) });
    await p.goto(URL); await p.waitForTimeout(1300);
    await p.click('.botoeira [data-acao=liga]');
    await p.waitForFunction(() => __yt.cortes.length >= 3, null, { timeout: 12000 }).catch(() => {});
    let r = await p.evaluate(() => ({ ids: __yt.loads.map((l) => l.videoId), cortes: __yt.cortes.length }));
    ok(r.cortes >= 3, `vários programas seguidos, cada um cortado antes do fim (${r.cortes} cortes)`);
    const repetiu = r.ids.some((id, i) => i > 0 && id === r.ids[i - 1]);
    ok(!repetiu, 'Ao Vivo: depois do corte entra o próximo da grade (não repete o mesmo vídeo)');
    ok(p.erros.length === 0, 'nenhum erro no console');
    await p.context().close();
    // logo depois de um corte: preto, sem chiado e sem número do canal (anota cada mudança da tela)
    p = await pagina(b, { antes: cfg({ duracao: 30, velocidade: 3, comecaEm: 20, atrasoToca: 600 }) });
    await p.goto(URL); await p.waitForTimeout(1300);
    await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(4200);   // o número do canal da hora de ligar já sumiu
    await p.evaluate(() => { window.__mud = []; new MutationObserver(() => { const t = document.querySelector('.tela');
      __mud.push({ corte: t.classList.contains('corte'), chiando: t.classList.contains('chiando'), osd: document.querySelector('.osd-canal').classList.contains('mostra') }); })
      .observe(document.querySelector('.tela'), { attributes: true, attributeFilter: ['class'] }); });
    const nC = await p.evaluate(() => __yt.cortes.length);
    await p.waitForFunction((n) => __yt.cortes.length > n, nC, { timeout: 8000 });
    await p.waitForTimeout(900);
    const mud = await p.evaluate(() => __mud);
    const pretos = mud.filter((m) => m.corte);
    ok(pretos.length > 0 && pretos.every((m) => !m.chiando && !m.osd), 'troca automática de programa: corte seco para o preto, sem chiado e sem número do canal');
    ok(await p.evaluate(() => !document.querySelector('.tela').classList.contains('corte')), 'o preto some assim que o próximo programa começa');
    ok(p.erros.length === 0, 'nenhum erro no console');
    await p.context().close();

    secao('O corte vale em todos os modos:');
    for (const modo of ['kids', 'musica', 'classico']) {
      p = await pagina(b, { antes: cfg({ duracao: 30, velocidade: 15 }) + `localStorage.setItem('minhatv:estado:anos90', JSON.stringify({ modo: '${modo}' }));` });
      await p.goto(URL); await p.waitForTimeout(1300);
      await p.click('.botoeira [data-acao=liga]');
      await p.waitForFunction(() => __yt.cortes.length >= 2, null, { timeout: 12000 }).catch(() => {});
      r = await p.evaluate(() => ({ ids: __yt.loads.map((l) => l.videoId), fins: __yt.fins, cfg: window.MINHA_TV.tvs[0].canais }));
      const marca = modo === 'kids' ? 'kids' : modo === 'musica' ? 'musica' : null;
      const doModo = marca ? new Set(r.cfg.flatMap((c) => c.videos.filter((v) => v[marca]).map((v) => v.id))) : null;
      ok(r.ids.length >= 3 && r.fins === 0 && (!doModo || r.ids.every((id) => doModo.has(id))), `${modo}: cada vídeo é cortado antes do fim e o próximo do modo entra sozinho (${r.ids.length} vídeos)`);
      await p.context().close();
    }

    /* ---------- trocar de canal continua com chiado ---------- */
    secao('Trocar de canal (zapear) continua com chiado:');
    p = await pagina(b);
    await p.goto(URL); await p.waitForTimeout(1300);
    await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(500);
    const z = await p.evaluate(() => { document.querySelector('.botoeira [data-acao="canal+"]').click(); const t = document.querySelector('.tela'); return { chiando: t.classList.contains('chiando'), corte: t.classList.contains('corte'), osd: document.querySelector('.osd-canal').classList.contains('mostra') }; });
    ok(z.chiando && !z.corte && z.osd, 'CH+: chiado e número do canal, como uma TV antiga');

    /* ---------- internet engasgou ---------- */
    secao('Internet engasgou no meio do programa:');
    await p.waitForTimeout(500);
    await p.evaluate(() => __player._engasgar(1500)); await p.waitForTimeout(800);
    ok(await p.evaluate(() => document.querySelector('.tela').classList.contains('sinal-fraco')), 'aparece "sinal fraco" (chiado) no lugar da bolinha do YouTube');
    await p.waitForTimeout(1000);
    ok(await p.evaluate(() => !document.querySelector('.tela').classList.contains('sinal-fraco')), 'some quando o vídeo volta');
    await p.evaluate(() => __player._engasgar(200)); await p.waitForTimeout(500);
    ok(await p.evaluate(() => !document.querySelector('.tela').classList.contains('sinal-fraco')), 'engasgo curtinho nem aparece');

    /* ---------- TV não pausa ---------- */
    secao('TV ao vivo não pausa:');
    await p.evaluate(() => __player.pauseVideo()); await p.waitForTimeout(40);
    ok(await p.evaluate(() => document.querySelector('.tela').classList.contains('pausado')), 'se algo pausar o vídeo, a tela fica coberta na hora (a tela de pausa do YouTube não aparece)');
    await p.waitForTimeout(300);
    ok(await p.evaluate(() => __player.getPlayerState() === 1 && !document.querySelector('.tela').classList.contains('pausado')), 'e o vídeo volta a tocar sozinho');
    ok(p.erros.length === 0, 'nenhum erro no console');
    await p.context().close();

    secao('Celular voltou do segundo plano (o vídeo ficou parado):');
    p = await pagina(b, { antes: cfg({ semRetomar: true }) + `let __oculto = false; Object.defineProperty(document, 'visibilityState', { get: () => (__oculto ? 'hidden' : 'visible') });` });
    await p.goto(URL); await p.waitForTimeout(1300);
    await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(600);
    const antes = await p.evaluate(() => __yt.loads.length);
    await p.evaluate(() => { __oculto = true; document.dispatchEvent(new Event('visibilitychange')); __player.pauseVideo(); });
    await p.waitForTimeout(5200);
    await p.evaluate(() => { __oculto = false; document.dispatchEvent(new Event('visibilitychange')); });
    await p.waitForTimeout(400);
    ok(await p.evaluate(() => __yt.loads.length) > antes, 'Ao Vivo: ao voltar, sintoniza de novo no ponto em que o programa estaria agora');
    await p.waitForTimeout(400);
    ok(await p.evaluate(() => __player.getPlayerState() === 1), 'e continua passando');
    ok(p.erros.length === 0, 'nenhum erro no console');
    await p.context().close();

    secao('Se nem assim voltar (o navegador não deixa): sem botão de play:');
    p = await pagina(b, { antes: cfg({ semRetomar: true }) });
    await p.goto(URL + '#anos90'); await p.waitForTimeout(1300);
    await p.click('.dock [data-acao=modos]'); await p.click('#listaModos [data-modo=classico]'); await p.waitForTimeout(600);
    await p.evaluate(() => __player.pauseVideo()); await p.waitForTimeout(2900);
    const msg = await p.evaluate(() => { const b = document.querySelector('.toque'); const r = b.getBoundingClientRect(), t = document.querySelector('.tela').getBoundingClientRect(); return { vis: getComputedStyle(b).display !== 'none', txt: b.textContent, cobre: r.width >= t.width - 1 && r.height >= t.height - 1 }; });
    ok(msg.vis && /SEM SINAL/.test(msg.txt) && !/▶|assistir/i.test(msg.txt), 'mostra "SEM SINAL — toque na tela para sintonizar" (sem ▶, sem botão de play)');
    ok(msg.cobre, 'a tela inteira vale como toque');
    await p.mouse.click(...(await p.evaluate(() => { const t = document.querySelector('.tela').getBoundingClientRect(); return [t.left + t.width * 0.2, t.top + t.height * 0.8]; })));
    await p.waitForTimeout(200);
    ok(await p.evaluate(() => !document.querySelector('.tela').classList.contains('precisa-toque') && __yt.plays > 0), 'tocar em qualquer ponto da tela tenta sintonizar de novo');
    ok(p.erros.length === 0, 'nenhum erro no console');
    await p.context().close();
  } catch (err) { ok(false, 'erro inesperado: ' + err.message.split('\n')[0]); }
  finally { await b.close(); srv.close(); fim(); }
})();
