// Teste 5: tamanhos de tela (celular pequeno até TV grande, em pé e deitado)
const path = require('path'), fs = require('fs');
const { servidor, navegador, pagina, placar } = require('./util');
const { ok, secao, fim } = placar('TELAS');
const PORTA = 8773, URL = `http://localhost:${PORTA}/`;
const SAIDA = process.env.SAIDA || path.join(__dirname, 'telas');
const TELAS = [
  ['celular pequeno (iPhone SE)', 320, 568, true], ['Android comum', 360, 740, true], ['iPhone 13', 390, 844, true],
  ['celular deitado', 844, 390, true], ['tablet em pé', 768, 1024, true], ['tablet deitado', 1024, 768, true],
  ['notebook', 1366, 768, false], ['monitor Full HD', 1920, 1080, false], ['TV / monitor 4K reduzido', 2560, 1440, false]
];
(async () => {
  fs.mkdirSync(SAIDA, { recursive: true });
  const srv = await servidor(PORTA); const b = await navegador();
  try {
    for (const [nome, w, h, toque] of TELAS) {
      secao(`${nome} (${w}×${h}):`);
      for (const era of ['anos90', 'anos2000']) {
        const p = await pagina(b, { contexto: { viewport: { width: w, height: h }, hasTouch: toque, isMobile: toque && w < 900 } });
        await p.goto(URL + '#' + era); await p.waitForTimeout(500);
        await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(600);
        const m = await p.evaluate(() => {
          const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height, b: b.bottom, r: b.right }; };
          const ctl = [...document.querySelectorAll('.botoeira button, .seletor button, .dock button')].map((e) => e.getBoundingClientRect()).filter((c) => c.width); // escondidos não contam
          return { larguraDoc: document.documentElement.scrollWidth, alturaDoc: document.documentElement.scrollHeight, tv: r('.tv'), corpo: r('.corpo'), tela: r('.tela'),
            controle: r('.botoeira'), dock: r('.dock'), cv: r('.conversor'), seletor: r('.seletor'), boCabo: !!document.querySelector('.bo-cabo').offsetParent, menorBotao: Math.min(...ctl.map((c) => Math.min(c.width, c.height))) };
        });
        const tag = `${era === 'anos90' ? 'TV 90' : 'TV 2000'}`;
        ok(m.larguraDoc <= w, `${tag}: nada vaza para o lado (${m.larguraDoc}px)`);
        ok(m.corpo.x >= 0 && m.corpo.r <= w, `${tag}: TV inteira cabe na largura`);
        ok(m.tela.w >= Math.min(170, w * 0.45), `${tag}: tela da TV com tamanho usável (${Math.round(m.tela.w)}×${Math.round(m.tela.h)}px)`);
        const minimo = !toque ? 30 : w < 360 ? 32 : 38;
        ok(m.menorBotao >= minimo, `${tag}: botões fáceis de ${toque ? 'tocar' : 'clicar'} (menor: ${Math.round(m.menorBotao)}px)`);
        ok(m.controle.x >= 0 && m.controle.r <= w, `${tag}: botões da TV inteiros na largura`);
        ok(m.dock.x >= 0 && m.dock.r <= w, `${tag}: barra de atalhos inteira na largura`);
        const cvLivre = m.cv.y >= m.seletor.b || m.cv.x >= m.seletor.r || m.cv.r <= m.seletor.x;
        ok(m.cv.x >= 0 && m.cv.r <= w && m.cv.y >= 0 && m.cv.h >= 24 && cvLivre, `${tag}: conversor da TV a cabo visível, sem encostar no seletor (${Math.round(m.cv.w)}×${Math.round(m.cv.h)}px)`);
        ok(m.boCabo || w < 350, `${tag}: ${m.boCabo ? 'botão CABO na botoeira' : 'tela estreita: CABO pelo conversor em cima da TV'}`);
        const rolar = m.alturaDoc - h;
        ok(rolar <= h * 0.6, `${tag}: ${rolar > 0 ? 'precisa rolar ' + rolar + 'px para ver tudo' : 'tudo cabe sem rolar'}`);
        await p.screenshot({ path: path.join(SAIDA, `${w}x${h}-${era}.png`) });
        // menu de modos e guia cabem na tela
        await p.click('.dock [data-acao=modos]'); await p.waitForTimeout(200);
        const dm = await p.evaluate(() => { const d = document.querySelector('#dlgModos').getBoundingClientRect(); return { w: d.width, h: d.height, x: d.x, y: d.y, rola: document.querySelector('#dlgModos').scrollHeight > document.querySelector('#dlgModos').clientHeight + 2 }; });
        ok(dm.x >= 0 && dm.x + dm.w <= w && dm.y >= 0 && dm.y + dm.h <= h + 1, `${tag}: menu de modos cabe na tela${dm.rola ? ' (com rolagem dentro)' : ''}`);
        await p.keyboard.press('Escape'); await p.keyboard.press('g'); await p.waitForTimeout(200);
        const dg = await p.evaluate(() => { const d = document.querySelector('#dlgGuia').getBoundingClientRect(); const a = document.querySelector('#guiaAbas').getBoundingClientRect(); return { w: d.width, x: d.x, r: d.right, ax: a.x, ar: a.right, ah: a.height }; });
        ok(dg.x >= 0 && dg.r <= w && dg.ax >= dg.x && dg.ar <= dg.r && dg.ah >= 40, `${tag}: guia (com as abas TV aberta / TV a cabo) cabe na largura`);
        await p.keyboard.press('Escape');
        ok(!p.erros.length, `${tag}: nenhum erro de JavaScript` + (p.erros.length ? ': ' + p.erros.join(' | ') : ''));
        await p.context().close();
      }
    }
    secao('Controle no celular (controle.html):');
    for (const [nome, w, h] of TELAS.filter((t) => t[3] && t[1] < 800)) {
      const p = await pagina(b, { contexto: { viewport: { width: w, height: h }, hasTouch: true, isMobile: true } });
      await p.goto(URL + 'controle.html'); await p.waitForTimeout(500); await p.keyboard.press('Escape'); await p.waitForTimeout(150);
      const m = await p.evaluate(() => { const c = document.querySelector('#controle').getBoundingClientRect(); const ks = [...document.querySelectorAll('#controle button')].map((e) => e.getBoundingClientRect()).filter((r) => r.width);
        return { larg: document.documentElement.scrollWidth, alto: document.documentElement.scrollHeight, c: { l: c.left, r: c.right, b: c.bottom }, menor: Math.min(...ks.map((k) => Math.min(k.width, k.height))) }; });
      ok(m.larg <= w && m.c.l >= 0 && m.c.r <= w, `${nome}: controle inteiro na largura`);
      ok(m.alto <= h + 4 || (w < 360 && m.alto <= h * 1.35), `${nome}: ${m.alto <= h + 4 ? 'controle cabe na tela sem rolar' : 'tela pequena: rola só um pouco'} (${m.alto}px de ${h}px)`);
      ok(m.menor >= (w < 360 ? 24 : 28), `${nome}: teclas com tamanho de dedo (menor: ${Math.round(m.menor)}px)`);
      await p.screenshot({ path: path.join(SAIDA, `controle-${w}x${h}.png`) });
      ok(!p.erros.length, `${nome}: nenhum erro de JavaScript` + (p.erros.length ? ': ' + p.erros.join(' | ') : ''));
      await p.context().close();
    }
    console.log('  fotos de cada tela em: ' + SAIDA);
  } catch (e) { ok(false, 'o teste parou: ' + e.message.split('\n')[0]); }
  await b.close(); srv.close(); fim();
})();
