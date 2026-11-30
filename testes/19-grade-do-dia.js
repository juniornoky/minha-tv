// Teste 19: grade do dia (modo Ao Vivo) — o programa certo no dia e na hora certos, com um ano sorteado por dia
// Parte 1 (sem navegador): a grade montada com o catálogo e o grades.js de verdade, em 21 dias seguidos.
// Parte 2 (no navegador): guia com a grade do dia e o ano, letreiro com o ano, emissora fora do ar.
const fs = require('fs'), vm = require('vm'), path = require('path');
const { servidor, navegador, pagina, placar, RAIZ } = require('./util');
const { ok, secao, fim } = placar('GRADE DO DIA');
const PORTA = 8805, URL = `http://localhost:${PORTA}/`;
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(RAIZ, 'catalogo.js'), 'utf8') + fs.readFileSync(path.join(RAIZ, 'grades.js'), 'utf8'), ctx);
const CFG = ctx.window.MINHA_TV, GR = ctx.window.MINHA_TV_GRADES;
const G = require(path.join(RAIZ, 'grade.js'));
const corteFim = (d) => (d <= 25 ? 0.6 : d <= 90 ? 3 : d <= 300 ? 10 : 20);
const util = (d) => Math.max(1, Math.round(d - corteFim(d)));
// os canais como o site monta (duração útil = até o corte antes do fim)
const canaisDe = (tv) => tv.canais.map((c) => ({ num: c.num, nome: c.nome, cabo: !!c.cabo, videos: c.videos.map((v) => Object.assign({}, v, v.d ? { d: util(v.d) } : {})) }));
const opc = { grades: GR };
const dia0 = new Date('2026-12-07T12:00:00').getTime();   // uma segunda-feira

