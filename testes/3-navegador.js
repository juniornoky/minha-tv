// Teste 3: uso normal no navegador (com um YouTube falso)
const { servidor, navegador, pagina, placar, devices } = require('./util');
const { ok, secao, fim } = placar('NAVEGADOR');
const PORTA = 8771, URL = `http://localhost:${PORTA}/`;
const ultimo = (p) => p.evaluate(() => (__yt.loads.at(-1) || {}).videoId);
const doCanal = (p, tv, num) => p.evaluate(([tv, num]) => window.MINHA_TV.tvs[tv].canais.find((c) => c.num === num).videos.map((v) => v.id), [tv, num]);

(async () => {
  const srv = await servidor(PORTA); const b = await navegador();
  try {
    const p = await pagina(b);
    await p.goto(URL); await p.waitForTimeout(500);
    secao('Abrir e ligar:');
    ok(await p.locator('.tv').count() === 1 && await p.locator('.tv90').count() === 1, 'abre com uma TV só, a dos anos 90');
    ok(await p.locator('#seletor button').count() === 2, 'seletor com as 2 TVs');
    ok((await p.textContent('.desligada')).includes('ligar'), 'tela desligada pede para ligar');
    await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(700);
    ok(await p.evaluate(() => __yt.created) === 1 && await p.locator('.tv90.ligada').count() === 1, 'ligou e criou o player');
    ok((await doCanal(p, 0, '02')).includes(await ultimo(p)), 'passa vídeo do canal 02');
    ok(!(await p.getAttribute('.tela', 'class')).includes('chiando'), 'chiado some quando o vídeo começa');

    secao('Canal, volume, números, mudo:');
    await p.click('.botoeira [data-acao="canal+"]'); await p.waitForTimeout(400);
    ok((await doCanal(p, 0, '04')).includes(await ultimo(p)), 'Canal ▲ vai para o 04');
    ok((await p.textContent('.osd-canal')).trim() === '04SBT', 'letreiro mostra 04 e SBT');
    await p.click('.botoeira [data-acao="canal-"]'); await p.click('.botoeira [data-acao="canal-"]'); await p.waitForTimeout(400);
    ok((await doCanal(p, 0, '32')).includes(await ultimo(p)), 'Canal ▼ no 02 dá a volta para o último (32)');
    await p.click('.botoeira [data-acao="vol+"]'); ok(await p.evaluate(() => __yt.vol) === 65, 'volume sobe de 5 em 5');
    for (let i = 0; i < 30; i++) await p.click('.botoeira [data-acao="vol+"]');
    ok(await p.evaluate(() => __yt.vol) === 100, 'volume para em 100');
    for (let i = 0; i < 30; i++) await p.click('.botoeira [data-acao="vol-"]');
    ok(await p.evaluate(() => __yt.vol) === 0 && await p.evaluate(() => __yt.muted) === true, 'volume para em 0 e fica mudo');
    await p.click('.botoeira [data-acao="vol+"]'); await p.click('.botoeira [data-acao=mudo]');
    ok(await p.evaluate(() => __yt.muted) === true, 'botão Mudo tira o som');
    await p.click('.botoeira [data-acao=mudo]'); ok(await p.evaluate(() => __yt.muted) === false, 'Mudo de novo devolve o som');
    await p.keyboard.press('1'); await p.keyboard.press('3'); await p.waitForTimeout(400);
    ok((await doCanal(p, 0, '13')).includes(await ultimo(p)), 'digitar 1 3 vai para a Band');
    await p.keyboard.press('9'); await p.keyboard.press('9'); await p.waitForTimeout(300);
    ok((await p.textContent('.osd-canal')).includes('--'), 'canal 99 (não existe) mostra "--"');
    await p.keyboard.press('7'); await p.waitForTimeout(1600);
    ok((await doCanal(p, 0, '07')).includes(await ultimo(p)), 'digitar só 7 e esperar vai para o 07');

    secao('Botões giratórios da TV (indicadores):');
    const giro = () => p.evaluate(() => getComputedStyle(document.querySelector('[data-knob=canal] .ponteiro')).getPropertyValue('--giro'));
    const g1 = await giro(); await p.click('.botoeira [data-acao="canal+"]'); await p.waitForTimeout(400);
    ok(g1 !== await giro() && (await doCanal(p, 0, '09')).includes(await ultimo(p)), 'o botão giratório de canal desenhado na TV gira junto com o CH +');
    ok(await p.evaluate(() => document.querySelectorAll('.tv .col-botoes button, .tv .conversor button').length === 0 && document.querySelector('.conversor').tagName === 'DIV'),
      'botões giratórios, ⏻ e conversor desenhados na TV são enfeite (sem botão repetido)');
    await p.click('.botoeira [data-acao="canal-"]'); await p.waitForTimeout(400);
    ok((await doCanal(p, 0, '07')).includes(await ultimo(p)), 'CH − volta para o 07');
    await p.keyboard.press('0'); await p.keyboard.press('5'); await p.waitForTimeout(400);
    ok((await doCanal(p, 0, '05')).includes(await ultimo(p)), 'números do teclado (0 5) vão para o canal 05');
    await p.click('.botoeira [data-acao=mudo]');
    ok(await p.getAttribute('.botoeira [data-acao=mudo]', 'aria-pressed') === 'true', 'botão de mudo fica marcado');
    await p.click('.botoeira [data-acao=mudo]');
    await p.click('.dock [data-acao=filtro]'); ok(await p.getAttribute('.dock [data-acao=filtro]', 'aria-pressed') === 'false', 'Filtro da barra mostra se está ligado');
    await p.click('.dock [data-acao=filtro]');

    secao('Fim de vídeo e erro:');
    const n0 = await p.evaluate(() => __yt.loads.length);
    await p.evaluate(() => __player._fim()); await p.waitForTimeout(400);
    ok(await p.evaluate(() => __yt.loads.length) === n0 + 1, 'quando o vídeo acaba, entra o próximo');
    await p.evaluate(() => { window.__ytErroProximo = true; });
    await p.click('.botoeira [data-acao="canal+"]'); await p.waitForTimeout(1500);
    const ruins = await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('minhatv:ruins') || '{}')));
    ok(ruins.includes(await p.evaluate(() => window.__ytErro)) && await ultimo(p) !== await p.evaluate(() => window.__ytErro), 'vídeo com erro é anotado e pulado');

    secao('Trocar de TV:');
    await p.click('#seletor [data-tv=anos2000]'); await p.waitForTimeout(1000);
    ok(await p.locator('.tv').count() === 1 && await p.locator('.tv2000.ligada').count() === 1, 'troca para a TV 2000, já ligada, sem a outra na tela');
    ok(await p.evaluate(() => __yt.destroyed) === 1 && await p.locator('iframe').count() === 1, 'player antigo destruído, só 1 player na página');
    ok(await p.evaluate(() => location.hash) === '#anos2000', 'endereço vira #anos2000');
    const est90 = await p.evaluate(() => JSON.parse(localStorage.getItem('minhatv:estado:anos90')));
    ok(est90 && est90.canal === 3 && est90.volume === 5, 'TV 90 guardou o canal (07) e o volume (5)');
    await p.keyboard.press('t'); await p.waitForTimeout(1000);
    ok(await p.locator('.tv90').count() === 1, 'tecla T troca de volta');
    ok((await doCanal(p, 0, '07')).includes(await ultimo(p)), 'TV 90 voltou no canal em que estava (07)');

    secao('Guia e modos:');
    await p.keyboard.press('g'); await p.waitForTimeout(200);
    ok(await p.locator('#guiaLista li').count() === 8, 'guia mostra os 8 canais');
    ok((await p.textContent('#guiaLista')).includes('Depois:'), 'guia mostra o que vem depois');
    await p.keyboard.press('Escape'); await p.waitForTimeout(150);
    ok(!(await p.evaluate(() => document.querySelector('#dlgGuia').open)), 'Esc fecha o guia');
    await p.keyboard.press('o'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => document.activeElement.dataset.modo) === 'aovivo', 'menu de modos abre com o modo atual selecionado');
    await p.keyboard.press('ArrowUp'); ok(await p.evaluate(() => document.activeElement.dataset.modo) === 'classico', 'seta ▲ anda no menu');
    await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown');
    ok(await p.evaluate(() => document.activeElement.dataset.modo) === 'kids', 'seta ▼ anda no menu');
    await p.keyboard.press('Enter'); await p.waitForTimeout(400);
    const kids = await p.evaluate(() => window.MINHA_TV.tvs[0].canais.flatMap((c) => c.videos.filter((v) => v.kids).map((v) => v.id)));
    ok(kids.includes(await ultimo(p)) && (await p.textContent('.osd-canal')).includes('KIDS'), 'Enter escolhe o modo Kids');
    const vistos = new Set([await ultimo(p)]);
    for (let i = 0; i < 6; i++) { await p.click('.botoeira [data-acao="canal+"]'); await p.waitForTimeout(250); vistos.add(await ultimo(p)); }
    ok([...vistos].every((id) => kids.includes(id)) && vistos.size >= 6, 'Canal ▲ no Kids passa por vários infantis diferentes');
    await p.keyboard.press('5'); await p.waitForTimeout(200);
    ok((await p.textContent('#aviso')).includes('Canal ▲▼'), 'número no modo Kids explica como trocar');
    await p.keyboard.press('o'); await p.waitForTimeout(150); await p.click('[data-modo=musica]'); await p.waitForTimeout(400);
    const mus = await p.evaluate(() => window.MINHA_TV.tvs[0].canais.flatMap((c) => c.videos.filter((v) => v.musica).map((v) => v.id)));
    ok(mus.includes(await ultimo(p)), 'modo Música passa clipe');
    await p.evaluate(() => __player._fim()); await p.waitForTimeout(300);
    ok(mus.includes(await ultimo(p)), 'no Música, ao acabar entra outro clipe');
    await p.keyboard.press('o'); await p.waitForTimeout(150); await p.click('[data-modo=classico]'); await p.waitForTimeout(400);
    ok((await doCanal(p, 0, '07')).includes(await ultimo(p)), 'Clássico volta para o canal em que estava (07)');
    await p.evaluate(() => __player._fim()); await p.waitForTimeout(300);
    const v1 = await p.evaluate(() => window.MINHA_TV.tvs[0].canais.find((c) => c.num === '07').videos.find((v) => v.id === __yt.loads.at(-1).videoId));
    ok(v1 && v1.intervalo, 'Clássico: depois de um programa entra um intervalo');
    await p.keyboard.press('g'); await p.waitForTimeout(150); await p.locator('#guiaLista button').nth(2).click(); await p.waitForTimeout(400);
    ok((await p.textContent('.dock [data-acao=modos]')).includes('Ao Vivo') && (await doCanal(p, 0, '05')).includes(await ultimo(p)), 'tocar no guia volta para o Ao Vivo naquele canal');

    secao('Desligar:');
    await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(300);
    ok(await p.locator('.tv90.ligada').count() === 0 && await p.getAttribute('.botoeira [data-acao=liga]', 'aria-pressed') === 'false', 'desliga e o botão de power volta ao normal');
    await p.click('.botoeira [data-acao="canal+"]'); await p.waitForTimeout(200);
    ok((await p.textContent('#aviso')).includes('ligar'), 'trocar canal desligada mostra aviso');
    ok(!p.erros.length, 'nenhum erro de JavaScript' + (p.erros.length ? ': ' + p.erros.join(' | ') : ''));

    secao('Sleep e troca de TV:');
    const z = await pagina(b, { horaReal: true });
    await z.clock.install({ time: new Date('2026-11-23T21:00:00') });
    await z.goto(URL + '#anos90'); await z.click('.botoeira [data-acao=liga]'); await z.waitForTimeout(500);
    await z.keyboard.press('s'); await z.waitForTimeout(150);
    ok((await z.textContent('.osd-canal')).includes('SLEEP 15'), 'S liga o sleep de 15 minutos');
    await z.keyboard.press('s'); ok((await z.textContent('.osd-canal')).includes('SLEEP 30'), 'apertar de novo: 30 minutos');
    await z.keyboard.press('s'); await z.keyboard.press('s'); await z.keyboard.press('s');
    ok((await z.textContent('.osd-canal')).includes('SLEEP --'), 'depois de 90 volta a desligado');
    await z.keyboard.press('s');
    await z.clock.fastForward('14:00'); ok(await z.locator('.tv.ligada').count() === 1, 'aos 14 minutos ainda está ligada');
    await z.clock.fastForward('01:10'); await z.waitForTimeout(200);
    ok(await z.locator('.tv.ligada').count() === 0 && (await z.textContent('#aviso')).includes('sleep'), 'aos 15 minutos a TV desliga sozinha');
    await z.click('.botoeira [data-acao=liga]'); await z.waitForTimeout(400);
    await z.keyboard.press('s'); await z.waitForTimeout(100);
    ok((await z.textContent('.osd-canal')).includes('SLEEP 15'), 'ao religar, o sleep começa do zero');
    await z.keyboard.press('s'); await z.keyboard.press('s'); await z.keyboard.press('s'); await z.keyboard.press('s');
    await z.keyboard.press('t'); await z.waitForTimeout(800);
    ok(await z.locator('.tv2000.ligada').count() === 1, 'T troca para a TV 2000 (ligada)');
    await z.keyboard.press('t'); await z.waitForTimeout(800);
    ok(await z.locator('.tv90.ligada').count() === 1, 'T de novo volta para a TV 90');
    await z.click('.dock [data-acao=guia]'); await z.waitForTimeout(200);
    ok(await z.evaluate(() => document.querySelector('#dlgGuia').open), 'Guia da barra abre o guia');
    await z.keyboard.press('Escape');
    await z.click('.dock [data-acao=modos]'); await z.waitForTimeout(200);
    ok(await z.evaluate(() => document.querySelector('#dlgModos').open), 'Modo da barra abre os modos');
    await z.keyboard.press('Escape');
    ok((await z.textContent('#dockModo')) === 'Ao Vivo', 'barra mostra o modo atual');
    ok(!z.erros.length, 'nenhum erro de JavaScript' + (z.erros.length ? ': ' + z.erros.join(' | ') : ''));

    secao('Endereço da página (#):');
    const h = await pagina(b); await h.goto(URL + '#anos2000'); await h.waitForTimeout(400);
    ok(await h.locator('.tv2000').count() === 1, 'link com #anos2000 abre a TV 2000');
    await h.evaluate(() => { location.hash = 'anos90'; }); await h.waitForTimeout(500);
    ok(await h.locator('.tv90').count() === 1, 'mudar o # troca de TV');
    await h.evaluate(() => { location.hash = 'qualquercoisa'; }); await h.waitForTimeout(400);
    ok(await h.locator('.tv90').count() === 1, '# desconhecido não quebra nada');
    await h.goBack(); await h.waitForTimeout(500);
    ok(await h.locator('.tv').count() === 1, 'botão voltar do navegador não quebra');
    ok(!h.erros.length, 'nenhum erro de JavaScript' + (h.erros.length ? ': ' + h.erros.join(' | ') : ''));

    secao('Viagem no tempo (relógio):');
    const r = await pagina(b, { horaReal: true });
    const verGuia = async (data) => {
      await r.clock.setFixedTime(new Date(data)); await r.keyboard.press('g'); await r.waitForTimeout(150);
      const t = await r.evaluate(() => [...document.querySelectorAll('#guiaLista li')].map((li) => li.innerText.replace(/\s+/g, ' ')));
      await r.keyboard.press('Escape'); return t;
    };
    await r.clock.install({ time: new Date('2026-11-29T15:00:00') });
    await r.goto(URL + '#anos90'); await r.waitForTimeout(300);
    let g = await verGuia('2026-11-29T15:20:00');
    ok(/Faustão|Copa|Brasil|Itália|Tetra|pênaltis|Intervalo|Chamada/.test(g[2]), 'domingo 15h: Globo com Faustão/Copa → ' + g[2].slice(0, 70));
    ok(/Domingo Legal|Show de Calouros|Silvio Santos|Intervalo|Chamada/.test(g[1]), 'domingo 15h: SBT com Domingo Legal (ou Show de Calouros, conforme o ano da grade) → ' + g[1].slice(0, 70));
    g = await verGuia('2026-11-23T09:10:00');
    ok(/Xuxa|Colosso|Paquitas|Intervalo|Chamada/.test(g[2]), 'segunda 9h: Globo com Xuxa/TV Colosso → ' + g[2].slice(0, 70));
    g = await verGuia('2026-11-27T23:40:00');
    ok(/Jô Soares|Intervalo|Chamada/.test(g[1]), 'sexta 23h40: SBT com Jô Soares → ' + g[1].slice(0, 70));
    ok(/segunda|sexta|domingo/.test(await r.textContent('#guiaPeriodo')), 'guia mostra o dia e a hora');
    ok(!r.erros.length, 'nenhum erro de JavaScript' + (r.erros.length ? ': ' + r.erros.join(' | ') : ''));

    secao('Celular:');
    const m = await pagina(b, { contexto: { ...devices['iPhone 13'], locale: 'pt-BR' } });
    await m.goto(URL); await m.waitForTimeout(500);
    await m.tap('.botoeira [data-acao=liga]'); await m.waitForTimeout(600);
    await m.tap('.botoeira [data-acao="canal+"]'); await m.waitForTimeout(400);
    ok((await doCanal(m, 0, '04')).includes(await ultimo(m)), 'toque na tela funciona (liga e troca canal)');
    await m.tap('#seletor [data-tv=anos2000]'); await m.waitForTimeout(900);
    ok(await m.locator('.tv2000.ligada').count() === 1, 'troca de TV por toque');
    ok(!m.erros.length, 'nenhum erro de JavaScript' + (m.erros.length ? ': ' + m.erros.join(' | ') : ''));
  } catch (e) { ok(false, 'o teste parou: ' + e.message.split('\n')[0]); }
  await b.close(); srv.close(); fim();
})();
