// Teste 18: "o programa corta no meio e começa outro" (Anos 90 e 2000)
// Um programa só pode trocar sozinho perto do FIM dele. Este grupo procura tudo que pode cortar no meio:
// a programação rodando rápido por horas, anúncio do YouTube no meio do vídeo (o player passa a informar a
// duração do anúncio), falha de internet no meio, um "acabou" falso do player, o aparelho pausando o vídeo
// no Ao Vivo, e durações erradas guardadas no aparelho bagunçando a grade.
const { servidor, navegador, pagina, placar } = require('./util');
const { ok, secao, fim } = placar('CORTES NO MEIO');
const PORTA = 8801, URL = `http://localhost:${PORTA}/`;
const corteFim = (d) => (d <= 25 ? 0.6 : d <= 90 ? 3 : d <= 300 ? 10 : 20);
const ate = async (p, fn, arg, ms = 6000) => { try { await p.waitForFunction(fn, arg, { timeout: ms }); return true; } catch (e) { return false; } };
const semErros = (p, onde) => ok(!p.erros.length, onde + ': nenhum erro de JavaScript' + (p.erros.length ? ' → ' + [...new Set(p.erros)].slice(0, 3).join(' | ') : ''));

(async () => {
  const srv = await servidor(PORTA); const b = await navegador();
  const abrir = async (era, modo, yt, extra = '') => {
    const p = await pagina(b, { antes: `window.__ytConfig = ${JSON.stringify(yt || {})};
      if (!sessionStorage.getItem('pronto')) { sessionStorage.setItem('pronto', 1); localStorage.setItem('minhatv:estado:${era}', JSON.stringify({ modo: '${modo}' })); }
      ${extra}` });
    await p.goto(URL + '#' + era); await p.waitForTimeout(300);
    await p.click('.botoeira [data-acao=liga]');
    await ate(p, () => window.__player && __player.getPlayerState() === 1, null, 8000);
    return p;
  };
  const idAgora = (p) => p.evaluate(() => (__yt.loads.at(-1) || {}).videoId);
  const tocando = (p) => p.evaluate(() => __player.getPlayerState() === 1);

  try {
    secao('Programação rodando rápido (o vídeo anda 150× mais rápido): toda troca sozinha é no fim do programa');
    for (const era of ['anos90', 'anos2000']) {
      for (const modo of ['aovivo', 'classico']) {
        const p = await abrir(era, modo, { velocidade: modo === 'aovivo' ? 500 : 150 });   // programas longos: no Ao Vivo, mais rápido
        const meio = [];
        let trocas = 0;
        for (let c = 0; c < 4; c++) {
          await p.evaluate(() => { __yt.cortes = []; });
          await p.waitForTimeout(8000);
          const cs = await p.evaluate(() => __yt.cortes);
          trocas += cs.length;
          cs.forEach((x) => { if (x.t < x.d - corteFim(x.d) - 1) meio.push(`${x.id} em ${Math.round(x.t)}s de ${x.d}s`); });
          await p.click('.botoeira [data-acao="canal+"]'); await p.waitForTimeout(500);
        }
        ok(trocas >= 2 && !meio.length, `${era} · ${modo}: ${trocas} trocas de programa, nenhuma no meio` + (meio.length ? ' → ' + meio.slice(0, 3).join(' | ') : ''));
        semErros(p, `${era} · ${modo}`);
        await p.context().close();
      }
    }

    secao('Anúncio do YouTube no meio do programa (o player informa a duração do anúncio por alguns segundos):');
    const variantes = [
      ['tempo do programa com a duração do anúncio (pior caso)', { modo: 'misto', depois: 15 }],
      ['tempo e duração do anúncio', { depois: 15 }],
      ['anúncio com outro id de vídeo', { outroId: true, depois: 15 }],
      ['fim do anúncio dispara "acabou"', { fimEvento: true, depois: 15 }],
      ['anúncio logo no começo, antes do programa', { fimEvento: true, depois: 0 }]
    ];
    for (const era of ['anos90', 'anos2000']) {
      for (const [nome, v] of variantes) {
        const p = await abrir(era, 'classico', { velocidade: 10, comecaFr: 0.38, anuncio: Object.assign({ dur: 15 }, v) });
        const id0 = await idAgora(p);
        await ate(p, () => __yt.anuncios >= 1, null, 8000);
        await p.waitForTimeout(3500);   // o anúncio (1,5 s) acaba e o programa volta
        const r = await p.evaluate((id) => ({ ads: __yt.anuncios, cortes: __yt.cortes, id: (__yt.loads.at(-1) || {}).videoId, s: __player.getPlayerState(), dur: JSON.parse(localStorage.getItem('minhatv:duracoes') || '{}')[id] }), id0);
        // programa curto pode acabar de verdade logo depois do anúncio: aí a troca é no fim dele (vale)
        const meio = r.cortes.filter((x) => x.t < x.d - corteFim(x.d) - 1);
        ok(r.ads >= 1 && !meio.length && (r.cortes.length ? r.cortes[0].id === id0 : r.id === id0 && r.s === 1), `${era} · ${nome}: o programa continua depois do anúncio (não corta)` + (meio.length ? ` → cortou em ${Math.round(meio[0].t)} s de ${meio[0].d} s` : ''));
        ok(!(r.dur > 0 && r.dur < 60), `${era} · ${nome}: não guarda a duração do anúncio como se fosse a do programa`);
        semErros(p, `${era} · ${nome}`);
        await p.context().close();
      }
    }

    secao('Falha no meio do programa:');
    for (const era of ['anos90', 'anos2000']) {
      for (const codigo of [5, 2]) {
        const p = await abrir(era, 'classico', { comecaFr: 0.5 });
        await p.waitForTimeout(1500);
        const id0 = await idAgora(p); const t0 = await p.evaluate(() => __player.getCurrentTime());
        await p.evaluate((c) => __player._erroNoMeio(c), codigo);
        await p.waitForTimeout(3500);
        const l = await p.evaluate(() => __yt.loads.at(-1));
        ok(l.videoId === id0 && Math.abs((l.startSeconds || 0) - t0) <= 4 && await tocando(p), `${era} · erro ${codigo} (internet, player): volta o MESMO programa de onde parou (${Math.round(t0)} s), não pula para outro`);
        semErros(p, `${era} · erro ${codigo}`);
        await p.context().close();
      }
      const p = await abrir(era, 'classico', { comecaFr: 0.5 });
      await p.waitForTimeout(1500);
      const id0 = await idAgora(p);
      await p.evaluate(() => __player._erroNoMeio(150)); await p.waitForTimeout(2500);
      ok(await idAgora(p) !== id0, `${era} · erro 150 (vídeo bloqueado de vez): aí sim passa para outro programa`);
      await p.context().close();
    }

    secao('"Acabou" falso do player no meio do vídeo:');
    for (const era of ['anos90', 'anos2000']) {
      const p = await abrir(era, 'classico', { comecaFr: 0.5 });
      await p.waitForTimeout(1500);
      const id0 = await idAgora(p);
      await p.evaluate(() => __player._fimNoMeio()); await p.waitForTimeout(3500);
      ok(await idAgora(p) === id0 && await tocando(p), `${era}: "acabou" no meio do programa → continua o mesmo programa`);
      await p.evaluate(() => __player._fim()); await p.waitForTimeout(1500);
      ok(await idAgora(p) !== id0, `${era}: quando acaba de verdade (no fim), entra o próximo`);
      semErros(p, era);
      await p.context().close();
    }

    secao('Ao Vivo: o aparelho pausou o vídeo por mais de 4 s (tela apagou, outro app):');
    for (const era of ['anos90', 'anos2000']) {
      const p = await abrir(era, 'aovivo', {}, `{ let v = 'visible'; Object.defineProperty(document, 'visibilityState', { get: () => v, configurable: true }); window.__vis = (x) => { v = x; document.dispatchEvent(new Event('visibilitychange')); }; }`);
      await p.waitForTimeout(1500);
      const id0 = await idAgora(p); const n0 = await p.evaluate(() => __yt.loads.length);
      const resta = await p.evaluate(() => __player.getDuration() - __player.getCurrentTime());
      await p.evaluate(() => { __vis('hidden'); __player.pauseVideo(); });
      await p.waitForTimeout(5000);
      await p.evaluate(() => __vis('visible'));
      await p.waitForTimeout(250);
      const r = await p.evaluate((n0) => ({ id: (__yt.loads.at(-1) || {}).videoId, novos: __yt.loads.length - n0, canal: document.querySelector('.osd-canal').classList.contains('mostra'), chiado: document.querySelector('.tv').classList.contains('chiando') || getComputedStyle(document.querySelector('.chiado')).opacity > 0.5 }), n0);
      await p.waitForTimeout(800);
      if (resta > 30) {
        ok(r.id === id0 && r.novos <= 1 && await tocando(p), `${era}: o mesmo programa ainda está no ar → continua nele, só pula para onde a transmissão está`);
        ok(!r.canal, `${era}: sem cara de troca de canal (sem o número do canal na tela)`);
      } else ok(true, `${era}: (programa acabando, a troca é esperada)`);
      semErros(p, era);
      await p.context().close();
    }

    secao('Durações erradas guardadas no aparelho (de um anúncio antigo) não bagunçam a grade:');
    {
      const ruim = await (async () => { const t = await pagina(b); await t.goto(URL); const ids = await t.evaluate(() => window.MINHA_TV.tvs.flatMap((tv) => tv.canais.slice(0, 4).flatMap((c) => c.videos.map((v) => [v.id, v.d])))); await t.context().close(); return ids; })();
      const lixo = JSON.stringify(Object.fromEntries(ruim.map(([id, d], i) => [id, i % 2 ? 15 : d + 1])));
      const a = await pagina(b, { antes: `if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', 1); localStorage.setItem('minhatv:duracoes', '${lixo}'); }` });
      await a.goto(URL); await a.waitForTimeout(400);
      const sobrou = await a.evaluate((ids) => { const m = JSON.parse(localStorage.getItem('minhatv:duracoes') || '{}'); return ids.filter(([id]) => id in m).length; }, ruim);
      ok(sobrou === 0, `durações velhas dos vídeos do catálogo são apagadas ao abrir (sobraram ${sobrou})`);
      const limpo = await pagina(b); await limpo.goto(URL); await limpo.waitForTimeout(400);
      const guia = async (p) => { await p.keyboard.press('g'); await p.waitForTimeout(300); return p.evaluate(() => [...document.querySelectorAll('#guiaLista li, #guiaLista button')].map((x) => x.innerText.replace(/\s+/g, ' ').replace(/\d+%|\d+ ?min\S*/g, '')).join('|')); };
      const g1 = await guia(a), g2 = await guia(limpo);
      ok(g1.length > 50 && g1 === g2, 'o guia mostra a mesma programação que num aparelho novo (TV e celular passam a mesma coisa na mesma hora)');
      await a.context().close(); await limpo.context().close();
    }
  } catch (e) {
    ok(false, 'erro inesperado: ' + (e && e.stack || e));
  } finally {
    await b.close(); srv.close();
    fim();
  }
})();