(async () => {
  try {
    secao('O ano sorteado do dia:');
    for (const tv of CFG.tvs) {
      const g = GR[tv.id];
      const anos = []; for (let k = 0; k < 21; k++) anos.push(G.anoDoDia(tv.id, dia0 + k * 864e5, opc));
      ok(anos.every((a) => a >= g.anos[0] && a <= g.anos[1]), `${tv.rotulo}: todo dia o ano fica entre ${g.anos[0]} e ${g.anos[1]} (${anos.slice(0, 7).join(', ')}…)`);
      ok(new Set(anos).size >= 4, `${tv.rotulo}: o ano muda de um dia para o outro (${new Set(anos).size} anos diferentes em 21 dias)`);
      ok(G.anoDoDia(tv.id, dia0 + 3600e3, opc) === G.anoDoDia(tv.id, dia0 + 8 * 3600e3, opc), `${tv.rotulo}: o dia inteiro fica no mesmo ano (igual em todo aparelho)`);
      const d = new Date(dia0); d.setHours(2, 0, 0, 0);
      ok(G.anoDoDia(tv.id, d.getTime(), opc) === G.anoDoDia(tv.id, d.getTime() - 864e5 + 22 * 3600e3 - 2 * 3600e3, opc), `${tv.rotulo}: a madrugada (2h) ainda é o dia anterior (o dia da TV começa às 6h)`);
    }

    secao('A grade de cada canal, em 21 dias (todos os dias da semana, vários anos):');
    for (const tv of CFG.tvs) {
      const canais = canaisDe(tv);
      let probs = [], horarios = 0, conferidos = 0, foraOk = 0, semGrade = [];
      for (const c of canais) {
        if (!G.temGrade(tv.id, c, opc)) { if (!c.cabo) semGrade.push(c.num); continue; }
        for (let k = 0; k < 21; k++) {
          const t = dia0 + k * 864e5;
          const gd = G.gradeDoDia(tv.id, c, t, opc);
          if (!gd) { if (!G.programacao(tv.id, c, t, opc)) probs.push(`${c.num} dia ${k}: nada passa`); continue; }   // nenhum programa da grade tem vídeo nesse dia: usa a programação antiga
          // a linha do tempo: cada item começa onde o anterior acabou (nada cortado, nenhum buraco)
          const d0 = new Date(t); d0.setHours(6, 0, 0, 0);
          let antes = null;
          for (let m = 0; m < 24 * 60; m += 7) {
            const q = d0.getTime() + m * 60e3 + 13e3;
            const p = G.programacao(tv.id, c, q, opc);
            if (!p) { probs.push(`${c.num} ${new Date(q).toTimeString().slice(0, 5)}: nada`); break; }
            if (!p.foraDoAr && !(p.inicio >= 0 && p.resta > 0 && p.video)) { probs.push(`${c.num} ${new Date(q).toTimeString().slice(0, 5)}: posição errada`); break; }
            // ainda dentro do mesmo item: tem que ser o mesmo vídeo, andando junto com o relógio
            if (antes && !antes.foraDoAr && (q - antes.q) / 1000 < antes.resta - 1 && (p.foraDoAr || p.video.id !== antes.video.id || Math.abs((q - antes.q) / 1000 - (p.inicio - antes.inicio)) > 2)) probs.push(`${c.num} ${new Date(q).toTimeString().slice(0, 5)}: trocou no meio de um vídeo`);
            antes = Object.assign({ q }, p);
          }
          // cada horário da grade: naquele momento passa aquele programa
          gd.slots.forEach((s, i) => {
            horarios++;
            const meio = s.ini + Math.min(60e3, (s.fim - s.ini) / 2);
            const p = G.programacao(tv.id, c, meio, opc);
            if (s.foraDoAr) { if (p.foraDoAr) foraOk++; else probs.push(`${c.num} ${s.hora}: devia estar fora do ar`); return; }
            if (!p || p.programa !== s.programa) probs.push(`${c.num} ${s.hora}: esperava ${s.programa}, passou ${p && p.programa}`);
            else conferidos++;
            if (i && Math.abs(s.ini - gd.slots[i - 1].fim) > 1000) probs.push(`${c.num} ${s.hora}: buraco entre horários`);
          });
        }
      }
      ok(!semGrade.length, `${tv.rotulo}: todos os canais abertos têm grade` + (semGrade.length ? ' (faltam ' + semGrade.join(', ') + ')' : ''));
      ok(!probs.length, `${tv.rotulo}: ${horarios} horários conferidos, cada um passa o programa da grade e nada é cortado no meio` + (probs.length ? ' → ' + [...new Set(probs)].slice(0, 4).join(' | ') : ''));
      ok(conferidos > 0, `${tv.rotulo}: ${conferidos} programas no horário, ${foraOk} encerramentos de programação`);
    }

    secao('Horários conhecidos (quando o programa tem vídeo):');
    const acha = (tvId, num, diaSemana, hora, ano) => {
      const tv = CFG.tvs.find((t) => t.id === tvId), c = canaisDe(tv).find((x) => x.num === num);
      for (let k = 0; k < 400; k++) {
        const d = new Date(dia0 + k * 864e5); d.setHours(...hora.split(':').map(Number), 0, 0);
        if (d.getDay() !== diaSemana) continue;
        if (ano && G.anoDoDia(tvId, d.getTime(), opc) !== ano) continue;
        return G.programacao(tvId, c, d.getTime() + 5 * 60e3, opc);
      }
      return null;
    };
    // o programa precisa de um episódio de verdade (3 min ou mais); só abertura não ocupa o horário
    const temVideo = (tvId, num, p) => CFG.tvs.find((t) => t.id === tvId).canais.find((c) => c.num === num).videos.some((v) => v.p === p && !v.intervalo && util(v.d || 0) >= 180);
    for (const [tvId, num, dia, hora, ano, esperado] of [
      ['anos90', '05', 1, '20:10', 1995, 'Jornal Nacional'], ['anos90', '05', 0, '18:00', null, 'Domingão do Faustão'],
      ['anos90', '05', 3, '08:30', 1995, 'TV Colosso'], ['anos90', '05', 3, '08:30', 1991, 'Xou da Xuxa'],
      ['anos90', '04', 0, '12:00', 1996, 'Domingo Legal'], ['anos90', '04', 2, '23:40', null, 'Jô Soares Onze e Meia'],
      ['anos2000', '05', 0, '19:00', null, 'Domingão do Faustão'], ['anos2000', '04', 2, '20:20', 2001, 'Show do Milhão'],
      ['anos2000', '09', 0, '19:00', 2005, 'Pânico na TV'], ['anos2000', '13', 1, '22:30', 2009, 'CQC']]) {
      if (!temVideo(tvId, num, esperado)) { ok(true, `${esperado}: (sem vídeo no catálogo, horário pulado)`); continue; }
      const p = acha(tvId, num, dia, hora, ano);
      ok(p && p.programa === esperado, `${tvId} canal ${num}, ${['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'][dia]} ${hora}${ano ? ' em ' + ano : ''}: ${esperado}` + (p && p.programa !== esperado ? ` (passou ${p.programa})` : ''));
    }

    secao('Emissora fora do ar de madrugada:');
    for (const tv of CFG.tvs) {
      const c = canaisDe(tv).find((x) => x.num === '02');
      const d = new Date(dia0); d.setDate(d.getDate() + 1); d.setHours(2, 30, 0, 0);
      const p = G.programacao(tv.id, c, d.getTime(), opc);
      const volta = p && p.volta ? new Date(p.volta) : null;
      ok(p && p.foraDoAr && volta && volta.getHours() >= 6 && volta.getHours() <= 9, `${tv.rotulo} · TV Cultura às 2h30: fora do ar, volta às ${volta ? volta.toTimeString().slice(0, 5) : '?'}`);
    }

    secao('No navegador:');
    const srv = await servidor(PORTA); const b = await navegador();
    try {
      const p = await pagina(b, { horaReal: true });   // horaReal: o relógio deste teste é o do clock.install
      await p.clock.install({ time: new Date('2026-12-07T20:10:00') });
      await p.goto(URL); await p.waitForTimeout(500);
      await p.click('.botoeira [data-acao=liga]'); await p.clock.runFor(2000);
      await p.keyboard.press('g'); await p.clock.runFor(400);
      const g = await p.evaluate(() => ({ per: document.querySelector('#guiaPeriodo').textContent, dia: document.querySelector('#guiaDia').innerText, oculto: document.querySelector('#guiaDia').hidden, linhas: document.querySelectorAll('#guiaDia span').length }));
      ok(/hoje esta TV está em 19\d\d/.test(g.per), 'o guia diz em que ano a TV está hoje (' + (g.per.match(/em (\d{4})/) || [])[1] + ')');
      ok(!g.oculto && g.linhas >= 2 && /\d\d:\d\d/.test(g.dia), `o guia mostra a grade do dia do canal, com os horários (${g.linhas} horários)`);
      await p.evaluate(() => { const bs = [...document.querySelectorAll('#guiaLista [data-canal]')]; bs[bs.length - 1].focus(); });
      const g2 = await p.evaluate(() => document.querySelector('#guiaDia').innerText);
      ok(g2 !== g.dia, 'escolhendo outro canal no guia, aparece a grade daquele canal');
      await p.keyboard.press('Escape');
      const ano = await p.evaluate(() => document.querySelector('.osd-nome').textContent);   // o letreiro de quando sintonizou
      ok(/· 19\d\d$/.test(ano.trim()), `o letreiro do canal mostra o ano da grade (“${ano.trim()}”)`);
      ok(!p.erros.length, 'nenhum erro de JavaScript' + (p.erros.length ? ' → ' + p.erros.slice(0, 2).join(' | ') : ''));
      await p.context().close();

      const q = await pagina(b, { horaReal: true, antes: `localStorage.setItem('minhatv:estado:anos90', JSON.stringify({ modo: 'aovivo', canal: 0 }));` });
      await q.clock.install({ time: new Date('2026-12-08T02:30:00') });
      await q.goto(URL); await q.waitForTimeout(500);
      await q.click('.botoeira [data-acao=liga]'); await q.clock.runFor(2500);
      const f = await q.evaluate(() => ({ fora: document.querySelector('.tela').classList.contains('fora-do-ar'), msg: document.querySelector('.osd-msg').innerText, canal: document.querySelector('.osd-canal').textContent }));
      ok(f.fora && /FORA DO AR/.test(f.msg) && /volta às 0\dh/.test(f.msg), `canal 02 às 2h30: barras coloridas e “${f.msg.replace(/\s+/g, ' ').trim()}”`);
      await q.click('.botoeira [data-acao="canal+"]'); await q.clock.runFor(1500);
      const outro = await q.evaluate(() => document.querySelector('.tela').classList.contains('fora-do-ar'));
      await q.click('.botoeira [data-acao="canal-"]'); await q.clock.runFor(1500);
      ok(await q.evaluate(() => document.querySelector('.tela').classList.contains('fora-do-ar')), 'trocar de canal e voltar: continua fora do ar' + (outro ? '' : ' (e o canal ao lado estava no ar)'));
      await q.clock.setSystemTime(new Date('2026-12-08T09:00:00')); await q.clock.runFor(17000);
      ok(await q.evaluate(() => !document.querySelector('.tela').classList.contains('fora-do-ar') && window.__player && __player.getPlayerState() === 1), 'de manhã a programação volta sozinha');
      ok(!q.erros.length, 'nenhum erro de JavaScript' + (q.erros.length ? ' → ' + q.erros.slice(0, 2).join(' | ') : ''));
      await q.context().close();
    } finally { await b.close(); srv.close(); }
  } catch (e) {
    ok(false, 'erro inesperado: ' + (e && e.stack || e));
  } finally { fim(); }
})();
