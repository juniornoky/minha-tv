// Teste 10: TV a cabo (conversor, botão CABO, faixas, guia com abas, Kids, memória, catálogo sem cabo)
const fs = require('fs'), path = require('path'), vm = require('vm');
const { servidor, navegador, pagina, placar, RAIZ } = require('./util');
const { ok, secao, fim } = placar('TV A CABO');
const PORTA = 8780, URL = `http://localhost:${PORTA}/`;

const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(RAIZ, 'catalogo.js'), 'utf8'), ctx);
const CFG = ctx.window.MINHA_TV;
const ultimo = (p) => p.evaluate(() => (__yt.loads.at(-1) || {}).videoId);
const idsDe = (tv, num) => CFG.tvs[tv].canais.find((c) => c.num === num).videos.map((v) => v.id);
const visor = (p) => p.evaluate(() => document.querySelector('.cv-txt').textContent);
const apertado = (p, q) => p.getAttribute(q, 'aria-pressed');
const espera = (p, ms) => p.waitForTimeout(ms || 350);
const tecla = (p, key, keyCode) => p.evaluate(([key, keyCode]) => document.dispatchEvent(new KeyboardEvent('keydown', { key, keyCode, bubbles: true })), [key, keyCode]);

(async () => {
  /* ---------- catálogo ---------- */
  secao('Catálogo dos canais de cabo:');
  const cabo = CFG.tvs.map((tv) => tv.canais.filter((c) => c.cabo === true));
  const aberta = CFG.tvs.map((tv) => tv.canais.filter((c) => !c.cabo));
  ok(cabo.every((l) => l.length === 12), 'as duas TVs têm 12 canais de cabo');
  ok(aberta.every((l) => l.length === 8), 'as duas TVs continuam com 8 canais abertos');
  ok(CFG.tvs.every((tv) => { const n = tv.canais.map((c) => c.num); return new Set(n).size === n.length && n.every((x) => /^\d{2}$/.test(x)); }), 'números com 2 dígitos e sem repetir em cada TV');
  ok(CFG.tvs.every((tv) => { const i = tv.canais.findIndex((c) => c.cabo); return i > 0 && tv.canais.slice(i).every((c) => c.cabo); }), 'canais abertos primeiro, depois os de cabo (a memória antiga do canal continua valendo)');
  ok(cabo.flat().every((c) => c.videos.filter((v) => !v.intervalo).length >= 2 && c.videos.some((v) => v.intervalo)), 'todo canal de cabo tem pelo menos 2 programas e 1 intervalo');
  // a mesma TV não repete vídeo (a dos 90 e a dos 2000 podem ter o mesmo, como uma reprise)
  ok(CFG.tvs.every((tv) => { const ids = tv.canais.flatMap((c) => c.videos.map((v) => v.id)); return new Set(ids).size === ids.length; }), `nenhum vídeo repetido dentro de cada TV (${CFG.tvs.map((tv) => tv.canais.reduce((n, c) => n + c.videos.length, 0)).join(' + ')} vídeos)`);
  ok(cabo.every((l) => l.some((c) => c.videos.some((v) => v.kids))), 'cada TV tem desenhos de cabo para o modo Kids');
  ok(cabo.every((l) => l.some((c) => c.videos.some((v) => v.musica))), 'cada TV tem clipes de cabo para o modo Música');

  const srv = await servidor(PORTA); const b = await navegador();
  try {
    /* ---------- uso normal ---------- */
    const p = await pagina(b);
    await p.goto(URL + '#anos90'); await espera(p, 500);
    secao('Começo (TV desligada):');
    ok(await p.locator('.conversor').count() === 1, 'conversor (enfeite com visor) em cima da TV');
    ok(await apertado(p, '.botoeira [data-acao=cabo]') === 'false', 'começa na TV aberta');
    ok(await visor(p) === '', 'visor do conversor apagado com a TV desligada');
    await p.click('.botoeira [data-acao=cabo]'); await espera(p);
    ok((await p.textContent('#aviso')).includes('aperte ⏻'), 'CABO com a TV desligada avisa para ligar');
    ok(await p.locator('.tv.ligada').count() === 0, 'não liga a TV sozinho');
    await p.click('.botoeira [data-acao=cabo]'); await espera(p); // volta para a aberta

    secao('Ligar e trocar de faixa:');
    await p.click('.botoeira [data-acao=liga]'); await espera(p, 700);
    ok(idsDe(0, '02').includes(await ultimo(p)), 'liga na TV aberta (canal 02)');
    ok(/^\d\d:\d\d$/.test(await visor(p)), 'na TV aberta o visor do conversor mostra o relógio');
    await p.click('.botoeira [data-acao=cabo]'); await espera(p);
    ok(idsDe(0, '40').includes(await ultimo(p)), 'botão CABO vai para a TV a cabo (canal 40)');
    ok(await visor(p) === '40', 'visor do conversor mostra 40');
    ok(await p.evaluate(() => document.querySelector('.conversor').classList.contains('ativo')) && await apertado(p, '.botoeira [data-acao=cabo]') === 'true', 'conversor acende e o botão CABO fica marcado');
    ok((await p.getAttribute('.osd-canal', 'class')).includes('cabo'), 'letreiro da TV ganha a marca CABO');
    ok((await p.textContent('.osd-nome')).startsWith('CABO 40'), 'informação diz "CABO 40"');

    secao('Canal ▲▼ fica dentro da faixa:');
    await p.click('.botoeira [data-acao="canal+"]'); await espera(p);
    ok(idsDe(0, '41').includes(await ultimo(p)), 'CH+ no 40 vai para o 41');
    await p.click('.botoeira [data-acao="canal-"]'); await p.click('.botoeira [data-acao="canal-"]'); await espera(p);
    ok(idsDe(0, '80').includes(await ultimo(p)), 'CH− no 40 dá a volta para o 80 (não cai na TV aberta)');
    await p.click('.botoeira [data-acao="canal+"]'); await espera(p);
    ok(idsDe(0, '40').includes(await ultimo(p)), 'CH+ no 80 volta para o 40');
    await p.click('.botoeira [data-acao="canal+"]'); await espera(p); // 41

    secao('Lembra o último canal de cada faixa:');
    await p.click('.botoeira [data-acao=cabo]'); await espera(p);
    ok(idsDe(0, '02').includes(await ultimo(p)), 'CABO de novo volta para o último canal aberto (02)');
    await p.keyboard.press('0'); await p.keyboard.press('5'); await espera(p);
    await p.click('.botoeira [data-acao=cabo]'); await espera(p);
    ok(idsDe(0, '41').includes(await ultimo(p)), 'volta para o 41, o último canal de cabo visto');
    await p.click('.botoeira [data-acao=cabo]'); await espera(p);
    ok(idsDe(0, '05').includes(await ultimo(p)), 'e para o 05, o último aberto');
    await p.keyboard.press('a'); await espera(p);
    ok(idsDe(0, '41').includes(await ultimo(p)), 'tecla A também troca de faixa');

    secao('Números:');
    await p.keyboard.press('5'); await p.keyboard.press('0'); await espera(p);
    ok(idsDe(0, '50').includes(await ultimo(p)), 'digitar 5 0 vai para o Cartoon Network');
    await p.keyboard.press('0'); await p.keyboard.press('7'); await espera(p);
    ok(idsDe(0, '07').includes(await ultimo(p)) && await apertado(p, '.botoeira [data-acao=cabo]') === 'false', 'digitar 0 7 sai do cabo e vai para a Record');
    await p.keyboard.press('ArrowUp'); await espera(p);
    ok(idsDe(0, '09').includes(await ultimo(p)), 'e CH+ continua na TV aberta (09)');
    await p.keyboard.press('6'); await p.keyboard.press('0'); await espera(p);
    ok(idsDe(0, '60').includes(await ultimo(p)), 'digitar 6 0 vai para o Multishow');

    secao('Guia com abas:');
    await p.keyboard.press('g'); await espera(p);
    ok(await apertado(p, '#guiaAbas [data-faixa=cabo]') === 'true', 'o guia abre na aba da faixa em que você está (cabo)');
    ok(await p.locator('#guiaLista li').count() === 12, 'aba TV a cabo mostra os 12 canais');
    ok((await p.textContent('#guiaLista .atual')).includes('Multishow'), 'o canal atual vem marcado');
    await p.click('#guiaAbas [data-faixa=aberta]'); await espera(p);
    ok(await p.locator('#guiaLista li').count() === 8 && await apertado(p, '#guiaAbas [data-faixa=aberta]') === 'true', 'aba TV aberta mostra os 8 canais');
    await p.click('#guiaAbas [data-faixa=cabo]'); await espera(p);
    await p.click('#guiaLista button:has-text("Discovery Kids")'); await espera(p);
    ok(idsDe(0, '53').includes(await ultimo(p)) && !(await p.evaluate(() => document.querySelector('#dlgGuia').open)), 'tocar num canal de cabo no guia sintoniza e fecha o guia');

    secao('Modo Kids e Música usam a TV a cabo também:');
    const kids90 = new Set(CFG.tvs[0].canais.flatMap((c) => c.videos.filter((v) => v.kids).map((v) => v.id)));
    const kidsCabo = new Set(cabo[0].flatMap((c) => c.videos.filter((v) => v.kids).map((v) => v.id)));
    await p.evaluate(() => { __yt.loads.length = 0; });
    await p.click('[data-acao=modos]'); await espera(p, 200); await p.click('#listaModos [data-modo=kids]'); await espera(p);
    for (let i = 0; i < kids90.size; i++) { await p.click('.botoeira [data-acao="canal+"]'); await espera(p, 60); }
    await espera(p, 300);
    const vistos = await p.evaluate(() => __yt.loads.map((l) => l.videoId));
    ok(vistos.every((id) => kids90.has(id)), 'no Kids só passa o que é Kids');
    ok(vistos.some((id) => kidsCabo.has(id)), 'e entram os desenhos dos canais de cabo');
    ok(await apertado(p, '.botoeira [data-acao=cabo]') === 'false' && !(await p.evaluate(() => document.querySelector('.conversor').classList.contains('ativo'))), 'no Kids nenhuma faixa fica marcada');
    await p.click('.botoeira [data-acao=cabo]'); await espera(p);
    ok((await p.textContent('#dockModo')) === 'Ao Vivo' && await apertado(p, '.botoeira [data-acao=cabo]') === 'true', 'CABO no modo Kids volta para o Ao Vivo, na TV a cabo');

    secao('Memória:');
    await p.reload(); await espera(p, 600);
    ok(await p.evaluate(() => JSON.parse(localStorage.getItem('minhatv:estado:anos90')).ultimo.cabo) === '53', 'guarda o último canal de cabo');
    await p.keyboard.press('Enter'); await espera(p, 700);
    ok(idsDe(0, '53').includes(await ultimo(p)), 'depois de recarregar, liga no canal de cabo onde parou');
    await p.click('#seletor [data-tv=anos2000]'); await espera(p, 800);
    ok(await apertado(p, '.botoeira [data-acao=cabo]') === 'false', 'a TV dos 2000 tem a própria memória (começa na aberta)');
    await p.click('.botoeira [data-acao=cabo]'); await espera(p);
    ok(idsDe(1, '40').includes(await ultimo(p)), 'TV dos 2000: CABO leva ao Telecine dos anos 2000');
    await p.keyboard.press('5'); await p.keyboard.press('2'); await espera(p);
    ok((await p.textContent('.osd-canal')).includes('JETIX'), 'canal 52 nos 2000 é o Fox Kids · Jetix');
    await p.click('#seletor [data-tv=anos90]'); await espera(p, 800);
    ok(await apertado(p, '.botoeira [data-acao=cabo]') === 'true', 'voltando para os 90, continua no cabo de lá');
    ok(p.erros.length === 0, 'nenhum erro no console' + (p.erros.length ? ': ' + p.erros.join(' | ') : ''));
    await p.context().close();

    /* ---------- memória estragada ---------- */
    secao('Memória estragada:');
    for (const ruim of ['[1,2]', '"x"', '{"aberta":5,"cabo":null}', 'null']) {
      const q = await pagina(b, { antes: `localStorage.setItem('minhatv:estado:anos90', JSON.stringify({ canal: 15, ultimo: ${ruim} }));` });
      await q.goto(URL + '#anos90'); await espera(q, 500);
      await q.keyboard.press('Enter'); await espera(q, 600);
      await q.click('.botoeira [data-acao=cabo]'); await espera(q);
      ok(idsDe(0, '02').includes(await ultimo(q)) && q.erros.length === 0, `ultimo = ${ruim}: liga no canal de cabo 53 e o CABO leva à TV aberta (02) sem erro`);
      await q.context().close();
    }

    /* ---------- vídeo meu num canal de cabo ---------- */
    secao('Meus vídeos num canal de cabo:');
    const m = await pagina(b);
    await m.goto(URL + '#anos90'); await espera(m, 500);
    await m.click('[data-acao=painel]'); await espera(m, 200);
    ok((await m.textContent('#pCanal')).includes('50 · Cartoon Network (cabo)'), 'os canais de cabo aparecem marcados na lista');
    await m.selectOption('#pCanal', '50');
    await m.fill('#pLinks', 'https://youtu.be/abcdefghijk');
    await m.click('#pAdd'); await espera(m, 300);
    ok((await m.textContent('#pStatus')).includes('canal 50'), 'adiciona vídeo no canal 50');
    await m.keyboard.press('Escape'); await espera(m, 200);
    await m.evaluate(() => localStorage.setItem('minhatv:estado:anos90', JSON.stringify({ canal: 12, modo: 'classico' })));
    await m.reload(); await espera(m, 500);
    ok(await m.evaluate(() => { const e = JSON.parse(localStorage.getItem('minhatv:extras') || '{}'); return !!(e.adicionados && e.adicionados.anos90 && e.adicionados.anos90['50']); }), 'a memória do navegador guardou o vídeo');
    await m.click('[data-acao=painel]'); await espera(m, 200); await m.selectOption('#pCanal', '50'); await espera(m, 100);
    ok((await m.textContent('#pLista')).includes('Adicionado por você'), 'depois de recarregar a página, o vídeo adicionado continua lá (erro corrigido)');
    await m.keyboard.press('Escape'); await espera(m, 200);
    let achou = false;
    await m.click('.botoeira [data-acao=liga]'); await espera(m, 600);
    for (let i = 0; i < 80 && !achou; i++) { await m.keyboard.press('5'); await m.keyboard.press('0'); await espera(m, 120); achou = (await ultimo(m)) === 'abcdefghijk'; }
    ok(achou, 'o vídeo adicionado passa no Cartoon Network (modo Clássico)');
    await m.context().close();

    /* ---------- TV sem canais de cabo ---------- */
    secao('Catálogo sem TV a cabo (quem editar o catalogo.js):');
    const semCabo = fs.readFileSync(path.join(RAIZ, 'catalogo.js'), 'utf8') + '\nwindow.MINHA_TV.tvs.forEach((tv) => { tv.canais = tv.canais.filter((c) => !c.cabo); });';
    const s = await pagina(b);
    await s.route('**/catalogo.js', (r) => r.fulfill({ contentType: 'text/javascript', body: semCabo }));
    await s.goto(URL + '#anos90'); await espera(s, 500);
    ok(await s.locator('.conversor').count() === 0, 'sem conversor em cima da TV');
    ok(!(await s.isVisible('.botoeira [data-acao=cabo]')), 'sem botão CABO');
    await s.keyboard.press('Enter'); await espera(s, 600);
    await s.keyboard.press('a'); await espera(s);
    ok((await s.textContent('#aviso')).includes('não tem canais de TV a cabo') && idsDe(0, '02').includes(await ultimo(s)), 'tecla A só avisa que não há TV a cabo');
    await s.keyboard.press('g'); await espera(s);
    ok(await s.isHidden('#guiaAbas') && await s.locator('#guiaLista li').count() === 8, 'guia sem abas, com os 8 canais');
    ok(s.erros.length === 0, 'nenhum erro no console');
    await s.context().close();

    /* ---------- modo TV (/tv) ---------- */
    secao('Modo TV (Smart TV):');
    const t = await pagina(b, { contexto: { viewport: { width: 1280, height: 720 } } });
    await t.goto(URL + 'index.html?modo=tv'); await espera(t, 500);
    ok(await t.locator('.conversor').count() === 0, 'no modo TV não desenha o conversor (só a tela)');
    await t.keyboard.press('Enter'); await espera(t, 600);
    await t.keyboard.press('a'); await espera(t);
    ok(idsDe(0, '40').includes(await ultimo(t)) && (await t.getAttribute('.osd-canal', 'class')).includes('cabo'), 'tecla A vai para a TV a cabo e o letreiro mostra CABO');
    await tecla(t, 'ColorF2Yellow', 405); await espera(t);
    ok(await t.evaluate(() => document.activeElement && document.activeElement.closest('#guiaLista') !== null), 'guia (tecla amarela) abre com o foco no canal atual');
    await t.keyboard.press('ArrowUp');
    ok(await t.evaluate(() => document.activeElement.dataset.faixa === 'cabo'), 'seta para cima no 1º canal chega nas abas do guia');
    await t.keyboard.press('ArrowUp'); await t.keyboard.press('Enter'); await espera(t);
    ok(await t.locator('#guiaLista li').count() === 8, 'OK na aba TV aberta troca a lista');
    ok(t.erros.length === 0, 'nenhum erro no console');
    await t.context().close();
  } catch (e) { ok(false, 'erro inesperado: ' + e.message); }
  finally { await b.close(); srv.close(); fim(); }
})();
