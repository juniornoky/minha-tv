// Teste 15: bateria final — a IMAGEM aparece de verdade ao ligar (conferida pelos pixels da tela), na TV do site,
// na Smart TV (/tv) e ligando pelo controle do celular, em todos os caminhos: trocar canal, cabo, modos, recarregar,
// iPhone, tela cheia, troca automática de programa; teclas do controle da Smart TV; todas as teclas do celular.
const { servidor, navegador, brokerLocal, pagina, placar, devices } = require('./util');
const { ok, secao, fim } = placar('BATERIA FINAL');
const PORTA = 8792, MQ = 8793, URL = `http://localhost:${PORTA}/`;
const cfg = (c) => `window.__ytConfig = ${JSON.stringify(c)};`;
const tecla = (p, key, keyCode) => p.evaluate(([key, keyCode]) => document.dispatchEvent(new KeyboardEvent('keydown', { key, keyCode, bubbles: true })), [key, keyCode]);
const ate = async (p, fn, arg, ms = 8000) => { try { await p.waitForFunction(fn, arg, { timeout: ms }); return true; } catch (e) { return false; } };

// Foto do meio da tela da TV e conta das cores: a imagem do vídeo (o YouTube falso pinta um degradê verde e
// laranja) é colorida e clara; tela desligada é preta; chiado é cinza.
async function foto(p, faixa) {
  const [y0, alt] = faixa || [0.3, 0.4];   // pedaço da tela (do meio, por padrão) que vai na foto
  const r = await p.evaluate(([y0, alt]) => { const t = document.querySelector('.tela').getBoundingClientRect(); return { x: t.left + t.width * 0.22, y: t.top + t.height * y0, width: t.width * 0.56, height: t.height * alt }; }, [y0, alt]);
  const png = (await p.screenshot({ clip: r })).toString('base64');
  return p.evaluate(async (b64) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data; let br = 0, cor = 0, cinza = 0, n = 0;
    for (let i = 0; i < d.length; i += 16) { const R = d[i], G = d[i + 1], B = d[i + 2]; br += (R + G + B) / 3; const k = (Math.abs(R - G) + Math.abs(G - B)) / 2; cor += k; if (k < 12) cinza++; n++; }
    return { brilho: Math.round(br / n), cor: Math.round(cor / n), cinza: +(cinza / n).toFixed(2) };
  }, png);
}
const temImagem = (f) => f.brilho > 35 && f.cor > 25 && f.cinza < 0.5;
async function imagemAparece(p, nome, faixa) {
  const f = await foto(p, faixa);
  ok(temImagem(f), `${nome}: a imagem aparece na tela (brilho ${f.brilho}, cor ${f.cor}, cinza ${Math.round(f.cinza * 100)}%)`);
  return temImagem(f);
}
const estado = (p) => p.evaluate(() => ({ tvs: document.querySelectorAll('.tv').length, iframes: document.querySelectorAll('iframe').length,
  janelas: document.querySelectorAll('dialog[open]').length, ligada: !!document.querySelector('.tv.ligada'),
  s: window.__player ? __player.getPlayerState() : null }));

