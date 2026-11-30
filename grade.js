/*
  GRADE "AO VIVO"
  ---------------
  A programação depende só do relógio: quem ligar a TV no mesmo minuto vê
  o mesmo programa, no mesmo ponto.

  - O "dia da TV" vai das 05:00 às 04:59 (a madrugada de sábado ainda é sexta à noite).
  - A cada hora, o canal monta a lista do que pode passar: os programas daquele dia
    e horário (campos "dias" e "h"), com um intervalo comercial entre um e outro.
  - Horas seguidas com a mesma lista formam um bloco; dentro do bloco a ordem é sorteada
    com uma semente fixa (TV + canal + dia + início do bloco), por isso é sempre igual.
*/
(function (raiz) {
  'use strict';
  var DIAS = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB'];
  var INICIO_DIA = 5;
  // Duração usada enquanto o site ainda não sabe o tamanho real do vídeo.
  var PADRAO_SEG = 180;

  function dataCurta(ms) {
    var d = new Date(ms);
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  function diaTV(agora) {
    var base = new Date(agora);
    if (base.getHours() < INICIO_DIA) base.setDate(base.getDate() - 1);
    base.setHours(INICIO_DIA, 0, 0, 0);
    return { inicio: base.getTime(), dia: DIAS[base.getDay()], data: dataCurta(base.getTime()) };
  }

  function partes(regra) {
    return String(regra).toUpperCase().replace(/MANHÃ/g, 'MANHA').split(/[|,;\s]+/).filter(Boolean);
  }

  function casaDia(regra, dia) {
    if (!regra || String(regra).toUpperCase() === 'TODOS') return true;
    return partes(regra).some(function (p) {
      return p === 'TODOS' || p === dia ||
        (p === 'SEMANA' && dia !== 'SAB' && dia !== 'DOM') ||
        (p === 'FDS' && (dia === 'SAB' || dia === 'DOM')) ||
        (p === 'SEG_A_SAB' && dia !== 'DOM');
    });
  }

  function periodoDaHora(H) { return H >= 5 && H < 12 ? 'MANHA' : H >= 12 && H < 18 ? 'TARDE' : 'NOITE'; }

  function casaPeriodo(regra, per) {
    if (!regra || String(regra).toUpperCase() === 'TODOS') return true;
    return partes(regra).indexOf(per) !== -1;
  }

  // "08-12,23-01" -> [[8,12],[23,1]]
  function faixas(txt) {
    return String(txt || '').split(',').map(function (f) {
      var m = f.trim().match(/^(\d{1,2})\s*-\s*(\d{1,2})$/);
      return m ? [Number(m[1]) % 24, Number(m[2]) % 24] : null;
    }).filter(Boolean);
  }

  function dentro(H, a, b) {
    if (a === b) return true;
    return a < b ? (H >= a && H < b) : (H >= a || H < b);
  }

  function casaHora(v, H) {
    if (v.h) return faixas(v.h).some(function (f) { return dentro(H, f[0], f[1]); });
    if (v.per) return casaPeriodo(v.per, periodoDaHora(H));
    return true;
  }

  function temHorario(v) {
    return !!(v.h || v.per || (v.dias && String(v.dias).toUpperCase() !== 'TODOS'));
  }

  // O que pode passar numa hora: programas daquele dia/hora + intervalos do canal.
  // Se nada estiver marcado para essa hora, tenta, nesta ordem:
  // programas sem horário -> a mesma hora em outro dia -> reprise de um programa que
  // começa no mesmo período (manhã, tarde ou noite/madrugada), de preferência do mesmo
  // tipo de dia -> qualquer programa do canal.
  function composicao(validos, dia, H) {
    var programas = validos.filter(function (v) { return !v.intervalo; });
    var intervalos = validos.filter(function (v) { return v.intervalo; });
    var base = programas.filter(function (v) { return temHorario(v) && casaDia(v.dias, dia) && casaHora(v, H); });
    if (!base.length) base = programas.filter(function (v) { return !temHorario(v); });
    if (!base.length) base = programas.filter(function (v) { return v.h && casaHora(v, H); });
    if (!base.length) {
      var per = periodoDaHora(H);
      var comecaNoPeriodo = function (v) {
        if (v.h) return faixas(v.h).some(function (f) { return periodoDaHora(f[0]) === per; });
        return v.per ? casaPeriodo(v.per, per) : true;
      };
      base = programas.filter(function (v) { return comecaNoPeriodo(v) && casaDia(v.dias, dia); });
      if (!base.length) base = programas.filter(comecaNoPeriodo);
    }
    if (!base.length) base = programas;
    return { base: base, intervalos: intervalos };
  }

  function chave(c) {
    var id = function (v) { return v.id; };
    return c.base.map(id).join(',') + '|' + c.intervalos.map(id).join(',');
  }

  function hash(txt) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < txt.length; i++) { h ^= txt.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  function sorteador(semente) {
    var s = semente | 0;
    return function () {
      s = (s + 0x6D2B79F5) | 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function embaralhar(lista, semente) {
    var a = lista.slice();
    var r = sorteador(hash(String(semente)));
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1));
      var x = a[i]; a[i] = a[j]; a[j] = x;
    }
    return a;
  }

  function duracao(v, duracoes) {
    var d = (duracoes && duracoes[v.id]) || v.d;
    return d > 0 ? d : PADRAO_SEG;
  }

  /* O que está passando agora num canal.
     Devolve { video, inicio (segundos dentro do vídeo), resta, proximo, dia, hora } ou null. */
  function programacao(tvId, canal, agora, opc) {
    opc = opc || {};
    if (!opc.semGrade && gradeDoCanal(tvId, canal, opc)) { var pg = programacaoGrade(tvId, canal, agora, opc); if (pg) return pg; }
    var ruins = opc.ruins || {};
    var duracoes = opc.duracoes || {};
    var validos = (canal.videos || []).filter(function (v) { return v && v.id && !ruins[v.id]; });
    if (!validos.length) return null;

    var d = diaTV(agora);
    var H = new Date(agora).getHours();
    var hi = (H - INICIO_DIA + 24) % 24;               // horas desde as 05:00
    var comp = composicao(validos, d.dia, H);
    var k = chave(comp);
    var ini = hi;                                        // volta até onde começa o bloco
    while (ini > 0 && chave(composicao(validos, d.dia, (ini - 1 + INICIO_DIA) % 24)) === k) ini--;
    // hora de início do bloco pelo relógio (não somando 3600 s: assim o horário de verão não atrapalha)
    var bloco = new Date(d.inicio);
    bloco.setHours(INICIO_DIA + ini, 0, 0, 0);
    var inicioBloco = Math.min(bloco.getTime(), agora);

    var semente = tvId + '|' + canal.num + '|' + d.data + '|' + ini;
    var progs = embaralhar(comp.base, semente);
    var ints = embaralhar(comp.intervalos, semente + '|intervalos');
    var seq = [];
    if (progs.length) progs.forEach(function (p, i) { seq.push(p); if (ints.length) seq.push(ints[i % ints.length]); });
    else seq = ints;
    if (!seq.length) return null;

    var total = 0;
    for (var a = 0; a < seq.length; a++) total += duracao(seq[a], duracoes);
    var t = Math.max(0, (agora - inicioBloco) / 1000) % total;
    for (var i = 0; i < seq.length; i++) {
      var dur = duracao(seq[i], duracoes);
      if (t < dur) return { video: seq[i], inicio: t, resta: dur - t, proximo: seq[(i + 1) % seq.length], dia: d.dia, hora: H };
      t -= dur;
    }
    return { video: seq[0], inicio: 0, resta: duracao(seq[0], duracoes), proximo: seq[1 % seq.length], dia: d.dia, hora: H };
  }

  /* ---------- GRADE DO DIA (grades.js) ----------
     Canais com grade: cada dia a TV sorteia um ano e passa a grade daquele dia da semana naquele ano.
     O dia da grade vai das 06:00 às 05:59. Cada horário passa os vídeos do programa (campo "p"),
     com os intervalos da emissora entre eles; nada é cortado no meio: o horário é preenchido com o
     que cabe, e o próximo programa começa um pouco antes ou depois da hora (como na TV de verdade). */
  var INICIO_GRADE = 6;
  var cacheGrade = {};

  function gradesDe(opc) { return (opc && opc.grades) || raiz.MINHA_TV_GRADES || null; }
  function gradeDoCanal(tvId, canal, opc) {
    var g = gradesDe(opc), t = g && g[tvId];
    return t && t.canais && canal && t.canais[canal.num] ? { tv: t, canal: t.canais[canal.num] } : null;
  }
  function diaGrade(agora) {
    var base = new Date(agora);
    if (base.getHours() < INICIO_GRADE) base.setDate(base.getDate() - 1);
    base.setHours(INICIO_GRADE, 0, 0, 0);
    var fim = new Date(base.getTime()); fim.setDate(fim.getDate() + 1); fim.setHours(INICIO_GRADE, 0, 0, 0);
    return { inicio: base.getTime(), fim: fim.getTime(), dia: DIAS[base.getDay()], data: dataCurta(base.getTime()) };
  }
  // o ano sorteado do dia (igual em todo aparelho: depende só da TV e da data)
  function anoDoDia(tvId, agora, opc) {
    var g = gradesDe(opc), t = g && g[tvId];
    if (!t || !t.anos) return null;
    var d = diaGrade(agora), a0 = t.anos[0], a1 = t.anos[1];
    return a0 + Math.floor(sorteador(hash(tvId + '|ano|' + d.data))() * (a1 - a0 + 1));
  }
  // "07:30 Glub Glub [1991-1996] | Cocoricó [1997-1999]" -> { min, programa } para o ano
  function lerLinhas(txt, ano) {
    var out = {};
    String(txt || '').split('\n').forEach(function (l) {
      var m = l.trim().match(/^(\d{1,2}):(\d{2})\s+(.+)$/);
      if (!m) return;
      var h = Number(m[1]), min = h * 60 + Number(m[2]);
      if (h < INICIO_GRADE) min += 24 * 60;
      var escolhido = null;
      m[3].split('|').some(function (alt) {
        var y = alt.match(/\[(\d{4})(?:\s*-\s*(\d{4}))?\]/), nome = alt.replace(/\[.*?\]/g, '').trim();
        if (!nome) return false;
        if (!y || (ano >= Number(y[1]) && ano <= Number(y[2] || y[1]))) { escolhido = nome; return true; }
        return false;
      });
      out[min] = escolhido;     // null = nesse ano ninguém ocupava o horário (o anterior continua)
    });
    return out;
  }
  function horaTxt(min) { var m = min % (24 * 60); return (m < 600 ? '0' : '') + Math.floor(m / 60) + ':' + (m % 60 < 10 ? '0' : '') + (m % 60); }

  // A linha do tempo do dia inteiro de um canal: [{ ini, fim, video | foraDoAr, programa, hora }]
  function linhaDoDia(tvId, canal, agora, opc) {
    opc = opc || {};
    var gc = gradeDoCanal(tvId, canal, opc);
    if (!gc) return null;
    var d = diaGrade(agora), ano = anoDoDia(tvId, agora, opc);
    var ruins = opc.ruins || {}, duracoes = opc.duracoes || {};
    var chaveCache = tvId + '|' + canal.num + '|' + d.data + '|' + ano + '|' + Object.keys(ruins).sort().join(',') + '|' +
      canal.videos.length + '|' + Object.keys(duracoes).length;
    if (cacheGrade[chaveCache]) return cacheGrade[chaveCache];
    if (Object.keys(cacheGrade).length > 300) cacheGrade = {};
    var g = gc.canal;
    var fds = d.dia === 'SAB' || d.dia === 'DOM';
    var linhas = lerLinhas((fds && g[d.dia]) || g.SEMANA || g.SAB || g.DOM, ano);
    if (!fds && g[d.dia]) { var extra = lerLinhas(g[d.dia], ano); Object.keys(extra).forEach(function (k) { if (extra[k] !== null || !(k in linhas)) linhas[k] = extra[k]; }); }
    var validos = canal.videos.filter(function (v) { return v && v.id && !ruins[v.id]; });
    var intervalos = embaralhar(validos.filter(function (v) { return v.intervalo; }), tvId + canal.num + d.data + 'int');
    var encerramento = intervalos.filter(function (v) { return /encerramento|saindo do ar|fim da programa/i.test(v.t || ''); })[0];
    var comerciais = intervalos.filter(function (v) { return v !== encerramento; });
    // episódios do programa: vídeos de 3 min ou mais (abertura e vinheta curtas entram só no começo do horário)
    var EP_MIN = 180;
    // "Reprises" = episódios de qualquer programa do canal (para os horários sem programa próprio)
    var doPrograma = function (p) { return validos.filter(function (v) { return !v.intervalo && (p === 'Reprises' ? !!v.p : v.p === p) && duracao(v, duracoes) >= EP_MIN; }); };
    var aberturaDe = function (p) { return validos.filter(function (v) { return !v.intervalo && v.p === p && duracao(v, duracoes) < EP_MIN; })[0] || null; };
    // horários do dia, em minutos desde as 06:00; programa sem vídeo sai (o anterior continua)
    var slots = Object.keys(linhas).map(Number).sort(function (a, b) { return a - b; }).map(function (min) {
      var p = linhas[min];
      return { min: min - INICIO_GRADE * 60, programa: p, fora: p === 'FORA DO AR', eps: p && p !== 'FORA DO AR' ? doPrograma(p) : [] };
    }).filter(function (s) { return s.fora || s.eps.length; });
    // nenhum programa da grade tem episódio (só "fora do ar"): sem grade nesse dia, vale a programação antiga
    if (!slots.some(function (s) { return !s.fora; })) return (cacheGrade[chaveCache] = null);
    var temFora = slots.some(function (s) { return s.fora; });
    if (slots[0].min > 0) {
      if (temFora) slots.unshift({ min: 0, programa: 'FORA DO AR', fora: true, eps: [] });
      else slots[0].min = 0;
    }
    // junta horários seguidos do mesmo programa
    slots = slots.filter(function (s, i) { return i === 0 || s.programa !== slots[i - 1].programa; });
    var dur = function (v) { return duracao(v, duracoes) * 1000; };
    var itens = [], cursor = d.inicio;
    slots.forEach(function (s, i) {
      var ini = d.inicio + s.min * 60e3;
      var fim = i + 1 < slots.length ? d.inicio + slots[i + 1].min * 60e3 : d.fim;
      var info = { programa: s.programa, hora: horaTxt(s.min + INICIO_GRADE * 60), ano: ano };
      if (s.fora) {
        if (i === 0) cursor = Math.max(cursor, ini);
        if (encerramento && cursor + dur(encerramento) < fim) { itens.push(junta({ ini: cursor, fim: cursor + dur(encerramento), video: encerramento }, info)); cursor += dur(encerramento); }
        if (cursor < fim) itens.push(junta({ ini: cursor, fim: fim, foraDoAr: true }, info));
        cursor = Math.max(cursor, fim);
        return;
      }
      var eps = embaralhar(s.eps, tvId + '|' + canal.num + '|' + d.data + '|' + s.min);
      var ie = 0, ii = Math.floor(sorteador(hash(d.data + s.min))() * Math.max(1, comerciais.length)), ultimo = null, n = 0;
      var por = function (v) { itens.push(junta({ ini: cursor, fim: cursor + dur(v), video: v }, info)); cursor += dur(v); ultimo = v; n++; };
      var ab = aberturaDe(s.programa);
      if (ab && cursor + dur(ab) < fim) por(ab);              // a abertura do programa, uma vez, no começo do horário
      // o primeiro episódio: o primeiro (na ordem sorteada) que cabe no horário; se nenhum couber, o mais curto
      var cabeNoHorario = eps.filter(function (v) { return cursor + dur(v) <= fim; });
      var primeiro = cabeNoHorario[0] || eps.slice().sort(function (a, b) { return dur(a) - dur(b); })[0];
      ie = eps.indexOf(primeiro) + 1;
      por(primeiro);                                          // o programa sempre entra, mesmo passando da hora
      while (n < 20000) {
        var resta = fim - cursor;
        if (resta <= 0) break;
        var c = comerciais.length ? comerciais[ii % comerciais.length] : null;
        var ep = null;
        for (var k = 0; k < eps.length; k++) {               // próximo episódio que cabe (sem repetir o que acabou de passar)
          var cand = eps[(ie + k) % eps.length];
          if ((cand !== ultimo || eps.length === 1) && dur(cand) + (c ? dur(c) : 0) <= resta) { ep = cand; ie += k + 1; break; }
        }
        if (ep) { if (c) { por(c); ii++; } por(ep); continue; }
        // nenhum episódio cabe: completa com comerciais que caibam (o intervalo antes do próximo programa)
        var cabe = null;
        for (var j = 0; j < comerciais.length; j++) { var cc = comerciais[(ii + j) % comerciais.length]; if (dur(cc) <= resta) { cabe = cc; ii += j + 1; break; } }
        if (cabe) { por(cabe); continue; }
        // sobrou mais da metade de um episódio: passa o episódio mais curto (o próximo começa um pouco depois)
        var curto = eps.slice().sort(function (a, b) { return dur(a) - dur(b); })[0];
        if (resta > dur(curto) / 2 && curto !== ultimo) { por(curto); continue; }
        break;
      }
    });
    return (cacheGrade[chaveCache] = { itens: itens, ano: ano, dia: d.dia, data: d.data, inicio: d.inicio, fim: d.fim });
  }
  function junta(a, b) { Object.keys(b).forEach(function (k) { a[k] = b[k]; }); return a; }

  function programacaoGrade(tvId, canal, agora, opc) {
    var L = linhaDoDia(tvId, canal, agora, opc);
    if (!L || !L.itens.length) return null;
    var it = L.itens, i = 0;
    while (i < it.length - 1 && it[i].fim <= agora) i++;
    var x = it[i];
    if (agora < x.ini) {             // antes do primeiro item (não deve acontecer): o primeiro, do começo
      return { video: x.video || null, foraDoAr: !!x.foraDoAr, inicio: 0, resta: (x.fim - x.ini) / 1000, proximo: it[i + 1] && it[i + 1].video || null, dia: L.dia, hora: x.hora, ano: L.ano, programa: x.programa, volta: x.fim };
    }
    if (agora >= x.fim) {            // passou do último item do dia (o último atravessou as 06:00): a próxima grade
      if (agora >= L.fim) return programacaoGrade(tvId, canal, Math.max(agora, L.fim + 1), opc);
      return { video: x.video || null, foraDoAr: !!x.foraDoAr, volta: L.fim, inicio: 0, resta: Math.max(4, (L.fim - agora) / 1000), proximo: null, dia: L.dia, hora: x.hora, ano: L.ano, programa: x.programa };
    }
    var prox = null;
    for (var k = i + 1; k < it.length; k++) { if (it[k].video) { prox = it[k].video; break; } if (it[k].foraDoAr) break; }
    return {
      video: x.video || null, foraDoAr: !!x.foraDoAr, volta: x.foraDoAr ? x.fim : null,
      inicio: (agora - x.ini) / 1000, resta: (x.fim - agora) / 1000, proximo: prox,
      dia: L.dia, hora: x.hora, ano: L.ano, programa: x.programa
    };
  }

  // A grade do dia de um canal, para o guia: [{ hora, programa, ini, fim, foraDoAr }]
  function gradeDoDia(tvId, canal, agora, opc) {
    var L = linhaDoDia(tvId, canal, agora, opc);
    if (!L) return null;
    var out = [];
    L.itens.forEach(function (x) {
      var u = out[out.length - 1];
      if (u && u.programa === x.programa && u.horaGrade === x.hora) { u.fim = x.fim; return; }
      out.push({ programa: x.programa, horaGrade: x.hora, ini: x.ini, fim: x.fim, foraDoAr: !!x.foraDoAr });
    });
    out.forEach(function (s) { var dt = new Date(s.ini); s.hora = (dt.getHours() < 10 ? '0' : '') + dt.getHours() + ':' + (dt.getMinutes() < 10 ? '0' : '') + dt.getMinutes(); });
    return { ano: L.ano, dia: L.dia, slots: out };
  }

  // O programa que vem depois do atual (olha a grade no instante em que o atual termina).
  function depois(tvId, canal, agora, opc) {
    var p = programacao(tvId, canal, agora, opc);
    if (!p) return null;
    var q = programacao(tvId, canal, agora + (p.resta + 1) * 1000, opc);
    return q ? q.video : null;
  }

  // Aceita link do YouTube em qualquer formato ou só o código de 11 caracteres.
  function extrairId(txt) {
    txt = String(txt || '').trim();
    if (/^[A-Za-z0-9_-]{11}$/.test(txt)) return txt;
    var m = txt.match(/(?:[?&]v=|\/shorts\/|youtu\.be\/|\/embed\/|\/live\/|\/v\/)([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/);
    return m ? m[1] : null;
  }

  var api = {
    programacao: programacao, depois: depois, diaTV: diaTV, gradeDoDia: gradeDoDia, anoDoDia: anoDoDia, temGrade: function (tvId, canal, opc) { return !!gradeDoCanal(tvId, canal, opc); }, casaDia: casaDia, casaHora: casaHora,
    casaPeriodo: casaPeriodo, faixas: faixas, embaralhar: embaralhar, extrairId: extrairId,
    PADRAO_SEG: PADRAO_SEG, DIAS: DIAS
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.Grade = api;
})(this);
