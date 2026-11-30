// Teste 8: resistência (sessão longa, virada de hora, internet lenta, catálogo gigante, textos estranhos, links)
const { servidor, navegador, pagina, placar } = require('./util');
const { ok, secao, fim } = placar('RESISTÊNCIA');
const PORTA = 8776, URL = `http://localhost:${PORTA}/`;
const LIGA = '[data-acao=liga]';
const semErros = (p, onde) => ok(!p.erros.length, onde + ': nenhum erro de JavaScript' + (p.erros.length ? ' → ' + [...new Set(p.erros)].slice(0, 3).join(' | ') : ''));
// confere, dentro da página, se o vídeo carregado respeita a grade daquela hora
const confereGrade = (p, tv, num) => p.evaluate(([tv, num]) => {
  const canal = window.MINHA_TV.tvs.find((t) => t.id === tv).canais.find((c) => c.num === num);
  const id = (__yt.loads.at(-1) || {}).videoId; const v = canal.videos.find((x) => x.id === id);
  if (!v) return 'vídeo de fora do canal: ' + id;
  const agora = Date.now(), H = new Date(agora).getHours(), dia = Grade.diaTV(agora).dia;
  if (Grade.temGrade(tv, canal)) {   // canal com grade do dia: o programa tem que ser o do horário (ou o vizinho, na virada)
    const gd = Grade.gradeDoDia(tv, canal, agora); if (!gd || v.intervalo || !v.p) return '';
    const k = gd.slots.findIndex((s) => s.ini <= agora && agora < s.fim);
    const ok = [k - 1, k, k + 1].some((j) => gd.slots[j] && gd.slots[j].programa === v.p);
    return ok ? '' : `fora da grade: "${v.t}" às ${H}h de ${dia} (grade: ${k >= 0 ? gd.slots[k].programa : '?'})`;
  }
  const certos = canal.videos.filter((x) => !x.intervalo && (x.h || x.dias) && Grade.casaDia(x.dias, dia) && Grade.casaHora(x, H));
  if (certos.length && !v.intervalo && !certos.includes(v)) return `fora do horário: "${v.t}" às ${H}h de ${dia}`;
  return '';
}, [tv, num]);

