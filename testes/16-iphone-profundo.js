// Teste 16: bateria profunda do iPhone (o que o Chrome do computador não faz e o Safari do iPhone faz):
// o player real herda a classe do elemento que substitui; no começo de cada vídeo o YouTube mostra o botão do meio
// por cima da imagem; o iPhone pausa vídeo com som sem toque; internet de celular demora e engasga.
const { servidor, navegador, pagina, placar, devices } = require('./util');
const { ok, secao, fim } = placar('IPHONE PROFUNDO');
const PORTA = 8796, URL = `http://localhost:${PORTA}/`;
const IPHONE = { ...devices['iPhone 13'] };
const cfg = (c) => `window.__ytConfig = ${JSON.stringify(c)};`;
const ate = async (p, fn, arg, ms = 10000) => { try { await p.waitForFunction(fn, arg, { timeout: ms }); return true; } catch (e) { return false; } };

// foto do meio da tela: imagem do vídeo = degradê colorido; botão do YouTube por cima = cinza; chiado = cinza; preto = escuro
async function foto(p, faixa, colunas) {
  const [y0, alt] = faixa || [0.3, 0.4], [x0, larg] = colunas || [0.22, 0.56];
  const r = await p.evaluate(([y0, alt, x0, larg]) => { const t = document.querySelector('.tela').getBoundingClientRect(); return { x: t.left + t.width * x0, y: t.top + t.height * y0, width: t.width * larg, height: t.height * alt }; }, [y0, alt, x0, larg]);
  const png = (await p.screenshot({ clip: r })).toString('base64');
  return p.evaluate(async (b64) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data; let br = 0, cor = 0, cinza = 0, c777 = 0, n = 0;
    for (let i = 0; i < d.length; i += 16) { const R = d[i], G = d[i + 1], B = d[i + 2]; br += (R + G + B) / 3; const k = (Math.abs(R - G) + Math.abs(G - B)) / 2; cor += k; if (k < 12) cinza++; if (Math.abs(R - 119) < 14 && Math.abs(G - 119) < 14 && Math.abs(B - 119) < 14) c777++; n++; }
    return { brilho: Math.round(br / n), cor: Math.round(cor / n), cinza: +(cinza / n).toFixed(2), cinza777: +(c777 / n).toFixed(3) };
  }, png);
}
const fotoMeio = (p) => foto(p, [0.36, 0.28], [0.4, 0.2]);   // o centro da tela, onde o YouTube põe o "‖"
const imagem = (f) => f.brilho > 35 && f.cor > 25 && f.cinza < 0.5;
const estado = (p) => p.evaluate(() => { const t = document.querySelector('.tela');
  return { s: window.__player ? __player.getPlayerState() : null, mudo: !!(window.__yt && __yt.muted), aviso: !document.querySelector('.som-off').hidden,
    semSinal: t.classList.contains('precisa-toque'), chiando: t.classList.contains('chiando'), fraco: t.classList.contains('sinal-fraco'), pausado: t.classList.contains('pausado') }; });

