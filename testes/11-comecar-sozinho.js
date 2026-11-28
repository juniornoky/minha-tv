// Teste 11: o vídeo começa sozinho ao ligar e ao trocar de canal, sem apertar play.
// Simula os dois tipos de navegador: o que deixa começar com som (computador, Android) e o que
// só deixa começar SEM som até o primeiro toque (iPhone/Safari): opção bloqueiaSom do YouTube falso.
const { servidor, navegador, pagina, placar } = require('./util');
const { ok, secao, fim } = placar('COMEÇAR SOZINHO');
const PORTA = 8784, URL = `http://localhost:${PORTA}/`;
const cfg = (c) => `window.__ytConfig = ${JSON.stringify(c)};`;
const estado = (p) => p.evaluate(() => ({ s: window.__player ? __player.getPlayerState() : null, mudo: !!__yt.muted, aviso: !document.querySelector('.som-off').hidden,
  toque: document.querySelector('.tela').classList.contains('precisa-toque'), chiando: document.querySelector('.tela').classList.contains('chiando'), loads: __yt.loads.length }));

(async () => {
  const srv = await servidor(PORTA); const b = await navegador();
  try {
    /* ---------- navegador que deixa começar com som ---------- */
    secao('Computador / Android (deixa começar com som):');
    let p = await pagina(b);
    await p.goto(URL); await p.waitForTimeout(1300);
    ok(await p.evaluate(() => window.__yt && __yt.created === 1), 'o player do YouTube já fica pronto antes de ligar a TV');
    const pedidos = await p.evaluate(() => { const n = __yt.loads.length; document.querySelector('.botoeira [data-acao=liga]').click(); return __yt.loads.length - n; });
    ok(pedidos === 1, 'ao ligar, o vídeo é pedido no mesmo instante do toque (não depois)');
    await p.waitForTimeout(500);
    let e = await estado(p);
    ok(e.s === 1 && !e.mudo && !e.aviso && !e.chiando, 'o vídeo começa sozinho, com som');
    const pedidos2 = await p.evaluate(() => { const n = __yt.loads.length; document.querySelector('.botoeira [data-acao="canal+"]').click(); return __yt.loads.length - n; });
    ok(pedidos2 === 1, 'ao trocar de canal, o vídeo novo também é pedido no mesmo instante');
    const plays0 = await p.evaluate(() => __yt.plays);
    await p.click('.botoeira [data-acao="canal+"]'); await p.waitForTimeout(3200);
    e = await estado(p);
    ok(e.s === 1 && !e.mudo && !e.aviso && !e.toque, 'troca de canal começa sozinha, com som, sem pedir toque');
    ok(await p.evaluate(() => __yt.plays) > plays0, 'dentro do toque o site também manda "play" (ajuda o Safari)');
    await p.click('#seletor [data-tv=anos2000]'); await p.waitForTimeout(1500);
    const yt = await p.evaluate(() => ({ c: __yt.created, d: __yt.destroyed, f: document.querySelectorAll('iframe').length }));
    ok(yt.c - yt.d === 1 && yt.f === 1, `trocar de TV deixa só 1 player pronto (criados ${yt.c}, destruídos ${yt.d})`);
    ok(p.erros.length === 0, 'nenhum erro no console' + (p.erros.length ? ': ' + p.erros.join(' | ') : ''));
    await p.context().close();

    /* ---------- iPhone: só começa sem som (a não ser que o pedido saia durante o toque) ---------- */
    secao('iPhone / Safari com o player já pronto (o toque chega ao YouTube):');
    p = await pagina(b, { antes: cfg({ bloqueiaSom: true }) });
    await p.goto(URL); await p.waitForTimeout(1300);
    await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(600);
    e = await estado(p);
    ok(e.s === 1 && !e.mudo && !e.aviso, 'ligar: o vídeo começa sozinho, já com som');
    await p.click('.botoeira [data-acao="canal+"]'); await p.waitForTimeout(400);
    e = await estado(p);
    ok(e.s === 1 && !e.mudo && !e.aviso, 'trocar de canal: começa sozinho, com som');
    ok(p.erros.length === 0, 'nenhum erro no console' + (p.erros.length ? ': ' + p.erros.join(' | ') : ''));
    await p.context().close();

    secao('iPhone / Safari quando a TV é ligada antes do player ficar pronto:');
    const lento = cfg({ bloqueiaSom: true, atrasoPronto: 2000 });
    p = await pagina(b, { antes: lento });
    await p.goto(URL); await p.waitForTimeout(100);
    await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(5300);
    e = await estado(p);
    ok(e.s === 1 && e.mudo && !e.toque && !e.chiando, 'o vídeo começa sozinho, sem som (sem precisar apertar play)');
    ok(e.aviso && (await p.textContent('.som-off')).includes('Toque para ligar o som'), 'aparece o aviso "Toque para ligar o som"');
    await p.click('.botoeira [data-acao="canal+"]'); await p.waitForTimeout(500);
    e = await estado(p);
    ok(e.s === 1 && !e.mudo && !e.aviso, 'um toque (no CH+) liga o som, e o canal novo já toca com som');
    ok(await p.evaluate(() => __yt.vol) === 60, 'o volume continua o mesmo (60)');
    await p.click('.botoeira [data-acao="canal+"]'); await p.waitForTimeout(400);
    e = await estado(p);
    ok(e.s === 1 && !e.mudo && !e.aviso, 'dali em diante cada troca de canal começa sozinha, com som');
    await p.evaluate(() => __player._fim()); await p.waitForTimeout(400);
    e = await estado(p);
    ok(e.s === 1 && !e.mudo, 'quando o vídeo acaba, o próximo também começa sozinho, com som');
    ok(p.erros.length === 0, 'nenhum erro no console' + (p.erros.length ? ': ' + p.erros.join(' | ') : ''));
    await p.context().close();

    secao('iPhone: tocar no próprio aviso:');
    p = await pagina(b, { antes: lento });
    await p.goto(URL); await p.waitForTimeout(100);
    await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(5300);
    await p.click('.som-off'); await p.waitForTimeout(300);
    e = await estado(p);
    ok(e.s === 1 && !e.mudo && !e.aviso, 'tocar em "Toque para ligar o som" liga o som e o aviso some');
    await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(300);
    await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(500);
    e = await estado(p);
    ok(e.s === 1 && !e.mudo && !e.aviso, 'desligar e ligar de novo: começa sozinho e com som');
    await p.context().close();

    secao('iPhone com o mudo ligado por você:');
    p = await pagina(b, { antes: cfg({ bloqueiaSom: true }) + `localStorage.setItem('minhatv:estado:anos90', JSON.stringify({ mudo: true }));` });
    await p.goto(URL); await p.waitForTimeout(1300);
    await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(800);
    e = await estado(p);
    ok(e.s === 1 && e.mudo && !e.aviso, 'começa sozinho, mudo como você deixou, sem aviso de som');
    await p.click('.botoeira [data-acao=mudo]'); await p.waitForTimeout(300);
    e = await estado(p);
    ok(!e.mudo && e.s === 1, 'tirar o mudo devolve o som');
    await p.context().close();

    secao('Navegador que não deixa nem sem som (último recurso):');
    p = await pagina(b, { antes: cfg({ nuncaToca: true }) });
    await p.goto(URL); await p.waitForTimeout(1300);
    await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(5600);
    e = await estado(p);
    ok(e.toque && !e.aviso, 'tenta sem som e, se nem assim tocar, mostra "Toque para assistir"');
    await p.context().close();

    secao('Modo TV (Smart TV) que só começa sem som:');
    p = await pagina(b, { antes: lento, contexto: { viewport: { width: 1280, height: 720 } } });
    await p.goto(URL + 'index.html?modo=tv'); await p.waitForTimeout(100);
    await p.keyboard.press('Enter'); await p.waitForTimeout(5300);
    e = await estado(p);
    ok(e.s === 1 && e.mudo && e.aviso && (await p.textContent('.som-off')).includes('Aperte OK'), 'começa sozinho sem som e pede "Aperte OK para ligar o som"');
    await p.keyboard.press('Enter'); await p.waitForTimeout(300);
    e = await estado(p);
    ok(!e.mudo && !e.aviso && e.s === 1, 'OK do controle da TV liga o som');
    ok(p.erros.length === 0, 'nenhum erro no console');
    await p.context().close();

    secao('YouTube fora do ar:');
    p = await pagina(b, { semYouTube: true });
    await p.goto(URL); await p.waitForTimeout(1500);
    ok(p.erros.length === 0, 'deixar o player pronto antes não dá erro quando o YouTube não carrega');
    await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(800);
    ok((await p.textContent('.osd-msg')).includes('SEM SINAL'), 'ao ligar, mostra SEM SINAL como antes');
    await p.context().close();
  } catch (err) { ok(false, 'erro inesperado: ' + err.message); }
  finally { await b.close(); srv.close(); fim(); }
})();