(async () => {
  const srv = await servidor(PORTA); const b = await navegador();
  try {
    secao('Sessão longa (TV ligada por 30 horas de relógio, 400 programas):');
    let p = await pagina(b, { horaReal: true });
    await p.clock.install({ time: new Date('2026-11-23T07:00:00') });
    await p.goto(URL + '#anos90'); await p.waitForTimeout(300);
    await p.click(LIGA); await p.waitForTimeout(600);
    await p.keyboard.press('0'); await p.keyboard.press('5'); await p.waitForTimeout(400);
    const nos0 = await p.evaluate(() => document.getElementsByTagName('*').length);
    let foraDaGrade = [], duplas = 0;
    for (let i = 0; i < 400; i++) {
      const antes = await p.evaluate(() => __yt.loads.length);
      await p.evaluate(() => __player._fim()); await p.waitForTimeout(140);
      if (await p.evaluate(() => __yt.loads.length) !== antes + 1) duplas++;
      const r = await confereGrade(p, 'anos90', '05'); if (r) foraDaGrade.push(r);
      if (i % 5 === 4) await p.clock.fastForward('00:22:00'); // ~4,5 horas a cada 60 programas
    }
    ok(!duplas, `cada fim de vídeo carrega exatamente 1 vídeo novo (${duplas} problemas)`);
    ok(!foraDaGrade.length, 'em 30 horas de grade, nada passou fora do horário' + (foraDaGrade.length ? ': ' + foraDaGrade.slice(0, 3).join(' | ') : ''));
    const nos1 = await p.evaluate(() => document.getElementsByTagName('*').length);
    ok(Math.abs(nos1 - nos0) < 20, `página não acumula lixo (elementos: ${nos0} → ${nos1})`);
    const cdpMem = await p.context().newCDPSession(p);
    const mem = Math.round((await cdpMem.send('Runtime.getHeapUsage')).usedSize / 1048576);
    ok(mem < 40, `memória depois da sessão longa: ${mem} MB`);
    semErros(p, 'sessão longa');

    secao('Virada de hora no meio de um programa:');
    p = await pagina(b, { horaReal: true });
    await p.clock.install({ time: new Date('2026-11-23T11:59:30') });
    await p.goto(URL + '#anos90'); await p.click(LIGA); await p.waitForTimeout(500);
    await p.keyboard.press('0'); await p.keyboard.press('5'); await p.waitForTimeout(400);
    await p.clock.fastForward('00:01:00'); await p.evaluate(() => __player._fim()); await p.waitForTimeout(300);
    ok(!(await confereGrade(p, 'anos90', '05')), 'ao meio-dia, o próximo programa já segue a grade da tarde');
    await p.clock.setFixedTime(new Date('2026-11-24T04:59:50')); await p.evaluate(() => __player._fim()); await p.waitForTimeout(300);
    await p.clock.setFixedTime(new Date('2026-11-24T05:00:10')); await p.evaluate(() => __player._fim()); await p.waitForTimeout(300);
    ok(!(await confereGrade(p, 'anos90', '05')), 'às 5h (virada do dia da TV) a grade troca certinho');
    semErros(p, 'virada de hora');

    secao('Internet lenta de celular:');
    for (const [nome, kbps, lat, limite] of [['3G bom', 1600, 150, 2500], ['3G ruim', 400, 400, 6000]]) {
      p = await pagina(b);
      const cdp = await p.context().newCDPSession(p);
      await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: lat, downloadThroughput: kbps * 128, uploadThroughput: kbps * 64 });
      const t0 = Date.now(); await p.goto(URL, { waitUntil: 'load' }); const ms = Date.now() - t0;
      ok(ms < limite && await p.locator('.tv').count() === 1, `${nome}: site pronto em ${(ms / 1000).toFixed(1)} s`);
    }

    secao('Catálogo gigante (6.000 vídeos seus):');
    p = await pagina(b, { antes: `if (!sessionStorage.getItem('feito')) { sessionStorage.setItem('feito', '1');
      const ab = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'; const id = (n) => Array.from({ length: 11 }, (_, i) => ab[(n * 7 + i * 13 + (n >> i)) % 64]).join('');
      const add = { anos90: {} }; ['02','04','05','07','09','11','13','32'].forEach((num, k) => { add.anos90[num] = Array.from({ length: 750 }, (_, i) => ({ id: id(k * 1000 + i), t: 'Vídeo ' + i, h: String(i % 24).padStart(2, '0') + '-' + String((i % 24) + 1).padStart(2, '0') })); });
      localStorage.setItem('minhatv:extras', JSON.stringify({ adicionados: add, escondidos: [] })); }` });
    let t0 = Date.now(); await p.goto(URL + '#anos90'); await p.waitForSelector('.tv'); const abrir = Date.now() - t0;
    ok(abrir < 2500, `abre em ${abrir} ms`);
    await p.click(LIGA); await p.waitForTimeout(500);
    t0 = Date.now(); await p.keyboard.press('g'); await p.waitForSelector('#dlgGuia[open]'); const guia = Date.now() - t0; await p.keyboard.press('Escape');
    ok(guia < 1500, `guia com 6.000 vídeos abre em ${guia} ms`);
    t0 = Date.now(); for (let i = 0; i < 8; i++) { await p.click('[data-acao="canal+"] >> nth=0'); } await p.waitForTimeout(200); const troca = Date.now() - t0;
    ok(troca < 3000, `8 trocas de canal em ${troca} ms`);
    t0 = Date.now(); await p.click('[data-acao=painel] >> nth=0'); await p.waitForSelector('#pLista li'); const painel = Date.now() - t0;
    ok(painel < 2000, `lista com 750 vídeos no painel abre em ${painel} ms`);
    semErros(p, 'catálogo gigante');

    secao('Textos estranhos:');
    p = await pagina(b);
    await p.goto(URL + '#anos90'); await p.click('[data-acao=painel] >> nth=0'); await p.selectOption('#pCanal', '05');
    const estranhos = ['📺🎉 Programa com emoji 👾', 'برنامج عربي مع نص من اليمين لليسار', 'M'.repeat(140), 'Linha 1\nLinha 2\ttab'];
    for (const [i, t] of estranhos.entries()) { await p.fill('#pLinks', 'https://youtu.be/Teste' + String(i).padStart(5, '0')); await p.fill('#pTitulo', t); await p.click('#pAdd'); await p.waitForTimeout(150); }
    await p.selectOption('#pDe', ''); await p.keyboard.press('Escape');
    const larg = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    ok(larg[0] <= larg[1], 'títulos longos não alargam a página');
    await p.click(LIGA); await p.waitForTimeout(400);
    for (let i = 0; i < 30; i++) { await p.evaluate(() => __player._fim()); await p.waitForTimeout(60); }
    await p.keyboard.press('i'); await p.waitForTimeout(200);
    const osd = await p.evaluate(() => { const t = document.querySelector('.tela').getBoundingClientRect(); const i = document.querySelector('.osd-info').getBoundingClientRect(); return i.right <= t.right + 1 && i.left >= t.left - 1; });
    ok(osd, 'letreiro do programa nunca sai da tela da TV');
    semErros(p, 'textos estranhos');

    secao('Links e segurança:');
    const links = await p.evaluate(() => [...document.querySelectorAll('a[target=_blank]')].map((a) => a.rel));
    ok(links.every((r) => /noopener/.test(r)), `links que abrem em outra aba são seguros (${links.length} links)`);
    ok(await p.evaluate(() => ![...document.querySelectorAll('*')].some((e) => [...e.attributes].some((a) => /^on/i.test(a.name)))), 'nenhum código solto em atributos do HTML (onclick etc.)');
    ok(await p.evaluate(() => typeof window.ACOES === 'undefined' && typeof window.est === 'undefined'), 'o funcionamento interno não fica exposto na página');
  } catch (e) { ok(false, 'o teste parou: ' + e.message.split('\n')[0]); }
  await b.close(); srv.close(); fim();
})();