(async () => {
  const srv = await servidor(PORTA); const b = await navegador();
  try {
    /* ---------- o player de verdade herda a classe ---------- */
    secao('O encaixe vale para o player como o YouTube de verdade cria (com a classe do elemento antigo):');
    let p = await pagina(b, { contexto: IPHONE });
    await p.goto(URL); await p.waitForTimeout(1300);
    await p.tap('.botoeira [data-acao=liga]'); await p.waitForTimeout(800);
    const g = await p.evaluate(() => { const f = document.querySelector('.tela > iframe'), t = document.querySelector('.tela');
      return { classe: f.className, fh: f.getBoundingClientRect().height, th: t.getBoundingClientRect().height, top: f.getBoundingClientRect().top - t.getBoundingClientRect().top }; });
    ok(g.classe === 'ponto-player' && g.fh > g.th + 100 && g.top < -40, `o player (classe "${g.classe}") fica maior que a tela, com a faixa do YouTube fora (altura ${Math.round(g.fh)} para uma tela de ${Math.round(g.th)}, começando ${Math.round(-g.top)} px acima)`);
    await p.context().close();

    /* ---------- botão do meio no começo de cada vídeo ---------- */
    secao('O "‖" do YouTube no meio da imagem nos primeiros segundos (celular), como no vídeo gravado no iPhone:');
    p = await pagina(b, { contexto: IPHONE, antes: cfg({ controlesNoComeco: 4000 }) });
    await p.goto(URL); await p.waitForTimeout(1300);
    await p.tap('.botoeira [data-acao=liga]');
    await ate(p, () => window.__player && __player.getPlayerState() === 1);
    await p.waitForTimeout(250);
    let lado = await foto(p, [0.35, 0.3], [0.03, 0.14]), meio = await fotoMeio(p), e0 = await estado(p);
    ok(!e0.chiando && imagem(lado) && !e0.mudo, 'a imagem aparece JUNTO com o som, assim que o vídeo começa (sem chiado depois)');
    ok(meio.cinza777 < 0.03 && await p.evaluate(() => document.querySelector('.tela').classList.contains('com-selo')), `o meio fica coberto pelo selo do canal (o "‖" não aparece: ${Math.round(meio.cinza777 * 100)}% cinza)`);
    let vazou = 0;
    for (let t = 0; t < 3600; t += 400) { await p.waitForTimeout(400); if ((await fotoMeio(p)).cinza777 >= 0.03) vazou++; }
    ok(vazou === 0, 'em nenhum momento dos 4 s o "‖" aparece');
    await p.waitForTimeout(800);
    let f = await foto(p);
    ok(imagem(f) && !(await p.evaluate(() => document.querySelector('.tela').classList.contains('com-selo'))), `depois o selo some e a imagem fica limpa (brilho ${f.brilho}, cor ${f.cor}, cinza ${Math.round(f.cinza * 100)}%)`);
    let falhas = [];
    for (let k = 0; k < 8; k++) {
      await p.tap('.botoeira [data-acao="canal+"]');
      await ate(p, (n) => __yt.loads.length > n && __player.getPlayerState() === 1, await p.evaluate(() => __yt.loads.length - 1));
      await p.waitForTimeout(200);
      const l = await foto(p, [0.35, 0.3], [0.03, 0.14]), m = await fotoMeio(p);
      const largSelo = await p.evaluate(() => document.querySelector('.selo').getBoundingClientRect().width / document.querySelector('.tela').getBoundingClientRect().width);
      if (largSelo > 0.62) falhas.push(k + `: selo largo demais (${Math.round(largSelo * 100)}% da tela)`);
      if (!imagem(l)) falhas.push(k + `: sem imagem do lado (${JSON.stringify(l)} · tela "${await p.evaluate(() => document.querySelector('.tela').className)}" · ${await p.evaluate(() => (__yt.loads.at(-1) || {}).videoId)})`);
      if (m.cinza777 >= 0.03) falhas.push(k + ': "‖" à mostra');
      await p.waitForTimeout(k % 2 ? 4400 : 900);      // às vezes troca de novo antes do selo sumir
    }
    ok(!falhas.length, '8 trocas de canal: imagem junto com o som e o "‖" sempre coberto' + (falhas.length ? ' → ' + falhas.join(', ') : ''));
    ok(p.erros.length === 0, 'nenhum erro');
    await p.context().close();

    p = await pagina(b, { antes: cfg({ controlesNoComeco: 2200 }) });   // computador: o YouTube não põe botão no meio
    await p.goto(URL); await p.waitForTimeout(1300);
    await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(700);
    ok(!(await estado(p)).chiando && !(await p.evaluate(() => document.querySelector('.tela').classList.contains('com-selo'))), 'no computador a imagem aparece na hora, sem selo (lá o YouTube não põe o "‖")');
    await p.context().close();

    p = await pagina(b, { contexto: IPHONE, antes: cfg({ controlesNoComeco: 2200, duracao: 40, velocidade: 2, comecaEm: 25 }) });
    await p.goto(URL); await p.waitForTimeout(1300);
    await p.tap('.botoeira [data-acao=liga]');
    await ate(p, () => __yt.cortes.length >= 1);
    await p.waitForTimeout(700);
    const t1 = await p.evaluate(() => { const t = document.querySelector('.tela'); return t.classList.contains('corte') || t.classList.contains('chiando'); });
    ok(t1 || await p.evaluate(() => document.querySelector('.tela').classList.contains('com-selo')), 'troca automática de programa no celular: corte para o preto e o selo cobre o "‖" do próximo');
    await p.waitForTimeout(4600);
    ok(imagem(await foto(p)), 'e depois o próximo programa aparece limpo');
    await p.context().close();

    /* ---------- internet de celular ---------- */
    secao('Internet de celular (demora para começar):');
    p = await pagina(b, { contexto: IPHONE, antes: cfg({ demoraCarregar: 3200 }) });
    await p.goto(URL); await p.waitForTimeout(1300);
    await p.tap('.botoeira [data-acao=liga]'); await p.waitForTimeout(3600 + 4700);
    let e = await estado(p);
    ok(e.s === 1 && !e.mudo && !e.aviso, 'vídeo que demora 3 s para começar: começa COM som (não confunde com bloqueio de som)');
    ok(imagem(await foto(p)), 'e a imagem aparece');
    await p.context().close();

    p = await pagina(b, { contexto: IPHONE });
    await p.goto(URL); await p.waitForTimeout(1300);
    await p.tap('.botoeira [data-acao=liga]'); await p.waitForTimeout(3300);
    let piscou = 0;
    for (let k = 0; k < 6; k++) { await p.evaluate(() => __player._engasgar(700)); await p.waitForTimeout(300); if ((await estado(p)).fraco) piscou++; await p.waitForTimeout(700); }
    ok(piscou === 0, '6 engasgos curtos (0,7 s, comuns no 4G): o "sinal fraco" não pisca');
    await p.evaluate(() => __player._engasgar(2600)); await p.waitForTimeout(1900);
    ok((await estado(p)).fraco, 'engasgo longo (mais de 1,5 s): aparece "sinal fraco"');
    await p.waitForTimeout(1200);
    ok(!(await estado(p)).fraco, 'e some quando volta');
    await p.context().close();

    /* ---------- iPhone pausa vídeo com som ---------- */
    secao('iPhone pausa o vídeo que tenta tocar com som (sem toque liberando):');
    p = await pagina(b, { contexto: IPHONE, antes: cfg({ pausaSemSom: true, atrasoPronto: 2000 }) });
    await p.goto(URL); await p.waitForTimeout(100);
    await p.tap('.botoeira [data-acao=liga]');
    await ate(p, () => window.__player && __player.getPlayerState() === 1 && __yt.muted, null, 12000);
    await p.waitForTimeout(3000);
    e = await estado(p);
    ok(e.s === 1 && e.mudo && !e.semSinal && !e.pausado, 'em vez de "sem sinal", continua passando SEM som');
    ok(e.aviso, 'com o aviso "Toque para ligar o som"');
    ok(imagem(await foto(p, [0.72, 0.2])), 'e a imagem aparece');
    await p.tap('.botoeira [data-acao="vol+"]'); await p.waitForTimeout(500);
    e = await estado(p);
    ok(!e.mudo && !e.aviso && e.s === 1, 'um toque em qualquer botão liga o som');
    await p.tap('.botoeira [data-acao="canal+"]'); await p.waitForTimeout(3400);
    e = await estado(p);
    ok(e.s === 1 && !e.mudo, 'e o canal seguinte já toca com som');
    ok(p.erros.length === 0, 'nenhum erro');
    await p.context().close();

    secao('iPhone que fica pausando e voltando (ciclo):');
    p = await pagina(b, { contexto: IPHONE, antes: cfg({ cicloPausa: true, atrasoPronto: 2000 }) });
    await p.goto(URL); await p.waitForTimeout(100);
    await p.tap('.botoeira [data-acao=liga]');
    await ate(p, () => window.__player && __player.getPlayerState() === 1 && __yt.muted, null, 12000);
    await p.waitForTimeout(3200);
    e = await estado(p);
    const plays = await p.evaluate(() => __yt.plays);
    ok(e.s === 1 && e.mudo && !e.semSinal && plays < 10, `sai do ciclo: continua passando sem som, com o aviso (${plays} tentativas de play)`);
    await p.context().close();

    /* ---------- maratona no celular ---------- */
    secao('Maratona no celular: 30 trocas de canal e de faixa:');
    p = await pagina(b, { contexto: IPHONE, antes: cfg({ controlesNoComeco: 1500 }) });
    await p.goto(URL); await p.waitForTimeout(1300);
    await p.tap('.botoeira [data-acao=liga]'); await p.waitForTimeout(3000);
    let sem = 0, mudos = 0;
    const toques = ['.botoeira [data-acao="canal+"]', '.botoeira [data-acao="canal-"]', '.botoeira [data-acao=cabo]'];
    for (let k = 0; k < 30; k++) {
      await p.tap(toques[k % 3]); await p.waitForTimeout(k % 5 === 4 ? 4800 : 250);
      if (k % 5 === 4) { const ff = await foto(p); if (!imagem(ff)) sem++; if ((await estado(p)).mudo) mudos++; }
    }
    ok(sem === 0, 'a cada 5 trocas, esperando o selo sumir: a imagem aparece limpa em todas');
    ok(mudos === 0, 'e o som nunca some sozinho');
    ok(p.erros.length === 0, 'nenhum erro');
    await p.context().close();
  } catch (err) { ok(false, 'erro inesperado: ' + err.message.split('\n')[0]); }
  finally { await b.close(); srv.close(); fim(); }
})();