(async () => {
  const srv = await servidor(PORTA); const mq = await brokerLocal(MQ); const b = await navegador();
  try {
    /* ---------- o próprio detector funciona ---------- */
    secao('O teste de imagem sabe diferenciar (para não enganar):');
    let p = await pagina(b);
    await p.goto(URL); await p.waitForTimeout(1300);
    let f = await foto(p);
    ok(!temImagem(f), `TV desligada não conta como imagem (brilho ${f.brilho}, cor ${f.cor})`);
    await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(800);
    await p.evaluate(() => document.querySelector('.tela').classList.add('chiando')); await p.waitForTimeout(300);   // o chiado aparece em 0,12 s
    f = await foto(p);
    ok(!temImagem(f), `chiado não conta como imagem (cinza ${Math.round(f.cinza * 100)}%)`);
    await p.evaluate(() => document.querySelector('.tela').classList.remove('chiando'));
    await p.context().close();

    /* ---------- TV do site ---------- */
    secao('TV do site — a imagem aparece ao ligar e em cada caminho:');
    for (const [nome, era, contexto] of [['computador, anos 90', 'anos90', { viewport: { width: 1366, height: 768 } }],
      ['computador, anos 2000', 'anos2000', { viewport: { width: 1366, height: 768 } }], ['celular, anos 90', 'anos90', { ...devices['iPhone 13'] }],
      ['celular, anos 2000', 'anos2000', { ...devices['iPhone 13'] }]]) {
      p = await pagina(b, { contexto });
      await p.goto(URL + '#' + era); await p.waitForTimeout(1300);
      if (contexto.hasTouch) await p.tap('.botoeira [data-acao=liga]'); else await p.click('.botoeira [data-acao=liga]');
      await p.waitForTimeout(contexto.hasTouch ? 4900 : 800);   // celular: o selo do canal fica ~4 s no meio da tela
      await imagemAparece(p, `${nome}: ao ligar`);
      ok(p.erros.length === 0, `${nome}: nenhum erro`);
      await p.context().close();
    }
    p = await pagina(b);
    await p.goto(URL); await p.waitForTimeout(1300);
    await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(800);
    const passos = [
      ['trocar de canal (CH+)', async () => { await p.click('.botoeira [data-acao="canal+"]'); }],
      ['trocar de canal (CH−)', async () => { await p.click('.botoeira [data-acao="canal-"]'); }],
      ['ir para a TV a cabo', async () => { await p.click('.botoeira [data-acao=cabo]'); }],
      ['digitar 5 0 (Cartoon Network)', async () => { await p.keyboard.press('5'); await p.keyboard.press('0'); }],
      ['voltar para a TV aberta', async () => { await p.click('.botoeira [data-acao=cabo]'); }],
      ['modo Kids', async () => { await p.click('.dock [data-acao=modos]'); await p.click('#listaModos [data-modo=kids]'); }],
      ['modo Música', async () => { await p.click('.dock [data-acao=modos]'); await p.click('#listaModos [data-modo=musica]'); }],
      ['modo Clássico', async () => { await p.click('.dock [data-acao=modos]'); await p.click('#listaModos [data-modo=classico]'); }],
      ['modo Ao Vivo', async () => { await p.click('.dock [data-acao=modos]'); await p.click('#listaModos [data-modo=aovivo]'); }],
      ['escolher um canal no guia', async () => { await p.keyboard.press('g'); await p.click('#guiaLista li:nth-child(3) button'); }],
      ['trocar para a TV dos anos 2000', async () => { await p.click('#seletor [data-tv=anos2000]'); await p.waitForTimeout(1200); }],
      ['voltar para a TV dos anos 90', async () => { await p.click('#seletor [data-tv=anos90]'); await p.waitForTimeout(1200); }],
      ['desligar e ligar de novo', async () => { await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(300); await p.click('.botoeira [data-acao=liga]'); }],
      ['mudo e volume', async () => { await p.click('.botoeira [data-acao=mudo]'); await p.click('.botoeira [data-acao=mudo]'); await p.click('.botoeira [data-acao="vol+"]'); }],
      ['filtro desligado', async () => { await p.click('.dock [data-acao=filtro]'); }],
      ['filtro ligado', async () => { await p.click('.dock [data-acao=filtro]'); }]
    ];
    for (const [nome, fazer] of passos) { await fazer(); await p.waitForTimeout(800); await imagemAparece(p, nome); }
    await p.reload(); await p.waitForTimeout(1300);
    await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(800);
    await imagemAparece(p, 'depois de recarregar a página');
    await p.evaluate(() => document.querySelector('.tv').classList.add('cinema')); await p.waitForTimeout(400);
    await imagemAparece(p, 'tela cheia (modo cinema do iPhone)');
    await p.evaluate(() => document.querySelector('.tv').classList.remove('cinema'));
    ok(p.erros.length === 0, 'nenhum erro em todos esses passos' + (p.erros.length ? ': ' + p.erros.slice(0, 3).join(' | ') : ''));
    await p.context().close();

    p = await pagina(b, { antes: cfg({ bloqueiaSom: true, atrasoPronto: 2000 }), contexto: { ...devices['iPhone 13'] } });
    await p.goto(URL); await p.waitForTimeout(100);
    await p.tap('.botoeira [data-acao=liga]'); await p.waitForTimeout(9600);
    ok(await p.evaluate(() => !document.querySelector('.som-off').hidden), 'iPhone que só deixa começar sem som: aparece o aviso "Toque para ligar o som"');
    await imagemAparece(p, 'iPhone que só deixa começar sem som (abaixo do aviso)', [0.72, 0.2]);
    await p.tap('.botoeira [data-acao="canal+"]'); await p.waitForTimeout(4900);
    await imagemAparece(p, 'iPhone: depois do toque que liga o som');
    await p.context().close();

    p = await pagina(b, { antes: cfg({ duracao: 30, velocidade: 3, comecaEm: 22 }) });
    await p.goto(URL); await p.waitForTimeout(1300);
    await p.click('.botoeira [data-acao=liga]');
    await ate(p, () => __yt.cortes.length >= 2, null, 12000); await p.waitForTimeout(600);
    await imagemAparece(p, 'depois de duas trocas automáticas de programa');
    await p.context().close();

    /* ---------- Smart TV ---------- */
    for (const [nome, vp] of [['Smart TV Full HD', { width: 1920, height: 1080 }], ['Smart TV 4K', { width: 3840, height: 2160 }]]) {
      secao(`${nome} (/tv), usando só o controle da TV:`);
      p = await pagina(b, { contexto: { viewport: vp }, servidores: [mq.url] });
      await p.goto(URL + 'tv/'); await p.waitForTimeout(1500);
      const ini = await p.evaluate(() => ({ cartao: !document.querySelector('#parTV').hidden, rola: document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight + 1 }));
      ok(ini.cartao && !ini.rola, 'abre em tela cheia, sem barra de rolagem, com o cartão do código');
      await p.keyboard.press('Enter'); await p.waitForTimeout(900);
      await imagemAparece(p, 'OK liga a TV');
      await p.keyboard.press('ArrowUp'); await p.waitForTimeout(800); await imagemAparece(p, 'seta para cima (próximo canal)');
      await p.keyboard.press('ArrowDown'); await p.waitForTimeout(800); await imagemAparece(p, 'seta para baixo (canal anterior)');
      await p.keyboard.press('4'); await p.keyboard.press('0'); await p.waitForTimeout(800); await imagemAparece(p, 'números 4 0 (TV a cabo)');
      await tecla(p, 'ColorF0Red', 403); await p.waitForTimeout(1400); await imagemAparece(p, 'tecla vermelha (troca para a outra TV)');
      await tecla(p, 'ColorF1Green', 404); await p.waitForTimeout(300);
      ok(await p.evaluate(() => document.querySelector('#dlgModos').open), 'tecla verde abre os modos');
      await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); await p.waitForTimeout(900);
      await imagemAparece(p, 'escolher um modo com as setas e OK');
      await tecla(p, 'ColorF2Yellow', 405); await p.waitForTimeout(300);
      ok(await p.evaluate(() => document.querySelector('#dlgGuia').open), 'tecla amarela abre o guia');
      await tecla(p, 'XF86Back', 10009); await p.waitForTimeout(300);
      ok(await p.evaluate(() => !document.querySelector('#dlgGuia').open), 'tecla Voltar da TV Samsung fecha o guia');
      await tecla(p, 'ColorF2Yellow', 405); await p.waitForTimeout(200); await tecla(p, 'GoBack', 461); await p.waitForTimeout(300);
      ok(await p.evaluate(() => !document.querySelector('#dlgGuia').open), 'tecla Voltar da TV LG fecha o guia');
      await tecla(p, 'ColorF3Blue', 406); await p.waitForTimeout(300);
      ok(await p.evaluate(() => !document.querySelector('#parTV').hidden && !document.querySelector('#parTV').classList.contains('mini')), 'tecla azul mostra o código do celular grande');
      await tecla(p, 'XF86Back', 10009); await p.waitForTimeout(200);
      ok(await p.evaluate(() => document.querySelector('#parTV').hidden), 'tecla Voltar esconde o cartão do código');
      await p.mouse.move(200, 200); await p.waitForTimeout(3300);
      ok(await p.evaluate(() => document.body.classList.contains('sem-cursor')), 'a setinha do mouse some sozinha');
      await imagemAparece(p, 'continua passando no fim');
      ok(p.erros.length === 0, 'nenhum erro' + (p.erros.length ? ': ' + p.erros.slice(0, 3).join(' | ') : ''));
      await p.context().close();
    }

    /* ---------- controle no celular ---------- */
    secao('Controle no celular:');
    const tv = await pagina(b, { contexto: { viewport: { width: 1280, height: 720 } }, servidores: [mq.url] });
    await tv.goto(URL + 'tv/'); await ate(tv, () => /^\d{4}$/.test(document.querySelector('#tvCodigo').textContent.trim()), null, 15000);
    const cod = (await tv.textContent('#tvCodigo')).trim();
    const cel = await pagina(b, { contexto: { ...devices['iPhone 13'] }, servidores: [mq.url] });
    await cel.goto(URL + 'controle.html?c=' + cod);
    ok(await ate(cel, () => /desligada/.test(document.querySelector('#status').textContent), null, 15000), 'celular conecta pelo QR (código no endereço) e mostra "TV desligada"');
    await cel.tap('[data-acao=liga]'); await tv.waitForTimeout(1000);
    await imagemAparece(tv, '⏻ no celular liga a TV');
    ok(await ate(cel, () => /Canal \d/.test(document.querySelector('#status').textContent)), 'o celular mostra o canal que está passando');
    // todas as teclas do controle, numa ordem que deixa a TV como estava
    const teclas = ['canal+', 'canal-', 'vol+', 'vol-', 'mudo', 'mudo', 'info', 'ok', 'cabo', 'cabo', 'sleep', 'sleep', 'sleep', 'sleep', 'sleep',
      'modos', 'canal-', 'modos', 'guia', 'canal-', 'guia', 'trocartv', 'trocartv'];
    for (const t of teclas) { await cel.tap(`#controle [data-acao="${t}"]`); await tv.waitForTimeout(t === 'trocartv' ? 1300 : 260); }
    for (const d of '0123456789') { await cel.tap(`#controle [data-digito="${d}"]`); await tv.waitForTimeout(120); }
    await tv.waitForTimeout(1600);
    for (const m of ['classico', 'kids', 'musica', 'aovivo']) { await cel.tap(`#controle [data-modo="${m}"]`); await tv.waitForTimeout(500); }
    let e = await estado(tv);
    ok(e.tvs === 1 && e.iframes === 1 && e.janelas === 0 && e.ligada && e.s === 1, `todas as ${teclas.length + 14} teclas do celular apertadas: a TV continua ligada, tocando, sem janela presa`);
    await imagemAparece(tv, 'depois de todas as teclas');
    // segundo celular controlando a mesma TV
    const cel2 = await pagina(b, { contexto: { ...devices['Pixel 7'] }, servidores: [mq.url] });
    await cel2.goto(URL + 'controle.html?c=' + cod);
    await ate(cel2, () => /Canal|modo/.test(document.querySelector('#status').textContent), null, 15000);
    const antes = await tv.evaluate(() => __yt.loads.length);
    await cel2.tap('[data-acao="canal+"]'); await tv.waitForTimeout(500);
    await cel.tap('[data-acao="canal+"]'); await tv.waitForTimeout(500);
    ok(await tv.evaluate(() => __yt.loads.length) >= antes + 2, 'dois celulares controlando a mesma TV: os dois funcionam');
    // toques rápidos
    for (let k = 0; k < 20; k++) await cel.tap('[data-acao="canal+"]');
    await tv.waitForTimeout(2000);
    e = await estado(tv);
    ok(e.tvs === 1 && e.iframes === 1 && e.s === 1, '20 toques rápidos no CH+ do celular: a TV acompanha e continua tocando');
    await imagemAparece(tv, 'depois dos toques rápidos');
    // TV recarregada: o celular volta sozinho
    await tv.reload(); await tv.waitForTimeout(1500);
    ok(await ate(cel, () => /desligada|Canal/.test(document.querySelector('#status').textContent) && !document.querySelector('#dlgCodigo').open, null, 20000), 'a TV foi recarregada: o celular reconecta sozinho');
    await cel.tap('[data-acao=liga]'); await tv.waitForTimeout(1200);
    await imagemAparece(tv, 'depois de reconectar, ⏻ no celular liga a TV de novo');
    ok(tv.erros.length === 0 && cel.erros.length === 0 && cel2.erros.length === 0, 'nenhum erro na TV nem nos celulares' + ([...tv.erros, ...cel.erros, ...cel2.erros].length ? ': ' + [...tv.erros, ...cel.erros, ...cel2.erros].slice(0, 3).join(' | ') : ''));
    await tv.context().close(); await cel.context().close(); await cel2.context().close();
  } catch (err) { ok(false, 'erro inesperado: ' + err.message.split('\n')[0]); }
  finally { await b.close(); srv.close(); await mq.fechar(); fim(); }
})();
