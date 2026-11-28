// Teste 13: estabilidade — botões repetidos, todos os botões em todos os estados, "teste do macaco"
// (centenas de toques aleatórios), memória do navegador bloqueada ou cheia e toques rápidos seguidos.
const { servidor, navegador, pagina, placar } = require('./util');
const { ok, secao, fim } = placar('ESTABILIDADE');
const PORTA = 8786, URL = `http://localhost:${PORTA}/`;
const cfg = (c) => `window.__ytConfig = ${JSON.stringify(c)};`;

// sorteio com semente: o mesmo teste sempre faz a mesma sequência (dá para repetir um erro)
function sorteador(semente) {
  let a = semente >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// os controles visíveis (fora das janelas), agrupados pela função
const repetidos = (p, dentro) => p.evaluate((dentro) => {
  const raiz = dentro ? document.querySelector(dentro) : document;
  const els = [...raiz.querySelectorAll('button, a[href], [role=button], [tabindex]:not([tabindex="-1"])')]
    .filter((e) => (dentro || !e.closest('dialog')) && e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden');
  const funcao = (e) => e.dataset.acao || (e.dataset.digito && 'digito ' + e.dataset.digito) || (e.dataset.modo && 'modo ' + e.dataset.modo)
    || (e.dataset.tv && 'tv ' + e.dataset.tv) || (e.dataset.faixa && 'faixa ' + e.dataset.faixa) || (e.dataset.canal && 'canal ' + e.dataset.canal)
    || (e.dataset.esconder && 'esconder ' + e.dataset.esconder) || (e.dataset.apagar && 'apagar ' + e.dataset.apagar)   // um por vídeo da lista
    || (e.id && '#' + e.id) || (e.getAttribute('href') && 'link ' + e.getAttribute('href')) || e.className || e.textContent.trim();
  const conta = {}; els.forEach((e) => { const f = funcao(e); conta[f] = (conta[f] || 0) + 1; });
  const semNome = els.filter((e) => !(e.getAttribute('aria-label') || e.textContent.trim() || e.getAttribute('title'))).length;
  return { total: els.length, rep: Object.entries(conta).filter(([, n]) => n > 1).map(([f, n]) => `${f} (${n}x)`), semNome };
}, dentro || null);

// coisas que nunca podem acontecer, em qualquer momento
const invariantes = (p) => p.evaluate(() => {
  const era = document.body.dataset.era;
  const tv = window.MINHA_TV.tvs.find((t) => t.id === era);
  const est = JSON.parse(localStorage.getItem('minhatv:estado:' + era) || 'null');
  const lista = est && (est.modo === 'kids' || est.modo === 'musica');
  const c = est && tv.canais[est.canal];
  const bt = document.querySelector('.botoeira [data-acao=cabo]');
  return {
    tvs: document.querySelectorAll('.tv').length,
    iframes: document.querySelectorAll('iframe').length,
    janelas: document.querySelectorAll('dialog[open]').length,
    estOk: !est || (Number.isInteger(est.canal) && est.canal >= 0 && est.canal < tv.canais.length && est.volume >= 0 && est.volume <= 100 &&
      ['classico', 'aovivo', 'kids', 'musica'].includes(est.modo) && !!est.ultimo && typeof est.ultimo === 'object'),
    caboOk: !est || !c || bt.getAttribute('aria-pressed') === String(!!c.cabo && !lista),
    giroOk: /deg/.test(getComputedStyle(document.querySelector('[data-knob=canal] .ponteiro')).getPropertyValue('--giro') || 'deg')
  };
});
const tudoCerto = (i) => i.tvs === 1 && i.iframes <= 1 && i.janelas <= 1 && i.estOk && i.caboOk && i.giroOk;

(async () => {
  const srv = await servidor(PORTA); const b = await navegador();
  try {
    /* ---------- botões repetidos ---------- */
    secao('Nenhum botão repetido (dois botões com a mesma função na tela):');
    let p = await pagina(b);
    await p.goto(URL + '#anos90'); await p.waitForTimeout(600);
    const estados = [
      ['site, TV desligada', async () => {}],
      ['site, TV ligada', async () => { await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(600); }],
      ['site, TV a cabo', async () => { await p.click('.botoeira [data-acao=cabo]'); await p.waitForTimeout(400); }],
      ['site, modo Kids', async () => { await p.click('.dock [data-acao=modos]'); await p.click('#listaModos [data-modo=kids]'); await p.waitForTimeout(400); }],
      ['site, TV dos anos 2000', async () => { await p.click('#seletor [data-tv=anos2000]'); await p.waitForTimeout(800); }]
    ];
    for (const [nome, preparar] of estados) {
      await preparar();
      const r = await repetidos(p);
      ok(!r.rep.length, `${nome}: ${r.total} controles, nenhum repetido` + (r.rep.length ? ' → REPETIDOS: ' + r.rep.join(', ') : ''));
      ok(r.semNome === 0, `${nome}: todo botão tem nome (para leitor de tela)`);
    }
    for (const [nome, abrir, sel] of [['guia', 'g', '#dlgGuia'], ['menu de modos', 'o', '#dlgModos'], ['meus vídeos', 'v', '#dlgPainel'], ['celular', null, '#dlgCelular'], ['ajuda', null, '#dlgAjuda']]) {
      if (abrir) await p.keyboard.press(abrir); else await p.click(`.dock [data-acao=${nome === 'celular' ? 'celular' : 'ajuda'}]`);
      await p.waitForTimeout(300);
      const r = await repetidos(p, sel);
      ok(!r.rep.length && r.semNome === 0, `janela ${nome}: ${r.total} controles, nenhum repetido` + (r.rep.length ? ' → REPETIDOS: ' + r.rep.join(', ') : ''));
      await p.keyboard.press('Escape'); await p.waitForTimeout(150);
    }
    ok(p.erros.length === 0, 'nenhum erro no console');
    await p.context().close();
    for (const [nome, url] of [['modo TV (/tv)', 'index.html?modo=tv'], ['controle do celular', 'controle.html']]) {
      p = await pagina(b);
      await p.goto(URL + url); await p.waitForTimeout(600);
      if (url === 'controle.html') await p.keyboard.press('Escape');
      const r = await repetidos(p);
      ok(!r.rep.length && r.semNome === 0, `${nome}: ${r.total} controles, nenhum repetido` + (r.rep.length ? ' → REPETIDOS: ' + r.rep.join(', ') : ''));
      await p.context().close();
    }

    /* ---------- todos os botões, em todos os estados ---------- */
    secao('Todos os botões funcionam em todos os estados:');
    p = await pagina(b);
    await p.goto(URL + '#anos90'); await p.waitForTimeout(800);
    const lista = await p.evaluate(() => [...document.querySelectorAll('.botoeira button, .dock button, #seletor button')].map((e) => {
      const q = e.closest('.botoeira') ? '.botoeira' : e.closest('.dock') ? '.dock' : '#seletor';
      return e.dataset.acao ? `${q} [data-acao="${e.dataset.acao}"]` : `${q} [data-tv="${e.dataset.tv}"]`;
    }));
    let apertos = 0;
    for (const [nome, preparar] of [['desligada', async () => {}], ['ligada', async () => { await p.click('.botoeira [data-acao=liga]'); }], ['no cabo', async () => { await p.click('.botoeira [data-acao=cabo]'); }], ['no Kids', async () => { await p.keyboard.press('o'); await p.click('#listaModos [data-modo=kids]'); }]]) {
      await preparar(); await p.waitForTimeout(400);
      for (const sel of lista) {
        if (sel.includes('"tela"')) continue; // tela cheia de verdade não existe no navegador de teste
        const ligadaAntes = await p.locator('.tv.ligada').count();
        await p.click(sel); apertos++; await p.waitForTimeout(80);
        if (await p.evaluate(() => !!document.querySelector('dialog[open]'))) { await p.keyboard.press('Escape'); await p.waitForTimeout(80); }
        if (sel.includes('"liga"')) { await p.waitForTimeout(150); if ((await p.locator('.tv.ligada').count()) !== ligadaAntes) { await p.click(sel); await p.waitForTimeout(150); } } // volta como estava
        if (sel.includes('data-tv')) await p.waitForTimeout(300);
      }
      const i = await invariantes(p);
      ok(tudoCerto(i), `TV ${nome}: ${lista.length - 1} botões apertados, tudo continua certo`);
    }
    ok(p.erros.length === 0, `${apertos} apertos sem nenhum erro` + (p.erros.length ? ': ' + p.erros.slice(0, 3).join(' | ') : ''));
    await p.context().close();

    /* ---------- teste do macaco ---------- */
    for (const [nome, conf, semente] of [['computador', {}, 20261128], ['iPhone (só começa sem som)', { bloqueiaSom: true }, 777]]) {
      secao(`Teste do macaco: 400 toques e teclas aleatórios (${nome}):`);
      p = await pagina(b, { antes: cfg(conf) });
      await p.goto(URL); await p.waitForTimeout(1300);
      const r = sorteador(semente);
      const pega = (l) => l[Math.floor(r() * l.length)];
      const botoes = ['.botoeira [data-acao=liga]', '.botoeira [data-acao="canal+"]', '.botoeira [data-acao="canal-"]', '.botoeira [data-acao=cabo]',
        '.botoeira [data-acao="vol+"]', '.botoeira [data-acao="vol-"]', '.botoeira [data-acao=mudo]', '.dock [data-acao=guia]', '.dock [data-acao=modos]',
        '.dock [data-acao=filtro]', '#seletor [data-tv=anos90]', '#seletor [data-tv=anos2000]', '.dock [data-acao=painel]', '.dock [data-acao=ajuda]'];
      const teclas = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'a', 'g', 'o', 's', 'm', 'f', 't', 'i', '0', '1', '4', '5', '7', '9', 'Escape'];
      let ruins = 0, primeiroRuim = '';
      for (let k = 0; k < 400; k++) {
        const janela = await p.evaluate(() => { const d = document.querySelector('dialog[open]'); return d ? d.id : ''; });
        try {
          if (janela === 'dlgGuia' && r() < 0.5) await p.click(pega(['#guiaAbas [data-faixa=aberta]', '#guiaAbas [data-faixa=cabo]', '#guiaLista li:first-child button', '#guiaLista li:last-child button']), { timeout: 2000 });
          else if (janela === 'dlgModos' && r() < 0.5) await p.click(pega(['#listaModos [data-modo=classico]', '#listaModos [data-modo=aovivo]', '#listaModos [data-modo=kids]', '#listaModos [data-modo=musica]']), { timeout: 2000 });
          else if (janela) await p.keyboard.press(pega(['Escape', 'ArrowUp', 'ArrowDown', 'Escape']));
          else if (r() < 0.55) await p.click(pega(botoes), { timeout: 2000 });
          else await p.keyboard.press(pega(teclas));
        } catch (e) { /* botão escondido naquele instante: o macaco tenta outro */ }
        await p.waitForTimeout(r() < 0.2 ? 250 : 25);
        if (k % 50 === 49) {
          const i = await invariantes(p);
          if (!tudoCerto(i)) { ruins++; if (!primeiroRuim) primeiroRuim = `toque ${k + 1}: ` + JSON.stringify(i); }
        }
      }
      ok(!ruins, 'a cada 50 toques: 1 TV só, no máximo 1 player, memória válida, botão CABO certo' + (primeiroRuim ? ' → ' + primeiroRuim : ''));
      ok(p.erros.length === 0, 'nenhum erro de JavaScript' + (p.erros.length ? ': ' + p.erros.slice(0, 3).join(' | ') : ''));
      // depois da bagunça, a TV continua funcionando normal
      await p.keyboard.press('Escape'); await p.waitForTimeout(100);
      if (await p.locator('.tv.ligada').count() === 0) await p.click('.botoeira [data-acao=liga]');
      await p.keyboard.press('0'); await p.keyboard.press('5'); await p.waitForTimeout(conf.bloqueiaSom ? 3300 : 800);
      const fimEst = await p.evaluate(() => ({ s: window.__player ? __player.getPlayerState() : null, toque: document.querySelector('.tela').classList.contains('precisa-toque') }));
      ok(fimEst.s === 1 && !fimEst.toque, 'depois de tudo, digitar 0 5 ainda sintoniza e o vídeo começa sozinho');
      await p.context().close();
    }

    /* ---------- memória do navegador ---------- */
    secao('Memória do navegador bloqueada ou cheia:');
    for (const [nome, script] of [
      ['bloqueada (navegação privada antiga)', `Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('negado', 'SecurityError'); } });`],
      ['cheia', `Storage.prototype.setItem = function () { throw new DOMException('cheia', 'QuotaExceededError'); };`]
    ]) {
      p = await pagina(b, { antes: script });
      await p.goto(URL); await p.waitForTimeout(1000);
      await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(600);
      await p.click('.botoeira [data-acao=cabo]'); await p.waitForTimeout(300);
      await p.keyboard.press('g'); await p.waitForTimeout(200); await p.keyboard.press('Escape');
      await p.click('#seletor [data-tv=anos2000]'); await p.waitForTimeout(900);
      const s = await p.evaluate(() => ({ s: window.__player ? __player.getPlayerState() : null, tv: document.querySelectorAll('.tv2000.ligada').length }));
      ok(s.s === 1 && s.tv === 1 && p.erros.length === 0, `memória ${nome}: liga, CABO, guia e troca de TV funcionam, sem erro` + (p.erros.length ? ': ' + p.erros.join(' | ') : ''));
      await p.context().close();
    }

    /* ---------- toques rápidos ---------- */
    secao('Toques rápidos seguidos:');
    p = await pagina(b);
    await p.goto(URL + '#anos90'); await p.waitForTimeout(1300);
    await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(500);
    for (let k = 0; k < 41; k++) await p.click('.botoeira [data-acao=cabo]', { delay: 0 });
    await p.waitForTimeout(500);
    let i = await invariantes(p);
    ok(tudoCerto(i) && await p.getAttribute('.botoeira [data-acao=cabo]', 'aria-pressed') === 'true', 'CABO 41 vezes seguidas: termina na TV a cabo, tudo certo');
    for (let k = 0; k < 21; k++) await p.click('.botoeira [data-acao=liga]', { delay: 0 });
    await p.waitForTimeout(700);
    i = await invariantes(p);
    ok(tudoCerto(i) && await p.locator('.tv.ligada').count() === 0, '⏻ 21 vezes seguidas: termina desligada, 1 player só');
    await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(400);
    for (let k = 0; k < 15; k++) await p.click(`#seletor [data-tv=${k % 2 ? 'anos90' : 'anos2000'}]`, { delay: 0 });
    await p.waitForTimeout(2500);
    i = await invariantes(p);
    const tocando = await p.evaluate(() => window.__player && __player.getPlayerState() === 1);
    ok(tudoCerto(i) && tocando && await p.locator('.tv2000.ligada').count() === 1, 'trocar de TV 15 vezes seguidas: fica a TV dos 2000, ligada e tocando');
    const r2 = sorteador(42);
    for (let k = 0; k < 40; k++) await p.keyboard.press(String(Math.floor(r2() * 10)));
    await p.waitForTimeout(1800);
    i = await invariantes(p);
    ok(tudoCerto(i), '40 números digitados sem parar: nada quebra');
    for (let k = 0; k < 60; k++) await p.keyboard.press(k % 3 ? 'ArrowUp' : 'ArrowDown');
    await p.waitForTimeout(600);
    i = await invariantes(p);
    ok(tudoCerto(i) && await p.evaluate(() => __player.getPlayerState() === 1), '60 trocas de canal seguidas: continua tocando');
    ok(p.erros.length === 0, 'nenhum erro de JavaScript' + (p.erros.length ? ': ' + p.erros.slice(0, 3).join(' | ') : ''));
    await p.context().close();
  } catch (err) { ok(false, 'erro inesperado: ' + err.message.split('\n')[0]); }
  finally { await b.close(); srv.close(); fim(); }
})();
