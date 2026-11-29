// Teste 4: situações ruins de propósito (internet lenta, vídeos quebrados, memória corrompida, invasão, uso frenético…)
const { servidor, navegador, pagina, placar, espera, RAIZ } = require('./util');
const { ok, secao, fim } = placar('ROBUSTEZ');
const PORTA = 8772, URL = `http://localhost:${PORTA}/`;
const semErros = (p, onde) => ok(!p.erros.length, onde + ': nenhum erro de JavaScript' + (p.erros.length ? ' → ' + [...new Set(p.erros)].slice(0, 3).join(' | ') : ''));
const cfg = (c) => `window.__ytConfig = ${JSON.stringify(c)};`;

(async () => {
  const ARQ = { '/meus-videos.json': { tipo: 'application/json', corpo: JSON.stringify({ versao: 1, adicionados: { anos90: { '05': [{ id: 'dy_JHix5JRA', t: 'Vídeo do arquivo', h: '00-24' }] } }, escondidos: ['bogus', 'Lu3V0ySM4lY'], duracoes: { dy_JHix5JRA: 321 } }) } };
  const srv = await servidor(PORTA, ARQ); const b = await navegador();
  const srvHtml = await servidor(PORTA + 1, { '/meus-videos.json': { tipo: 'text/html', corpo: '<html>página de erro</html>' } });
  try {
    secao('Navegador bloqueia o play automático:');
    let p = await pagina(b, { antes: cfg({ nuncaToca: true }) });
    await p.goto(URL); await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(7300);
    ok(await p.locator('.tela.precisa-toque').count() === 1 && await p.locator('.toque').isVisible(), 'tenta começar sem som e, se nem assim der, aparece "Toque para assistir"');
    const playsAntes = await p.evaluate(() => __yt.plays);
    await p.click('.toque'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => __yt.plays) > playsAntes && await p.locator('.tela.precisa-toque').count() === 0, 'tocar no botão manda o vídeo tocar e o botão some');
    semErros(p, 'play bloqueado');

    secao('YouTube muito lento (player demora 4 s):');
    p = await pagina(b, { antes: cfg({ atrasoPronto: 4000 }) });
    await p.goto(URL); await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(300);
    await p.click('#seletor [data-tv=anos2000]'); await p.waitForTimeout(300);
    await p.click('.botoeira [data-acao=liga]'); await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(300);
    await p.click('#seletor [data-tv=anos90]'); await p.waitForTimeout(6000);
    const yt = await p.evaluate(() => ({ c: __yt.created, d: __yt.destroyed, f: document.querySelectorAll('iframe').length }));
    ok(yt.c - yt.d <= 1 && yt.f <= 1, `trocar e liga/desliga durante o carregamento não deixa player sobrando (criados ${yt.c}, destruídos ${yt.d}, na página ${yt.f})`);
    ok(await p.locator('.tv').count() === 1, 'continua uma TV só');
    semErros(p, 'YouTube lento');

    secao('Erro passageiro × erro permanente (o que deixou canais "sem sinal" no iPhone):');
    {
      const q = await pagina(b);
      await q.goto(URL); await q.click('.botoeira [data-acao=liga]'); await q.waitForTimeout(700);
      await q.evaluate(() => { window.__ytCodigoErro = 5; window.__ytErroProximo = true; document.querySelector('.botoeira [data-acao="canal+"]').click(); });
      await q.waitForTimeout(1200);
      const r5 = await q.evaluate(() => ({ id: window.__ytErro, mem: JSON.parse(localStorage.getItem('minhatv:ruins') || '{}'), s: __player.getPlayerState() }));
      ok(!r5.mem[r5.id] && r5.s === 1, 'erro passageiro (5, internet ou player): pula o vídeo, NÃO guarda como quebrado e o próximo passa');
      await q.evaluate(() => { window.__ytCodigoErro = 150; window.__ytErroProximo = true; document.querySelector('.botoeira [data-acao="canal+"]').click(); });
      await q.waitForTimeout(1200);
      const r150 = await q.evaluate(() => ({ id: window.__ytErro, mem: JSON.parse(localStorage.getItem('minhatv:ruins') || '{}') }));
      ok(!!r150.mem[r150.id], 'erro permanente (150, o dono não deixa): guarda para não tentar de novo');
      semErros(q, 'erros passageiros');
      await q.context().close();
      const todos02 = await (async () => { const t = await pagina(b); await t.goto(URL); const ids = await t.evaluate(() => window.MINHA_TV.tvs[0].canais[0].videos.map((v) => v.id)); await t.context().close(); return ids; })();
      const marcados = JSON.stringify(Object.fromEntries(todos02.map((id) => [id, Date.now()])));
      let v = await pagina(b, { antes: `if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', 1); localStorage.setItem('minhatv:ruins', '${marcados}'); }` });
      await v.goto(URL); await v.waitForTimeout(400);
      ok(await v.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('minhatv:ruins') || '{}')).length === 0), 'memória antiga (todos os vídeos do canal marcados por erros passados) é limpa ao abrir');
      await v.click('.botoeira [data-acao=liga]'); await v.waitForTimeout(800);
      ok(await v.evaluate(() => window.__player && __player.getPlayerState() === 1) && !(await v.textContent('.osd-msg')).includes('SEM SINAL'), 'e o canal volta a passar');
      await v.context().close();
      v = await pagina(b, { antes: `localStorage.setItem('minhatv:ruinsVersao', '2'); localStorage.setItem('minhatv:ruins', '${marcados}');` });
      for (const modo of ['aovivo', 'classico']) {
        await v.evaluate((m) => localStorage.setItem('minhatv:estado:anos90', JSON.stringify({ modo: m })), modo).catch(() => {});
        await v.goto(URL); await v.waitForTimeout(400);
        await v.evaluate((m) => localStorage.setItem('minhatv:estado:anos90', JSON.stringify({ modo: m })), modo); await v.reload(); await v.waitForTimeout(400);
        await v.click('.botoeira [data-acao=liga]'); await v.waitForTimeout(800);
        ok(await v.evaluate(() => window.__player && __player.getPlayerState() === 1) && !(await v.textContent('.osd-msg')).includes('SEM SINAL'), `${modo}: canal com TODOS os vídeos marcados tenta de novo e passa (nunca "sem sinal" por erro antigo)`);
      }
      semErros(v, 'todos marcados');
      await v.context().close();
    }

    secao('Todos os vídeos com erro:');
    p = await pagina(b, { antes: cfg({ erroSempre: true }) });
    await p.goto(URL); await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(6000);
    const total02 = await p.evaluate(() => window.MINHA_TV.tvs[0].canais[0].videos.length);
    const n1 = await p.evaluate(() => __yt.loads.length);
    ok((await p.textContent('.osd-msg')).includes('SEM SINAL'), 'mostra SEM SINAL quando nada funciona');
    await p.waitForTimeout(3000);
    const n2 = await p.evaluate(() => __yt.loads.length);
    ok(n1 <= total02 + 1 && n2 === n1, `não fica em loop infinito (${n1} tentativas para ${total02} vídeos, parou)`);
    await p.click('.botoeira [data-acao="canal+"]'); await p.waitForTimeout(13000);
    ok((await p.textContent('.osd-msg')).includes('SEM SINAL'), 'outro canal (17 vídeos) também cai em SEM SINAL sem travar');
    semErros(p, 'tudo com erro');

    secao('Sem YouTube (internet caiu ou prévia):');
    p = await pagina(b, { semYouTube: true });
    await p.goto(URL); await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(1500);
    ok((await p.textContent('.osd-msg')).includes('SEM SINAL DO YOUTUBE'), 'avisa que o YouTube não carregou');
    for (let i = 0; i < 8; i++) await p.click('.botoeira [data-acao="canal+"]');
    await p.keyboard.press('g'); await p.waitForTimeout(150);
    ok(await p.locator('#guiaLista li').count() === 8, 'canais e guia continuam funcionando');
    await p.keyboard.press('Escape'); await p.click('#seletor [data-tv=anos2000]'); await p.waitForTimeout(1500);
    ok(await p.locator('.tv2000.ligada').count() === 1, 'troca de TV continua funcionando');
    semErros(p, 'sem YouTube');

    secao('Memória do navegador desligada (modo privado rígido):');
    p = await pagina(b, { antes: `Storage.prototype.getItem = () => { throw new Error('bloqueado'); }; Storage.prototype.setItem = () => { throw new Error('bloqueado'); };` });
    await p.goto(URL); await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(600);
    await p.click('.botoeira [data-acao="canal+"]'); await p.click('.botoeira [data-acao="vol+"]');
    await p.click('#seletor [data-tv=anos2000]'); await p.waitForTimeout(900);
    await p.click('[data-acao=painel]'); await p.fill('#pLinks', 'https://youtu.be/dy_JHix5JRA'); await p.click('#pAdd'); await p.waitForTimeout(400);
    ok((await p.textContent('#pStatus')).includes('adicionado'), 'liga, troca canal e TV, e ainda adiciona vídeo');
    semErros(p, 'memória desligada');

    secao('Memória do navegador corrompida:');
    p = await pagina(b, { antes: `if (!sessionStorage.getItem('feito')) { sessionStorage.setItem('feito', '1');
      localStorage.setItem('minhatv:estado:anos90', '{"canal":999,"volume":"abc","modo":"xyz","mudo":"sim","filtro":[]}');
      localStorage.setItem('minhatv:extras', '{"adicionados":{"anos90":{"05":[{"id":"<script>","t":"x"},{"id":"dy_JHix5JRA","t":5,"h":"99-99","kids":"sim"}]},"tv_falsa":{}},"escondidos":"nope"}');
      localStorage.setItem('minhatv:era', '"bogus"'); localStorage.setItem('minhatv:titulos', '[1,2]');
      localStorage.setItem('minhatv:duracoes', '"x"'); localStorage.setItem('minhatv:ruins', 'null');
      localStorage.setItem('minhatv:estado:anos2000', '{{{ não é json'); }` });
    await p.goto(URL); await p.waitForTimeout(500);
    ok(await p.locator('.tv').count() === 1, 'abre normalmente mesmo com tudo corrompido');
    await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(700);
    const e90 = await p.evaluate(() => JSON.parse(localStorage.getItem('minhatv:estado:anos90')));
    const nCanais = await p.evaluate(() => window.MINHA_TV.tvs[0].canais.length);
    ok(e90 && e90.canal >= 0 && e90.canal < nCanais && typeof e90.volume === 'number' && ['classico', 'aovivo', 'kids', 'musica'].includes(e90.modo), 'canal, volume e modo voltam a valores válidos');
    await p.click('.botoeira [data-acao="canal+"]'); await p.evaluate(() => __player._fim()); await p.waitForTimeout(400);
    await p.click('#seletor [data-tv=anos2000]'); await p.waitForTimeout(900);
    ok(await p.locator('.tv2000.ligada').count() === 1, 'troca para a TV 2000 (que estava com memória ilegível)');
    semErros(p, 'memória corrompida');

    secao('Tentativa de invasão pelo título (XSS):');
    p = await pagina(b);
    await p.goto(URL); await p.click('[data-acao=painel]'); await p.selectOption('#pCanal', '05');
    const ataque = '<img src=x onerror="window.__xss=1">"><svg onload="window.__xss=2">';
    await p.fill('#pLinks', 'https://youtu.be/XSSteste001'); await p.fill('#pTitulo', ataque); await p.click('#pAdd'); await p.waitForTimeout(300);
    await p.fill('#pBackup', JSON.stringify({ adicionados: { anos90: { '05': [{ id: 'AAAAAAAAAAA', t: '<script>window.__xss=3</script>', h: '00-24' }, { id: '"><b>x</b>', t: 'id malicioso' }] } }, escondidos: ['<img>'] }));
    await p.click('#pImportar'); await p.waitForTimeout(300);
    ok((await p.textContent('#pLista')).includes('<img src=x'), 'título perigoso aparece como texto na lista');
    ok(!(await p.locator('#pLista img, #pLista svg, #pLista script').count()), 'nenhuma tag do ataque virou elemento de verdade');
    await p.keyboard.press('Escape'); await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(500);
    await p.keyboard.press('g'); await p.waitForTimeout(200); await p.keyboard.press('Escape');
    for (let i = 0; i < 12; i++) { await p.evaluate(() => __player._fim()); await p.waitForTimeout(150); }
    await p.keyboard.press('i'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => window.__xss) === undefined, 'o código do ataque nunca rodou (painel, guia, letreiro)');
    const ext = await p.evaluate(() => JSON.parse(localStorage.getItem('minhatv:extras')));
    ok(!JSON.stringify(ext).includes('"><b>') && !ext.escondidos.includes('<img>'), 'importação descarta códigos de vídeo inválidos');
    semErros(p, 'XSS');

    secao('Backup quebrado:');
    await p.click('[data-acao=painel]'); await p.fill('#pBackup', '{ isso não é json'); await p.click('#pImportar'); await p.waitForTimeout(200);
    ok((await p.textContent('#pStatus2')).includes('Não entendi'), 'texto quebrado → mensagem clara, nada muda');
    await p.fill('#pBackup', '[1,2,3]'); await p.click('#pImportar'); await p.waitForTimeout(200);
    await p.fill('#pBackup', 'null'); await p.click('#pImportar'); await p.waitForTimeout(200);
    await p.fill('#pLinks', 'não é um link'); await p.click('#pAdd'); await p.waitForTimeout(200);
    ok((await p.textContent('#pStatus')).includes('Cole pelo menos um link'), 'link inválido → mensagem clara');
    await p.fill('#pLinks', 'https://youtu.be/dy_JHix5JRA'); await p.selectOption('#pDe', '20'); await p.click('#pAdd'); await p.waitForTimeout(200);
    ok((await p.textContent('#pStatus')).includes('duas horas'), 'só uma das horas → pede as duas');
    await p.selectOption('#pAte', '20'); await p.click('#pAdd'); await p.waitForTimeout(200);
    ok((await p.textContent('#pStatus')).includes('não podem ser iguais'), 'hora de começo = fim → mensagem clara');
    semErros(p, 'backup quebrado');

    secao('Arquivo meus-videos.json:');
    p = await pagina(b); await p.goto(URL); await p.waitForTimeout(600);
    await p.click('[data-acao=painel]'); await p.selectOption('#pCanal', '05'); await p.waitForTimeout(200);
    ok((await p.textContent('#pLista')).includes('Do meus-videos.json'), 'vídeo do arquivo aparece no canal certo');
    ok(await p.locator('#pLista li.off').count() >= 1, 'vídeo escondido pelo arquivo aparece como escondido');
    p = await pagina(b); await p.goto(`http://localhost:${PORTA + 1}/`); await p.waitForTimeout(600);
    ok(await p.locator('.tv').count() === 1, 'servidor devolvendo página de erro no lugar do arquivo não quebra nada');
    semErros(p, 'meus-videos.json inválido');

    secao('Abrindo o arquivo direto (file://, sem servidor):');
    p = await pagina(b); await p.goto('file://' + RAIZ + '/index.html'); await p.waitForTimeout(500);
    await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(300);
    ok((await p.textContent('#aviso')).includes('http'), 'avisa que precisa abrir por endereço http');
    semErros(p, 'file://');

    secao('Uso frenético (400 ações aleatórias):');
    p = await pagina(b, { antes: `(() => { const A = window.AudioContext; window.__audios = 0; window.AudioContext = function (...a) { window.__audios++; return new A(...a); }; })();` });
    await p.goto(URL); await p.waitForTimeout(300);
    const acoes = ['.botoeira [data-acao=liga]', '.botoeira [data-acao="canal+"]', '.botoeira [data-acao="canal-"]', '.botoeira [data-acao="vol+"]', '.botoeira [data-acao="vol-"]', '.botoeira [data-acao=mudo]', '.dock [data-acao=filtro]', '#seletor [data-tv=anos90]', '#seletor [data-tv=anos2000]', '[data-knob=canal] .meia.mais', '[data-knob=volume] .meia.menos'];
    const teclas = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 't', 'm', 'f', 'i', 's', '1', '3', '0', '5'];
    let semente = 7; const rnd = (n) => { semente = (semente * 16807) % 2147483647; return semente % n; };
    for (let i = 0; i < 400; i++) {
      if (rnd(4) === 0) await p.keyboard.press(teclas[rnd(teclas.length)]);
      else { const s = acoes[rnd(acoes.length)]; if (await p.locator(s).count()) await p.click(s, { timeout: 2000 }).catch(() => {}); }
      if (rnd(10) === 0) await p.evaluate(() => window.__player && window.__player._fim && window.__player._fim()).catch(() => {});
      if (rnd(25) === 0) await p.waitForTimeout(300);
    }
    await p.waitForTimeout(1500);
    const est = await p.evaluate(() => ({ tvs: document.querySelectorAll('.tv').length, iframes: document.querySelectorAll('iframe').length, c: __yt.created, d: __yt.destroyed, audios: window.__audios, dialogos: document.querySelectorAll('dialog[open]').length }));
    ok(est.tvs === 1, 'continua uma TV só (' + est.tvs + ')');
    ok(est.iframes <= 1 && est.c - est.d <= 1, `nenhum player sobrando (criados ${est.c}, destruídos ${est.d}, na página ${est.iframes})`);
    ok(est.audios <= 1, 'o som usa um único gerador de áudio (' + est.audios + ')');
    semErros(p, 'uso frenético');

    secao('Trocar de TV 40 vezes seguidas com a TV ligada:');
    p = await pagina(b); await p.goto(URL); await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(500);
    for (let i = 0; i < 40; i++) { await p.keyboard.press('t'); await p.waitForTimeout(60); }
    await p.waitForTimeout(1500);
    const z = await p.evaluate(() => ({ tvs: document.querySelectorAll('.tv').length, iframes: document.querySelectorAll('iframe').length, c: __yt.created, d: __yt.destroyed, ligada: !!document.querySelector('.tv.ligada') }));
    ok(z.tvs === 1 && z.iframes <= 1 && z.c - z.d <= 1, `sem TV ou player sobrando (TVs ${z.tvs}, players ${z.iframes}, criados ${z.c}, destruídos ${z.d})`);
    ok(z.ligada, 'a TV que ficou na tela continua ligada');
    semErros(p, '40 trocas');

    secao('Tela cheia sem suporte (iPhone):');
    p = await pagina(b, { antes: `Element.prototype.requestFullscreen = undefined; Element.prototype.webkitRequestFullscreen = undefined;` });
    await p.goto(URL); await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(400);
    await p.click('.dock [data-acao=tela]'); await p.waitForTimeout(200);
    const box = await p.locator('.tela').boundingBox();
    ok(await p.locator('.tv.cinema').count() === 1 && box.width >= 1270, 'vira "modo cinema" ocupando a tela toda');
    await p.click('.sair-cinema'); await p.waitForTimeout(200);
    ok(await p.locator('.tv.cinema').count() === 0, 'botão "Sair da tela cheia" volta ao normal');
    semErros(p, 'tela cheia');

    secao('Movimento reduzido (acessibilidade):');
    p = await pagina(b, { contexto: { reducedMotion: 'reduce' } });
    await p.goto(URL); await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(400);
    await p.click('#seletor [data-tv=anos2000]'); await p.waitForTimeout(100);
    ok(await p.locator('.tv2000').count() === 1, 'troca de TV na hora, sem animação');
    semErros(p, 'movimento reduzido');
  } catch (e) { ok(false, 'o teste parou: ' + e.message.split('\n')[0]); }
  await b.close(); srv.close(); srvHtml.close(); fim();
})();
