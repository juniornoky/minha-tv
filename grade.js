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
    programacao: programacao, depois: depois, diaTV: diaTV, casaDia: casaDia, casaHora: casaHora,
    casaPeriodo: casaPeriodo, faixas: faixas, embaralhar: embaralhar, extrairId: extrairId,
    PADRAO_SEG: PADRAO_SEG, DIAS: DIAS
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.Grade = api;
})(this);
