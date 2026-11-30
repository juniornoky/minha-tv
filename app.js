/*
  MINHA TV — app principal
  Duas TVs separadas (anos 90 e anos 2000). Só uma existe na tela por vez:
  ao trocar, a TV antiga é desligada, o player dela é destruído e a outra é montada do zero.
  Cada TV guarda o próprio canal, volume e filtro.
*/
{
  'use strict';

  const CFG = window.MINHA_TV;
  const G = window.Grade;
  const $ = (s, raiz = document) => raiz.querySelector(s);
  const ID_OK = /^[A-Za-z0-9_-]{11}$/;

  /* ---------- memória do navegador ---------- */
  const MEM = {
    // Só aceita o que tiver o mesmo tipo do valor padrão (memória corrompida não derruba o site).
    ler(k, padrao) {
      try {
        const v = localStorage.getItem('minhatv:' + k);
        if (v == null) return padrao;
        const r = JSON.parse(v);
        if (padrao === undefined) return r;
        const tipo = (x) => (x === null ? 'null' : Array.isArray(x) ? 'array' : typeof x);
        return tipo(r) === tipo(padrao) ? r : padrao;
      } catch (e) { return padrao; }
    },
    gravar(k, v) { try { localStorage.setItem('minhatv:' + k, JSON.stringify(v)); } catch (e) {} }
  };
  const escHtml = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const limitar = (n, a, b) => Math.max(a, Math.min(b, n));

  let extras = limparExtras(MEM.ler('extras', {}));        // vídeos que você adicionou neste navegador
  let doArquivo = limparExtras(null);                       // vídeos do arquivo meus-videos.json (se existir)
  const titulos = MEM.ler('titulos', {});                   // títulos descobertos no YouTube
  const duracoes = MEM.ler('duracoes', {});                 // durações descobertas pelo player (só dos vídeos fora do catálogo)
  // Duração real de cada vídeo do catálogo (medida no player do YouTube). Vale mais que a "aprendida" no aparelho:
  // assim um anúncio no meio do vídeo não estraga a grade, e TV e celular passam a mesma coisa na mesma hora.
  const DUR_CATALOGO = {};
  (CFG.tvs || []).forEach((t) => (t.canais || []).forEach((c) => (c.videos || []).forEach((v) => { if (v && v.id && v.d > 0) DUR_CATALOGO[v.id] = v.d; })));
  if (Object.keys(duracoes).some((id) => DUR_CATALOGO[id] || !(duracoes[id] > 0))) {
    Object.keys(duracoes).forEach((id) => { if (DUR_CATALOGO[id] || !(duracoes[id] > 0)) delete duracoes[id]; });
    MEM.gravar('duracoes', duracoes);
  }
  const ruins = MEM.ler('ruins', {});                       // vídeos com erro PERMANENTE (apagado, dono não deixa) -> quando
  const TRES_DIAS = 3 * 24 * 3600e3;
  // versões antigas guardavam qualquer erro (até internet oscilando) e canais inteiros ficavam "sem sinal": limpa uma vez
  if (MEM.ler('ruinsVersao', 0) !== 2) { Object.keys(ruins).forEach((id) => delete ruins[id]); MEM.gravar('ruins', ruins); MEM.gravar('ruinsVersao', 2); }
  Object.keys(ruins).forEach((id) => { if (!Number.isFinite(ruins[id]) || Date.now() - ruins[id] > TRES_DIAS) delete ruins[id]; });
  const pulosAgora = {};                                    // erro passageiro (internet, player): pula só por 10 min, sem guardar
  // vídeos a pular agora: os com erro permanente + os com erro passageiro recente
  const pulados = () => { const r = Object.assign({}, ruins), t = Date.now(); Object.keys(pulosAgora).forEach((id) => { if (t - pulosAgora[id] < 600e3) r[id] = pulosAgora[id]; }); return r; };

  function limparExtras(j) {
    const out = { adicionados: {}, escondidos: [], duracoes: {} };
    if (!j || typeof j !== 'object') return out;
    const tvsOk = new Set(CFG.tvs.map((t) => t.id));
    const add = j.adicionados && typeof j.adicionados === 'object' ? j.adicionados : {};
    Object.keys(add).forEach((tv) => {
      if (!tvsOk.has(tv) || !add[tv] || typeof add[tv] !== 'object') return;
      Object.keys(add[tv]).forEach((num) => {
        if (!/^\d{1,3}$/.test(num) || !Array.isArray(add[tv][num])) return;
        const lista = add[tv][num].filter((v) => v && ID_OK.test(v.id)).map((v) => {
          const n = { id: v.id, t: typeof v.t === 'string' ? v.t.slice(0, 140) : '' };
          if (typeof v.dias === 'string' && /^[A-Za-z_|,; ]{1,60}$/.test(v.dias)) n.dias = v.dias;
          if (typeof v.per === 'string' && /^[A-Za-zÃã_|,; ]{1,40}$/.test(v.per)) n.per = v.per;
          if (typeof v.h === 'string' && /^\d{1,2}-\d{1,2}(,\d{1,2}-\d{1,2})*$/.test(v.h)) n.h = v.h;
          ['kids', 'musica', 'intervalo'].forEach((k) => { if (v[k] === true) n[k] = true; });
          if (Number.isFinite(v.d) && v.d > 0) n.d = Math.round(v.d);
          return n;
        });
        if (lista.length) { out.adicionados[tv] = out.adicionados[tv] || {}; out.adicionados[tv][num] = lista; }
      });
    });
    if (Array.isArray(j.escondidos)) out.escondidos = j.escondidos.filter((id) => ID_OK.test(id));
    if (j.duracoes && typeof j.duracoes === 'object') {
      Object.keys(j.duracoes).forEach((id) => { const d = j.duracoes[id]; if (ID_OK.test(id) && Number.isFinite(d) && d > 0) out.duracoes[id] = Math.round(d); });
    }
    return out;
  }

  const tvCfg = (id) => CFG.tvs.find((t) => t.id === id) || CFG.tvs[0];

  /* ---------- formato de cada vídeo (para caber inteiro na tela, sem cortar nada) ---------- */
  // '4:3' gravação 4:3 · '16:9' vídeo largo · 'janela' quadro 16:9 com imagem 4:3 e faixas dos lados
  const TIPOS_OK = ['4:3', '16:9', 'janela'];
  const FORMATOS = {};
  Object.keys(window.MINHA_TV_FORMATOS || {}).forEach((tipo) => {
    if (!TIPOS_OK.includes(tipo)) return;
    [].concat(window.MINHA_TV_FORMATOS[tipo]).join(' ').split(/\s+/).forEach((id) => { if (ID_OK.test(id)) FORMATOS[id] = tipo; });
  });
  const formatosAprendidos = MEM.ler('formatos', {});                  // medidos neste navegador (Meus vídeos)
  Object.keys(formatosAprendidos).forEach((id) => { if (!ID_OK.test(id) || !TIPOS_OK.includes(formatosAprendidos[id])) delete formatosAprendidos[id]; });
  const formatoDe = (id) => FORMATOS[id] || formatosAprendidos[id] || '';
  const medindo = {};
  // Mede um vídeo que não está no formatos.js: o formato do quadro vem do YouTube; se for largo, a capa
  // mostra se a imagem é 4:3 com faixas pretas dos lados.
  async function aprenderFormato(id) {
    if (!ID_OK.test(id) || formatoDe(id) || medindo[id] || location.protocol === 'file:') return;
    medindo[id] = true;
    try {
      const r = await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id));
      if (!r.ok) return;
      const j = await r.json();
      const q = j.width / j.height;
      let tipo = Math.abs(q - 4 / 3) < 0.06 ? '4:3' : '16:9';
      if (tipo === '16:9' && await temFaixasPretas(id)) tipo = 'janela';
      formatosAprendidos[id] = tipo; MEM.gravar('formatos', formatosAprendidos);
      if (atual && atual.video.id === id) encaixar();
    } catch (e) { /* sem internet: fica no formato padrão */ } finally { delete medindo[id]; }
  }
  function temFaixasPretas(id) {
    return new Promise((ok) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const c = document.createElement('canvas'); c.width = 320; c.height = 180;
          const x = c.getContext('2d'); x.drawImage(img, 0, 0, 320, 180);
          const media = (x0, x1) => { const d = x.getImageData(x0, 14, x1 - x0, 152).data; let s = 0, s2 = 0, n = 0;
            for (let i = 0; i < d.length; i += 16) { const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; s += l; s2 += l * l; n++; }
            const m = s / n; return [m, Math.sqrt(Math.max(0, s2 / n - m * m))]; };
          const e = media(0, 22), dd = media(298, 320), m = media(96, 224);
          ok(e[0] < 20 && dd[0] < 20 && e[1] < 12 && dd[1] < 12 && m[0] > Math.max(e[0], dd[0]) + 12);
        } catch (err) { ok(false); }
      };
      img.onerror = () => ok(false);
      img.src = 'https://i.ytimg.com/vi/' + id + '/mqdefault.jpg';
    });
  }

  // Canais da TV = vídeos iniciais + meus-videos.json + o que você adicionou, menos os escondidos.
  function canaisDe(tvId) {
    const esc = new Set([...doArquivo.escondidos, ...extras.escondidos]);
    return tvCfg(tvId).canais.map((c) => {
      const deArq = ((doArquivo.adicionados[tvId] || {})[c.num]) || [];
      const meus = ((extras.adicionados[tvId] || {})[c.num]) || [];
      const vistos = new Set();
      const videos = [];
      [...c.videos, ...deArq, ...meus].forEach((v) => {
        if (!v || !v.id || vistos.has(v.id) || esc.has(v.id)) return;
        vistos.add(v.id);
        const n = Object.assign({}, v, { t: v.t || titulos[v.id] || 'Vídeo do YouTube' });
        if (n.d > 0) n.d = duracaoUtil(n.d);
        videos.push(n);
      });
      return { num: c.num, nome: c.nome, cabo: c.cabo === true, videos };
    });
  }

  /* ---------- estado ---------- */
  let era = null;            // id da TV na tela
  let est = null;            // { canal, volume, mudo, filtro } da TV na tela
  let canais = [];
  let el = {};               // elementos da TV na tela
  let player = null, playerPronto = false, ligada = false;
  let semYT = false;         // YouTube não carregou (sem internet ou numa prévia que bloqueia o YouTube)
  let mudoAuto = false;      // o navegador não deixou começar COM som: o vídeo começa sem som até o próximo toque
  let errosSeguidos = 0;     // erros um atrás do outro sem nenhum vídeo tocar (para não ficar em ciclo)
  let pausouEm = 0;          // quando o vídeo parou sozinho (celular pausou, aba escondida): TV ao vivo não pausa
  // Celular e tablet: nos primeiros ~4 s de cada vídeo o YouTube mostra o botão de pausa "‖" no MEIO da imagem.
  // A imagem e o som entram juntos, e um selo com o canal (como o letreiro da TV) cobre só o meio nesse tempo.
  const TOQUE = !!(window.matchMedia && matchMedia('(hover: none) and (pointer: coarse)').matches);
  const SELO_MS = TOQUE ? 4300 : 0;
  let atual = null;          // o que está passando
  let ultimoFim = null;      // proteção contra repetir um vídeo que acabou de terminar
  let timers = {};
  const MODO_TV = /[?&]modo=tv(&|$)/.test(location.search); // /tv: a TV ocupa a tela toda (Smart TV)
  let geracao = 0;           // muda a cada desmontagem: carregamentos antigos não mexem na TV nova
  let trocaPendente = null;  // troca de TV esperando a animação terminar
  let chiadoRAF = 0;
  let digitos = '', digitosT = null;

  /* ---------- modos (cada TV guarda o seu) ---------- */
  const MODOS = [
    { id: 'classico', nome: 'Clássico', desc: () => 'Maior variedade: cada canal sorteia os programas dele, a qualquer hora' },
    { id: 'aovivo', nome: 'Ao Vivo', desc: () => 'Cada canal passa o que passava no dia e na hora em que você está assistindo' },
    { id: 'kids', nome: 'Kids', desc: () => 'Só desenhos e programas infantis, de todos os canais' },
    { id: 'musica', nome: 'Música', desc: () => tvCfg(era).musica || 'Só clipes, um atrás do outro' }
  ];
  const ICONES = {
    classico: '<svg viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="12" rx="2"/><path d="M8 3l4 4 4-4"/></svg>',
    aovivo: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="1.6"/><path d="M12 10v11M8 21l4-11 4 11M9.5 16h5"/><path d="M8.4 4.6a5 5 0 0 0 0 6.8M15.6 4.6a5 5 0 0 1 0 6.8"/></svg>',
    kids: '<svg viewBox="0 0 24 24"><path d="M12 2.5v3.5"/><path d="M4.5 9.5C4.5 7.6 7.9 6 12 6s7.5 1.6 7.5 3.5L12 21.5z"/><path d="M4.5 9.5c0 1.9 3.4 3.5 7.5 3.5s7.5-1.6 7.5-3.5"/></svg>',
    musica: '<svg viewBox="0 0 24 24"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>'
  };
  const modoNome = (id) => (MODOS.find((m) => m.id === id) || MODOS[1]).nome;
  const emLista = () => !!est && (est.modo === 'kids' || est.modo === 'musica');
  let listas = {};    // listas sorteadas dos modos Kids e Música
  let posLista = {};  // em que ponto de cada lista estamos

  function listaDoModo(modo) {
    if (!listas[modo]) {
      const todos = [];
      canais.forEach((c) => c.videos.forEach((v) => { if (v[modo]) todos.push(Object.assign({}, v, { origem: c })); }));
      listas[modo] = G.embaralhar(todos, Math.random());
      posLista[modo] = 0;
    }
    const p = pulados(), bons = listas[modo].filter((v) => !p[v.id]);
    return bons.length ? bons : listas[modo];
  }

  // TV aberta e TV a cabo: CH ▲▼ anda dentro da faixa; o botão CABO troca de faixa.
  const faixaDe = (c) => (c && c.cabo ? 'cabo' : 'aberta');
  const naFaixa = (f) => canais.map((c, i) => (faixaDe(c) === f ? i : -1)).filter((i) => i >= 0);
  const temCabo = () => canais.some((c) => c.cabo);

  const salvarEstado = () => {
    if (!era || !est) return;
    const c = canais[est.canal];
    if (c) est.ultimo[faixaDe(c)] = c.num;   // lembra o último canal de cada faixa
    MEM.gravar('estado:' + era, est);
  };
  // Cada vídeo é cortado um pouco antes do fim (como a TV cortando para o próximo programa): assim a tela
  // de "mais vídeos" do YouTube nunca aparece. Vinheta curta perde menos de 1 s; gravação longa, 20 s.
  const corteFim = (d) => (d <= 25 ? 0.6 : d <= 90 ? 3 : d <= 300 ? 10 : 20);
  const duracaoUtil = (d) => Math.max(1, Math.round(d - corteFim(d)));
  const duracoesBrutas = () => Object.assign({}, doArquivo.duracoes, duracoes, DUR_CATALOGO);
  // a duração que o player informa não bate com a do programa: é anúncio do YouTube (ou leitura errada)
  const naoBate = (d, E) => Math.abs(d - E) > Math.max(20, E * 0.15);
  const duracoesTodas = () => { const r = {}, b = duracoesBrutas(); Object.keys(b).forEach((id) => { r[id] = duracaoUtil(b[id]); }); return r; };

  /* ---------- sons feitos na hora (sem arquivos) ---------- */
  const som = (() => {
    let ac = null, ruido = null, ganho = null;
    const ctx = () => {
      if (!ac) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; try { ac = new AC(); } catch (e) { return null; } }
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      return ac;
    };
    const vol = () => (est && !est.mudo ? est.volume / 100 : 0);
    function chiado(liga) {
      const a = ctx(); if (!a) return;
      if (liga && !ruido && vol() > 0) {
        const buf = a.createBuffer(1, a.sampleRate, a.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        ruido = a.createBufferSource(); ruido.buffer = buf; ruido.loop = true;
        const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = era === 'anos90' ? 2600 : 4200; f.Q.value = 0.5;
        ganho = a.createGain(); ganho.gain.value = 0.16 * vol();
        ruido.connect(f).connect(ganho).connect(a.destination); ruido.start();
      } else if (!liga && ruido) {
        const r = ruido, g = ganho; ruido = null; ganho = null;
        try { g.gain.setTargetAtTime(0, a.currentTime, 0.04); r.stop(a.currentTime + 0.25); } catch (e) {}
      }
    }
    function bip(freq, dur, tipo, forca) {
      const a = ctx(); if (!a || vol() === 0) return;
      const o = a.createOscillator(), g = a.createGain();
      o.type = tipo || 'square'; o.frequency.value = freq;
      g.gain.value = (forca || 0.04) * Math.max(0.3, vol());
      o.connect(g).connect(a.destination); o.start();
      g.gain.setTargetAtTime(0, a.currentTime + dur * 0.5, dur * 0.3);
      o.stop(a.currentTime + dur + 0.15);
    }
    return {
      chiado,
      clique: () => bip(era === 'anos90' ? 1500 : 2400, 0.03, 'square', 0.03),
      liga: () => { if (era === 'anos90') { bip(90, 0.18, 'sine', 0.2); bip(15000, 0.3, 'sine', 0.008); } else { bip(660, 0.09, 'sine', 0.06); setTimeout(() => bip(990, 0.12, 'sine', 0.06), 90); } },
      parar: () => chiado(false),
      destravar: () => { ctx(); }
    };
  })();

  /* ---------- YouTube ---------- */
  let ytPromessa = null;
  function carregarYT() {
    if (ytPromessa) return ytPromessa;
    ytPromessa = new Promise((ok, falha) => {
      if (window.YT && window.YT.Player) { ok(window.YT); return; }
      const antes = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { if (typeof antes === 'function') { try { antes(); } catch (e) {} } ok(window.YT); };
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      s.async = true;
      s.onerror = () => { ytPromessa = null; falha(new Error('sem YouTube')); };
      document.head.appendChild(s);
    });
    return ytPromessa;
  }

  /* ---------- desenho das TVs ---------- */
  function telaHTML(msgDesligada) {
    return `
      <div class="tela">
        <div class="ponto-player"></div>
        <div class="tarjas" aria-hidden="true"><i class="tarja-cima"></i><i class="tarja-baixo"></i></div>
        <div class="selo" aria-hidden="true"><b class="selo-num"></b><small class="selo-nome"></small></div>
        <canvas class="chiado" width="160" height="120" aria-hidden="true"></canvas>
        <div class="scan"></div>
        <div class="osd" aria-hidden="true">
          <div class="osd-canal"></div>
          <div class="osd-info"><b class="osd-nome"></b><span class="osd-titulo"></span></div>
          <div class="osd-vol"><span class="osd-vtxt">VOL</span><div class="barra"></div></div>
          <div class="osd-msg"></div>
        </div>
        <div class="desligada">${msgDesligada}</div>
        <button type="button" class="toque"><b>SEM SINAL</b><small>${MODO_TV ? 'Aperte OK para sintonizar' : 'Toque na tela para sintonizar'}</small></button>
        <button type="button" class="som-off" hidden>🔇 ${MODO_TV ? 'Aperte OK para ligar o som' : 'Toque para ligar o som'}</button>
        <div class="vidro"></div>
        <button type="button" class="sair-cinema" data-acao="tela">Sair da tela cheia</button>
      </div>`;
  }

  // O mesmo modelo de TV nas duas épocas (as cores mudam pelo CSS: .tv90 / .tv2000).
  function htmlTV(tv) {
    return `
      <div class="antenas" aria-hidden="true"><i class="ant esq"></i><i class="ant dir"></i><b class="domo"></b></div>
      ${temCabo() ? `<div class="conversor" aria-hidden="true">
        <span class="cv-visor"><span class="cv-txt"></span></span><span class="cv-marca">CABO</span><span class="cv-luz"></span>
      </div>` : ''}
      <div class="corpo">
        <div class="frente">
          <div class="col-tela">
            <span class="serie">${escHtml(tv.rotulo)}</span>
            <div class="aro">${telaHTML(era === 'anos90' ? 'Aperte ⏻ para ligar a TV' : 'Aperte ⏻ para ligar')}</div>
            <span class="logo">${escHtml(tv.marca)}</span>
          </div>
          <!-- botões desenhados da TV: só enfeite e indicador (giram e acendem); os botões de verdade ficam na barra embaixo -->
          <div class="col-botoes" aria-hidden="true">
            <div class="knob" data-knob="canal"><i class="ponteiro"></i></div>
            <span class="knob-rotulo">− CANAL +</span>
            <div class="knob" data-knob="volume"><i class="ponteiro"></i></div>
            <span class="knob-rotulo">− VOLUME +</span>
            <div class="alto-falante"></div>
            <div class="liga-linha"><span class="bt-power">⏻</span><span class="led"></span></div>
          </div>
        </div>
      </div>
      <div class="pernas" aria-hidden="true"><i class="perna t1"></i><i class="perna t2"></i><i class="perna f1"></i><i class="perna f2"></i></div>
`;
  }

  function montarTV() {
    const tv = tvCfg(era);
    const sec = document.createElement('section');
    sec.className = 'tv entrando ' + (era === 'anos90' ? 'tv90' : 'tv2000');
    sec.setAttribute('aria-label', 'TV ' + tv.rotulo + ' (' + tv.anos + ')');
    sec.innerHTML = MODO_TV ? telaHTML('Aperte OK para ligar a TV') : htmlTV(tv);
    $('#sala').replaceChildren(sec); // replaceChildren garante: nunca duas TVs ao mesmo tempo
    el = {
      tv: sec, tela: $('.tela', sec), ponto: $('.ponto-player', sec), chiado: $('.chiado', sec),
      canal: $('.osd-canal', sec), info: $('.osd-info', sec), nome: $('.osd-nome', sec), titulo: $('.osd-titulo', sec),
      vol: $('.osd-vol', sec), vtxt: $('.osd-vtxt', sec), barra: $('.barra', sec), msg: $('.osd-msg', sec),
      toque: $('.toque', sec), knobCanal: $('[data-knob=canal] .ponteiro', sec), knobVol: $('[data-knob=volume] .ponteiro', sec),
      cv: $('.conversor', sec), cvTxt: $('.cv-txt', sec), somOff: $('.som-off', sec), selo: $('.selo', sec)
    };
    el.toque.addEventListener('click', () => { el.tela.classList.remove('precisa-toque'); try { player.playVideo(); } catch (e) {} vigiarToque(1); });
    encaixar();
    if (window.ResizeObserver) new ResizeObserver(() => encaixar()).observe(el.tela);
    else window.addEventListener('resize', () => encaixar());
    sec.classList.toggle('filtro', !!est.filtro);
    atualizarKnobs();
    atualizarBotoes();
    atualizarConversor();
    setTimeout(() => sec.classList.remove('entrando'), 500);
    timers.prepara = setTimeout(prepararPlayer, 600);
  }

  // Deixa o player do YouTube pronto antes do primeiro toque: assim o "play" sai junto com o toque
  // no ⏻ (no iPhone, se o play chegar depois do toque, o navegador não deixa começar com som).
  function prepararPlayer() {
    if (player || semYT) return;
    const g = geracao;
    carregarYT().then(() => { if (g === geracao && !player && el.ponto && el.ponto.isConnected) criarPlayer(); }).catch(() => {});
  }

  /* ---------- trocar de TV ---------- */
  function desmontar() {
    Object.values(timers).forEach(clearTimeout); timers = {};
    som.parar();
    if (chiadoRAF) cancelAnimationFrame(chiadoRAF); chiadoRAF = 0;
    if (player) { try { player.destroy(); } catch (e) {} }
    player = null; playerPronto = false; ligada = false; atual = null; ultimoFim = null;
    sleepMin = 0;
    geracao++;
    sairCinema();
  }

  function trocarTV(id, ligarDepois) {
    if (!CFG.tvs.some((t) => t.id === id) || id === era) return;
    // trocas seguidas: só a última vale, e lembra se a TV estava ligada antes da primeira
    const deveLigar = !!ligarDepois || !!(trocaPendente && trocaPendente.ligar);
    if (trocaPendente) { clearTimeout(trocaPendente.timer); trocaPendente = null; }
    const velha = el.tv;
    desmontar();
    era = id;
    MEM.gravar('era', id);
    document.body.dataset.era = id;
    document.title = CFG.nome + ' · ' + tvCfg(id).rotulo;
    if (location.hash.slice(1) !== id) { try { history.replaceState(null, '', '#' + id); } catch (e) {} }
    est = Object.assign({ canal: 0, volume: 60, mudo: false, filtro: id === 'anos90', modo: 'aovivo' }, MEM.ler('estado:' + id, {}));
    if (!MODOS.some((m) => m.id === est.modo)) est.modo = 'aovivo';
    est.mudo = est.mudo === true;
    if (typeof est.filtro !== 'boolean') est.filtro = id === 'anos90';
    const ult = est.ultimo && typeof est.ultimo === 'object' && !Array.isArray(est.ultimo) ? est.ultimo : {};
    est.ultimo = { aberta: typeof ult.aberta === 'string' ? ult.aberta : '', cabo: typeof ult.cabo === 'string' ? ult.cabo : '' };
    listas = {}; posLista = {};
    canais = canaisDe(id);
    est.canal = limitar(est.canal | 0, 0, canais.length - 1);
    est.volume = limitar(est.volume | 0, 0, 100);
    atualizarSeletor();
    salvarEstado(); // grava já os valores consertados
    const montar = () => { trocaPendente = null; montarTV(); if (deveLigar) ligar(); };
    if (velha && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      velha.classList.add('saindo');
      trocaPendente = { ligar: deveLigar, timer: setTimeout(montar, 220) };
    } else montar();
  }

  function atualizarSeletor() {
    document.querySelectorAll('#seletor button').forEach((b) => {
      const sel = b.dataset.tv === era;
      b.setAttribute('aria-selected', sel ? 'true' : 'false');
      b.tabIndex = sel ? 0 : -1;
    });
  }

  /* ---------- ligar / desligar ---------- */
  function ligar() {
    if (ligada || !el.tv) return;
    if (location.protocol === 'file:') {
      aviso('Abra o site por um endereço http (veja o LEIA-ME). O YouTube não toca em arquivo aberto direto.');
    }
    ligada = true;
    semYT = false;
    if (MODO_TV) mostrarParTV(false);
    som.destravar();
    el.tv.classList.add('ligada', 'ligando');
    setTimeout(() => el.tv && el.tv.classList.remove('ligando'), 650);
    som.liga();
    atualizarKnobs(); atualizarBotoes();
    mensagem('');
    chiar(true);
    mostrarCanal();
    // player pronto: o vídeo é pedido agora, ainda dentro do toque (é isso que deixa começar sozinho)
    if (player) { if (playerPronto) sintonizar(); return; }          // senão o onReady sintoniza
    if (window.YT && window.YT.Player) { criarPlayer(); return; }
    const minhaGeracao = geracao;
    carregarYT().then(() => {
      if (!ligada || minhaGeracao !== geracao) return;               // desligou ou trocou de TV enquanto carregava
      if (!player) criarPlayer(); else if (playerPronto) sintonizar();
    }, () => {
      if (!ligada || minhaGeracao !== geracao) return;
      semYT = true; sintonizar();
    });
  }

  function desligar() {
    if (!ligada) return;
    ligada = false;
    sleepMin = 0;
    if (MODO_TV) mostrarParTV(true);
    Object.values(timers).forEach(clearTimeout); timers = {};
    chiar(false);
    if (player && playerPronto) { try { player.stopVideo(); } catch (e) {} }
    el.tv.classList.remove('ligada', 'precisa-toque');
    el.tela.classList.remove('precisa-toque', 'pausado', 'sinal-fraco', 'corte', 'com-selo', 'fora-do-ar');
    pausouEm = 0;
    [el.canal, el.info, el.vol].forEach((n) => n.classList.remove('mostra'));
    mensagem('');
    atual = null;
    atualizarKnobs(); atualizarBotoes(); atualizarConversor(); mostrarSemSom();
  }

  function criarPlayer() {
    playerPronto = false;
    player = new YT.Player(el.ponto, {
      host: 'https://www.youtube-nocookie.com',
      width: '100%', height: '100%',
      playerVars: {
        autoplay: 1, controls: 0, disablekb: 1, fs: 0, iv_load_policy: 3, playsinline: 1,
        rel: 0, hl: 'pt-BR', cc_load_policy: 0, origin: location.origin
      },
      events: {
        onReady: () => { playerPronto = true; nomearQuadro(); aplicarVolume(); if (ligada) sintonizar(); },
        onStateChange: aoMudarEstado,
        onError: aoErro
      }
    });
  }

  // Dá nome ao quadro do vídeo (leitores de tela anunciam o canal e o programa).
  function nomearQuadro() {
    try {
      const f = player && player.getIframe && player.getIframe();
      if (!f) return;
      const c = (atual && atual.origem) || canais[est.canal];
      f.setAttribute('title', 'TV ' + tvCfg(era).rotulo + ' · canal ' + c.num + ' ' + c.nome + (atual ? ' · ' + atual.video.t : ''));
    } catch (e) {}
  }

  /* ---------- o que entra no ar ---------- */
  // fim = true quando o vídeo anterior acabou sozinho (no Clássico entra um intervalo).
  function escolher(fim) {
    const modo = est.modo;
    const canal = canais[est.canal];
    if (modo === 'kids' || modo === 'musica') {
      const lista = listaDoModo(modo);
      if (!lista.length) return { vazio: modo === 'kids' ? 'Nenhum programa marcado como Kids.' : 'Nenhum clipe marcado como Música.' };
      const i = (((posLista[modo] || 0) % lista.length) + lista.length) % lista.length;
      return { video: lista[i], inicio: 0, origem: lista[i].origem };
    }
    if (modo === 'classico') {
      const p = pulados();
      let ok = canal.videos.filter((v) => !p[v.id]);
      if (!ok.length) ok = canal.videos;            // todos marcados: tenta de novo (nunca "sem sinal" por erro antigo)
      if (!ok.length) return null;
      const progs = ok.filter((v) => !v.intervalo), ints = ok.filter((v) => v.intervalo);
      const ultimo = atual && atual.video.id;
      const sortear = (l) => { const s2 = l.length > 1 ? l.filter((v) => v.id !== ultimo) : l; return s2[Math.floor(Math.random() * s2.length)]; };
      if (fim && atual && !atual.video.intervalo && ints.length) return { video: sortear(ints), inicio: 0 };
      const video = sortear(progs.length ? progs : ints);
      const d = duracoesTodas()[video.id];
      return { video, inicio: !fim && d > 300 ? Math.floor(Math.random() * d * 0.6) : 0 };
    }
    let prog = G.programacao(era, canal, Date.now(), { ruins: pulados(), duracoes: duracoesTodas() });
    if (!prog) prog = G.programacao(era, canal, Date.now(), { duracoes: duracoesTodas() });   // todos marcados: tenta de novo
    if (!prog) return null;
    if (prog.foraDoAr) return { foraDoAr: true, volta: prog.volta, ano: prog.ano };
    let video = prog.video, inicio = prog.inicio;
    const acabouAgora = ultimoFim && ultimoFim.id === video.id && Date.now() - ultimoFim.quando < 6000;
    if (prog.resta < 4 || acabouAgora) {
      if (prog.proximo) { video = prog.proximo; inicio = 0; }
      else {   // depois deste vem o fim da programação (fora do ar)
        const q = G.programacao(era, canal, Date.now() + (prog.resta + 1) * 1000, { ruins: pulados(), duracoes: duracoesTodas() });
        if (q && q.foraDoAr) return { foraDoAr: true, volta: q.volta, ano: q.ano };
      }
    }
    return { video, inicio, programa: prog.programa, ano: prog.ano };
  }

  function sintonizar(fim, porErro) {
    if (!ligada) return;
    if (!porErro) errosSeguidos = 0;
    const automatico = fim === true;       // acabou um programa e entra o próximo, sem ninguém mexer
    clearTimeout(timers.toque); clearInterval(timers.fim); clearTimeout(timers.fraco); clearTimeout(timers.revela); clearTimeout(timers.continua); clearTimeout(timers.erro);
    el.tela.classList.remove('precisa-toque', 'sinal-fraco', 'pausado', 'com-selo');
    pausouEm = 0;
    if (automatico) { el.tela.classList.add('corte'); chiar(false); }   // como na TV: um corte rápido para o preto
    else { el.tela.classList.remove('corte'); mostrarCanal(); chiar(true); }
    mensagem('');
    el.tela.classList.remove('fora-do-ar'); clearTimeout(timers.volta);
    const esc = escolher(fim === true);
    if (esc && esc.foraDoAr) { foraDoAr(esc); return; }
    if (!esc || esc.vazio) {
      atual = null;
      el.tela.classList.remove('corte'); chiar(true);
      if (player && playerPronto) { try { player.stopVideo(); } catch (e) {} }
      mensagem(esc && esc.vazio ? 'SEM SINAL\n' + esc.vazio + ' Marque vídeos em “Meus vídeos”.' : 'SEM SINAL\nNenhum vídeo neste canal. Adicione em “Meus vídeos”.');
      return;
    }
    let inicio = esc.inicio;
    const d = duracoesTodas()[esc.video.id];
    if (d && inicio > d - 3) inicio = 0;
    atual = { video: esc.video, origem: esc.origem || null, desde: Date.now(), tocando: false, esperado: duracoesBrutas()[esc.video.id], t: Math.floor(inicio), programa: esc.programa || null, ano: esc.ano || null };   // t: onde o programa está (para continuar dele)
    encaixar();
    aprenderFormato(esc.video.id);
    if (semYT) { // sem YouTube: mostra o canal e o programa, com chiado mudo
      el.tela.classList.remove('corte'); chiar(true);
      som.chiado(false);
      mostrarInfo(-1);
      mensagem('SEM SINAL DO YOUTUBE\nNesta prévia o vídeo não toca');
      return;
    }
    if (!playerPronto) return; // o onReady chama de novo
    aplicarVolume();   // antes do vídeo: se o som estiver bloqueado, ele já começa mudo
    try { player.loadVideoById({ videoId: esc.video.id, startSeconds: Math.floor(inicio) }); } catch (e) {}
    if (emToque()) { try { player.playVideo(); } catch (e) {} }   // o navegador repassa o toque ao YouTube
    nomearQuadro();
    aplicarVolume();
    if (!automatico) mostrarInfo(4000);
    else if (!esc.video.intervalo) mostrarInfo(3000);   // comercial entra sem letreiro, como na TV
    vigiarToque(0);
    publicarEstado();
  }

  // A emissora encerrou a programação (grade do dia): barras coloridas até a hora de voltar, como na época.
  function foraDoAr(esc) {
    atual = null;
    el.tela.classList.remove('corte', 'com-selo'); el.tela.classList.add('fora-do-ar');
    chiar(false); som.chiado(false);
    if (player && playerPronto) { try { player.stopVideo(); } catch (e) {} }
    const v = new Date(esc.volta || Date.now() + 3600e3);
    mensagem('FORA DO AR\nA programação volta às ' + String(v.getHours()).padStart(2, '0') + 'h' + String(v.getMinutes()).padStart(2, '0'));
    // confere de tempos em tempos (um timer de horas pode atrasar com o aparelho em repouso)
    clearTimeout(timers.volta);
    const volta = esc.volta || Date.now() + 3600e3;
    timers.volta = setInterval(() => { if (ligada && Date.now() >= volta) { clearInterval(timers.volta); sintonizar(); } }, 15000);
    publicarEstado();
  }

  // Se o vídeo não começar sozinho: 1º tenta de novo SEM som (todo navegador deixa começar mudo)
  // e mostra "Toque para ligar o som"; só se nem assim tocar aparece "Toque para assistir".
  function vigiarToque(tentativa) {
    clearTimeout(timers.toque);
    timers.toque = setTimeout(() => {
      if (!ligada || !player || !atual || atual.tocando) return;
      let s = -1;
      try { s = player.getPlayerState(); } catch (e) {}
      if (s === 1) return;
      if (s === 3 && tentativa < 4) { vigiarToque(tentativa + 1); return; } // ainda carregando
      if (!atual.tentouMudo) {
        atual.tentouMudo = true;
        if (!mudoAuto && !est.mudo && est.volume > 0) mudoAuto = true;
        try { player.mute(); player.playVideo(); } catch (e) {}
        vigiarToque(1);
        return;
      }
      el.tela.classList.add('precisa-toque');
    }, tentativa === 0 && !mudoAuto ? 4000 : 2500);   // 4 s: internet lenta não é bloqueio de som
  }
  const emToque = () => !!(navigator.userActivation && navigator.userActivation.isActive);
  // Chamado dentro de um toque ou tecla: é o momento em que o navegador deixa o som voltar.
  function ligarSom() {
    if (!mudoAuto) return;
    mudoAuto = false;
    mostrarSemSom();
    if (player && playerPronto) {
      aplicarVolume();
      try { if (atual && !atual.tocando) player.playVideo(); } catch (e) {}
    }
  }
  function mostrarSemSom() {
    if (!el.somOff) return;
    el.somOff.hidden = !(mudoAuto && ligada && !est.mudo && est.volume > 0 && atual && atual.tocando);
    publicarEstado();
  }

  function aoMudarEstado(e) {
    if (!window.YT || !ligada) return;
    const S = YT.PlayerState;
    if (e.data === S.PLAYING) {
      if (atual) atual.tocando = true;
      errosSeguidos = 0;
      clearTimeout(timers.fraco);
      el.tela.classList.remove('precisa-toque', 'sinal-fraco', 'pausado');
      pausouEm = 0; clearTimeout(timers.retoma);
      if (SELO_MS && atual && !atual.revelado) mostrarSelo(SELO_MS);   // celular: cobre o "‖" do YouTube no meio
      revelar();                                          // imagem e som entram juntos
      aprender();
      vigiarFim();
    } else if (e.data === S.ENDED) {
      // "acabou" com o programa ainda no meio (fim de anúncio, falha do player): continua o mesmo programa
      if (atual && atual.tocando && !atual.continuou && fimFalso()) { atual.continuou = true; continuarDe(atual.t); return; }
      fimDoVideo();
    } else if (e.data === S.BUFFERING && atual && atual.tocando) {
      // a internet engasgou no meio do programa: em vez da bolinha do YouTube, "sinal fraco" (chiado sem som)
      clearTimeout(timers.fraco);
      timers.fraco = setTimeout(() => { if (ligada && el.tela) { el.tela.classList.add('sinal-fraco'); if (!chiadoRAF) desenharChiado(); } }, 1500);
    } else if (e.data === S.PAUSED && atual && atual.tocando) {
      // TV não tem pausa: algo pausou o vídeo (o celular, a aba escondida): cobre a tela e volta a tocar
      if (!pausouEm) pausouEm = Date.now();
      el.tela.classList.add('pausado');
      if (!chiadoRAF) desenharChiado();
      if (document.visibilityState === 'hidden') return;
      // pausou de novo logo depois de voltar: é o iPhone barrando o som — volta direto SEM som (sem ficar em ciclo)
      if (Date.now() - (atual.retomadoEm || 0) < 3000 && !mudoAuto && !est.mudo && est.volume > 0) {
        mudoAuto = true; pausouEm = 0;
        try { player.mute(); player.playVideo(); } catch (err) {}
        return;
      }
      retomar();
    }
  }

  // Selo no meio da tela com o canal (letreiro da TV), só no celular, enquanto o YouTube mostra o "‖" dele.
  function mostrarSelo(ms) {
    if (!el.selo) return;
    const c = (atual && atual.origem) || canais[est.canal];
    el.selo.querySelector('.selo-num').textContent = emLista() ? (est.modo === 'kids' ? 'KIDS' : '♪') : c.num;
    el.selo.querySelector('.selo-nome').textContent = emLista() ? modoNome(est.modo).toUpperCase() : c.nome.toUpperCase();
    el.tela.classList.add('com-selo');
    clearTimeout(timers.selo);
    timers.selo = setTimeout(() => {   // primeiro o canal (selo), depois o programa (letreiro de baixo)
      if (!el.tela) return;
      el.tela.classList.remove('com-selo');
      if (ligada && atual && !atual.video.intervalo) mostrarInfo(3000);
    }, ms);
  }
  function revelar() {
    if (!ligada || !el.tela) return;
    if (atual) atual.revelado = true;
    el.tela.classList.remove('corte');
    chiar(false);
    mostrarSemSom();
  }

  function fimFalso() {
    const E = atual.esperado;
    if (!E || atual.t == null) return false;             // sem como saber: aceita o fim
    let t = 0, d = 0;
    try { t = player.getCurrentTime(); d = player.getDuration(); } catch (e) {}
    // "perto do fim": até 30 s antes nos programas longos, bem menos nos curtos (num vídeo de 1 min, só os últimos 8 s)
    const perto = (x) => x >= E - Math.max(corteFim(E) + 5, Math.min(30, E * 0.1));
    if (d > 0 && !naoBate(d, E) && perto(t)) return false; // acabou de verdade
    return !perto(atual.t);                              // a última posição do programa estava longe do fim
  }
  // Põe de volta o mesmo programa onde ele estava (se o player não voltar sozinho, como depois de um anúncio).
  function continuarDe(t, ms) {
    clearTimeout(timers.continua);
    timers.continua = setTimeout(() => {
      if (!ligada || !atual || !player) return;
      let s = -1; try { s = player.getPlayerState(); } catch (e) {}
      if (s === 1 || s === 3) return;
      try { player.loadVideoById({ videoId: atual.video.id, startSeconds: Math.floor(t || 0) }); } catch (e) {}
    }, ms || 1200);
  }

  // Volta a tocar depois de uma pausa que ninguém pediu. No Ao Vivo, depois de mais de 4 s parado,
  // sintoniza de novo: a programação andou enquanto o vídeo estava parado, como numa transmissão de verdade.
  function retomar() {
    if (!ligada || !player || !atual) return;
    const parado = pausouEm ? Date.now() - pausouEm : 0;
    pausouEm = 0;
    if (est.modo === 'aovivo' && parado > 4000) {
      const esc = escolher(false);
      if (!esc || !esc.video || esc.video.id !== atual.video.id) { el.tela.classList.remove('pausado'); sintonizar(); return; }
      // o mesmo programa ainda no ar: só pula para onde a transmissão está, sem chiado nem número do canal.
      // Pede o vídeo de novo (no iPhone, depois do segundo plano, só "play" não faz voltar).
      atual.retomadoEm = Date.now(); atual.t = Math.floor(esc.inicio); atual.tocando = false; atual.revelado = false;
      try { player.loadVideoById({ videoId: atual.video.id, startSeconds: Math.floor(esc.inicio) }); } catch (e) {}
      vigiarToque(0);
      return;
    }
    atual.retomadoEm = Date.now();
    try { player.playVideo(); } catch (e) {}
    clearTimeout(timers.retoma);
    const tocando = () => { let s = -1; try { s = player.getPlayerState(); } catch (e) {} return s === 1; };
    timers.retoma = setTimeout(() => {
      if (!ligada || tocando() || !el.tela.classList.contains('pausado')) return;
      // o navegador não deixou voltar COM som (iPhone): volta SEM som, com o aviso "Toque para ligar o som"
      if (!est.mudo && est.volume > 0) mudoAuto = true;
      try { player.mute(); player.playVideo(); } catch (e) {}
      timers.retoma = setTimeout(() => {   // nem sem som: aí sim "sem sinal — toque na tela"
        if (ligada && !tocando() && el.tela.classList.contains('pausado')) el.tela.classList.add('precisa-toque');
      }, 2500);
    }, 1500);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !ligada || !player || !atual || !atual.tocando) return;
    let s = -1; try { s = player.getPlayerState(); } catch (e) {}
    if (s !== 1 && s !== 3) { if (!pausouEm) pausouEm = Date.now() - 5000; retomar(); }
  });

  // Corta o vídeo pouco antes do fim e passa para o próximo programa (o modo decide qual).
  function vigiarFim() {
    clearInterval(timers.fim);
    timers.fim = setInterval(() => {
      if (!ligada || !player || !atual || !atual.tocando) return;
      let t = 0, d = 0, vid = null;
      try { t = player.getCurrentTime(); d = player.getDuration(); const vd = player.getVideoData && player.getVideoData(); vid = vd && vd.video_id; } catch (e) { return; }
      // anúncio do YouTube no meio do vídeo: o player passa a falar do anúncio (outro id ou outra duração).
      // Não é o fim do programa: espera o programa voltar.
      if (vid && vid !== atual.video.id) return;
      const E = atual.esperado;
      if (E && d > 0 && naoBate(d, E)) {
        // a mesma duração diferente por mais de 2 min e meio não é anúncio: o vídeo é que tem outra duração
        if (!atual.difDesde || Math.abs(d - atual.difD) > 2) { atual.difDesde = Date.now(); atual.difD = d; }
        if (Date.now() - atual.difDesde < 150e3) return;
        atual.esperado = d;
      } else atual.difDesde = 0;
      if (t > 0) atual.t = t;
      if (d > 0 && t >= d - corteFim(d)) fimDoVideo();
    }, 300);
  }
  function fimDoVideo() {
    if (!ligada || !atual) return;
    clearInterval(timers.fim);
    aprender();
    ultimoFim = { id: atual.video.id, quando: Date.now() };
    if (emLista()) posLista[est.modo] = (posLista[est.modo] || 0) + 1;
    sintonizar(true);
  }

  // Guarda a duração e o título reais, para a grade ficar certinha.
  function aprender() {
    if (!atual || !player) return;
    const id = atual.video.id;
    try {
      const dados = player.getVideoData ? player.getVideoData() : null;
      if (dados && dados.video_id && dados.video_id !== id) return;      // anúncio passando: nada a aprender
      // só dos vídeos fora do catálogo; fica a MAIOR duração vista (um anúncio informa uma duração menor)
      const d = Math.round(player.getDuration());
      if (!DUR_CATALOGO[id] && d > 0 && d > (duracoes[id] || 0)) { duracoes[id] = d; MEM.gravar('duracoes', duracoes); }
      if (dados && dados.title && !titulos[id]) {
        titulos[id] = String(dados.title).slice(0, 140); MEM.gravar('titulos', titulos);
        if (atual.video.t === 'Vídeo do YouTube') { atual.video.t = titulos[id]; mostrarInfo(3000); publicarEstado(); }
      }
    } catch (e) {}
  }

  // 100 = apagado ou particular · 101/150 = o dono não deixa passar fora do YouTube: esses ficam guardados por 3 dias.
  // Os outros (2, 5…) costumam ser passageiros (internet, o celular interrompendo): o vídeo é pulado só agora.
  function aoErro(e) {
    if (!atual) return;
    const id = atual.video.id, codigo = e && e.data;
    // falha passageira com o programa já passando (internet oscilou): volta o MESMO programa de onde parou
    if (atual.tocando && ![100, 101, 150].includes(codigo) && (atual.reerros || 0) < 2) {
      atual.reerros = (atual.reerros || 0) + 1;
      clearTimeout(timers.fraco); el.tela.classList.add('sinal-fraco'); if (!chiadoRAF) desenharChiado();
      clearTimeout(timers.erro);
      const t = atual.t || 0;
      timers.erro = setTimeout(() => { if (ligada && atual && atual.video.id === id) { try { player.loadVideoById({ videoId: id, startSeconds: Math.floor(t) }); } catch (err) {} } }, 1500);
      return;
    }
    if ([100, 101, 150].includes(codigo)) { ruins[id] = Date.now(); MEM.gravar('ruins', ruins); aviso('Esse vídeo saiu do YouTube ou não pode passar aqui. Pulando…'); }
    else pulosAgora[id] = Date.now();
    clearTimeout(timers.erro);
    // tentou todos os vídeos do canal e nenhum passou: para e avisa (em vez de ficar tentando para sempre)
    const total = emLista() ? (listas[est.modo] || []).length : canais[est.canal].videos.length;
    if (++errosSeguidos >= Math.min(8, Math.max(3, total))) {   // até 8 tentativas (uns 5 s), não o canal inteiro
      atual = null; el.tela.classList.remove('corte', 'com-selo'); chiar(true); som.chiado(false);
      mensagem('SEM SINAL\nNenhum vídeo deste canal está passando agora. Troque de canal.');
      return;
    }
    timers.erro = setTimeout(() => sintonizar(false, true), 500);
  }

  /* ---------- canal, volume, números ---------- */
  function mudarCanal(delta) {
    if (emLista()) {
      posLista[est.modo] = (posLista[est.modo] || 0) + delta;
      if (ligada) sintonizar(); else aviso('Ligue a TV primeiro');
      return;
    }
    const faixa = naFaixa(faixaDe(canais[est.canal]));
    const pos = Math.max(0, faixa.indexOf(est.canal));
    est.canal = faixa[(pos + delta + faixa.length) % faixa.length];
    salvarEstado();
    if (ligada) sintonizar();
    else { mostrarCanal(); aviso('Canal ' + canais[est.canal].num + ' · ' + canais[est.canal].nome + ' — aperte ⏻ para ligar'); }
  }
  // Botão CABO: vai para o último canal visto na outra faixa.
  function alternarCabo() {
    // nos modos Kids e Música nenhuma faixa está marcada: CABO leva para a TV a cabo
    const outra = !emLista() && faixaDe(canais[est.canal]) === 'cabo' ? 'aberta' : 'cabo';
    const faixa = naFaixa(outra);
    if (!faixa.length) { aviso('Esta TV não tem canais de ' + (outra === 'cabo' ? 'TV a cabo' : 'TV aberta')); return; }
    if (emLista()) { est.modo = 'aovivo'; atualizarBotoes(); }
    const lembrado = faixa.find((i) => canais[i].num === est.ultimo[outra]);
    est.canal = lembrado === undefined ? faixa[0] : lembrado;
    salvarEstado();
    const c = canais[est.canal];
    aviso((outra === 'cabo' ? 'TV a cabo' : 'TV aberta') + ' · canal ' + c.num + ' ' + c.nome + (ligada ? '' : ' — aperte ⏻ para ligar'));
    if (ligada) sintonizar(); else mostrarCanal();
    atualizarBotoes();
  }
  function irParaCanal(i) {
    if (i < 0 || i >= canais.length) return;
    est.canal = i; salvarEstado();
    if (ligada) sintonizar(); else ligar();
  }
  function digitar(n) {
    if (!ligada) return;
    if (emLista()) { aviso('No modo ' + modoNome(est.modo) + ', use Canal ▲▼ para trocar'); return; }
    digitos = (digitos + n).slice(-2);
    el.canal.classList.remove('cabo');
    el.canal.textContent = digitos.length === 1 ? digitos + '-' : digitos;
    piscar(el.canal, 2500);
    clearTimeout(digitosT);
    const fechar = () => {
      const alvo = canais.findIndex((c) => Number(c.num) === Number(digitos));
      digitos = '';
      if (alvo >= 0) irParaCanal(alvo); else { el.canal.textContent = '--'; piscar(el.canal, 1200); }
    };
    if (digitos.length === 2) fechar(); else digitosT = setTimeout(fechar, 1300);
  }
  function mudarVolume(delta) {
    est.volume = limitar(est.volume + delta, 0, 100);
    est.mudo = false;
    aplicarVolume(); mostrarVolume(); salvarEstado(); atualizarBotoes(); atualizarKnobs();
  }
  function alternarMudo() { est.mudo = !est.mudo; aplicarVolume(); mostrarVolume(); salvarEstado(); atualizarBotoes(); mostrarSemSom(); }
  function aplicarVolume() {
    if (!player || !playerPronto) return;
    try { player.setVolume(est.volume); if (est.mudo || est.volume === 0 || mudoAuto) player.mute(); else player.unMute(); } catch (e) {}
  }
  function alternarFiltro() {
    est.filtro = !est.filtro; el.tv.classList.toggle('filtro', est.filtro); salvarEstado(); atualizarBotoes();
    aviso(est.filtro ? 'Filtro de TV de tubo ligado' : 'Filtro de TV de tubo desligado');
  }

  /* ---------- letreiros na tela ---------- */
  function piscar(no, ms) {
    no.classList.add('mostra'); clearTimeout(no._t);
    if (ms > 0) no._t = setTimeout(() => no.classList.remove('mostra'), ms);
  }
  function mostrarCanal() {
    const c = canais[est.canal];
    el.canal.textContent = '';
    el.canal.classList.toggle('cabo', !emLista() && !!c.cabo);
    if (emLista()) el.canal.textContent = est.modo === 'kids' ? 'KIDS' : '♪ MÚSICA';
    else if (era === 'anos90') {
      const n = document.createElement('span'); n.textContent = c.num;
      const nome = document.createElement('small'); nome.textContent = c.nome.toUpperCase();
      el.canal.append(n, nome);
    } else if (c.cabo) { // nomes de cabo são compridos: o nome vai numa linha menor embaixo
      const nome = document.createElement('small'); nome.textContent = c.nome.toUpperCase();
      el.canal.append(c.num, nome);
    } else el.canal.textContent = c.num + ' ' + c.nome.toUpperCase();
    if (ligada) piscar(el.canal, 3500);
    atualizarKnobs();
    atualizarConversor();
  }
  // O visor do conversor (enfeite): número do canal de cabo, ou o relógio (como os aparelhos da época).
  // Encaixa o vídeo na tela como o modo "sem corte" das TVs boas: a imagem inteira cabe na tela, sem cortar nada
  // (gravação 4:3 enche a TV; vídeo largo aparece inteiro com faixa preta em cima e embaixo; as faixas laterais
  // de um vídeo "janela" ficam fora). O player tem a largura exata do vídeo e uma folga vazia em cima e embaixo:
  // é lá que o YouTube desenha o título, os botões e o logo. A folga fica fora da tela ou embaixo das tarjas
  // pretas. Nada de filtro ou recorte (clip-path) no próprio vídeo: no iPhone isso deixa a imagem preta.
  function encaixar() {
    if (!el.tela) return;
    const W = el.tela.offsetWidth, H = el.tela.offsetHeight;          // tamanho real (sem a animação de entrada)
    if (!W || !H) return;
    const tipo = atual ? formatoDe(atual.video.id) : '';
    const quadro = tipo === '4:3' ? 4 / 3 : 16 / 9;                    // o que o YouTube guarda
    const imagem = tipo === '16:9' ? 16 / 9 : 4 / 3;                   // a imagem de verdade, sem faixas
    const h = Math.min(H, W / imagem);                                  // altura da imagem: cabe inteira na tela
    const w = h * quadro;
    const folga = Math.max(Math.round(h / 2), 90);
    const s = el.tela.style;
    s.setProperty('--yt-w', Math.round(w) + 'px');
    s.setProperty('--yt-h', Math.round(h + 2 * folga) + 'px');
    s.setProperty('--yt-l', Math.round((W - w) / 2) + 'px');
    s.setProperty('--yt-t', Math.round((H - h) / 2 - folga) + 'px');
    s.setProperty('--yt-folga', folga + 'px');
    s.setProperty('--tarja', Math.max(0, Math.round((H - h) / 2)) + 'px');   // tarja preta por cima da folga, se ela entrar na tela
    el.tela.dataset.formato = tipo || 'desconhecido';
  }

  // Também marca o botão CABO da barra: é chamada a cada troca de canal (números, guia, CH, CABO).
  function atualizarConversor() {
    if (!est) return;
    const c = canais[est.canal];
    const noCabo = !!(c && c.cabo) && !emLista();
    const bt = $('.botoeira [data-acao=cabo]');
    if (bt) { bt.hidden = !temCabo(); bt.setAttribute('aria-pressed', noCabo ? 'true' : 'false'); }
    if (!el.cv) return;
    el.cv.classList.toggle('ativo', ligada && noCabo);
    el.cv.classList.toggle('aceso', ligada);
    const h = new Date();
    const txt = !ligada ? '' : noCabo ? c.num : String(h.getHours()).padStart(2, '0') + ':' + String(h.getMinutes()).padStart(2, '0');
    el.cvTxt.textContent = txt;
  }
  setInterval(atualizarConversor, 15000);
  function mostrarInfo(ms) {
    if (!ligada) return;
    const c = (atual && atual.origem) || canais[est.canal];
    el.nome.textContent = (emLista() ? modoNome(est.modo).toUpperCase() + ' · ' : '') + (c.cabo ? 'CABO ' : 'CANAL ') + c.num + ' · ' + c.nome.toUpperCase() +
      (atual && atual.ano && est.modo === 'aovivo' ? ' · ' + atual.ano : '');
    el.titulo.textContent = atual ? atual.video.t : '';
    el.vol.classList.remove('mostra'); // volume e informações não aparecem juntos
    piscar(el.info, ms || 5000);
  }
  function mostrarVolume() {
    if (!ligada) return;
    el.barra.style.setProperty('--v', est.mudo ? 0 : est.volume);
    el.vtxt.textContent = est.mudo ? 'MUDO' : 'VOL ' + est.volume;
    el.info.classList.remove('mostra');
    piscar(el.vol, 1800);
  }
  function mensagem(txt) {
    el.msg.textContent = '';
    if (!txt) { el.msg.classList.remove('mostra'); return; }
    const caixa = document.createElement('span');
    caixa.className = 'caixa';
    txt.split('\n').forEach((linha, i) => {
      const n = document.createElement(i ? 'small' : 'b');
      n.textContent = linha; caixa.appendChild(n);
    });
    el.msg.appendChild(caixa);
    el.msg.classList.add('mostra');
  }

  function chiar(liga) {
    el.tela.classList.toggle('chiando', liga);
    som.chiado(liga && ligada);
    if (liga && !chiadoRAF) desenharChiado();
  }
  function desenharChiado() {
    const c = el.chiado, ctx = c.getContext('2d');
    if (!ctx) return;
    const img = ctx.createImageData(c.width, c.height), d = img.data;
    const azul = era === 'anos2000';
    const passo = () => {
      const t = el.tela;
      if (!t || !(t.classList.contains('chiando') || t.classList.contains('sinal-fraco') || t.classList.contains('pausado')) || el.chiado !== c) { chiadoRAF = 0; return; }
      for (let i = 0; i < d.length; i += 4) {
        const v = (Math.random() * 255) | 0;
        d[i] = azul ? v * 0.75 : v; d[i + 1] = azul ? v * 0.85 : v; d[i + 2] = v; d[i + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
      chiadoRAF = requestAnimationFrame(passo);
    };
    passo();
  }

  // Os botões giratórios da TV viram conforme o canal e o volume.
  function atualizarKnobs() {
    if (!el.knobCanal || !est) return;
    const n = Math.max(1, canais.length - 1);
    el.knobCanal.style.setProperty('--giro', (-135 + 270 * est.canal / n) + 'deg');
    el.knobVol.style.setProperty('--giro', (-135 + 270 * est.volume / 100) + 'deg');
  }

  function atualizarBotoes() {
    if (!est) return;
    const power = $('.botoeira [data-acao=liga]');
    if (power) power.setAttribute('aria-pressed', ligada ? 'true' : 'false');
    const mudo = $('.botoeira [data-acao=mudo]');
    if (mudo) mudo.setAttribute('aria-pressed', est.mudo ? 'true' : 'false');
    const modo = $('#dockModo');
    if (modo) modo.textContent = modoNome(est.modo);
    atualizarConversor();
    const filtro = $('.dock [data-acao=filtro]');
    if (filtro) filtro.setAttribute('aria-pressed', est.filtro ? 'true' : 'false');
    document.body.classList.toggle('tv-ligada', ligada);
    publicarEstado();
  }

  /* ---------- sleep: a TV desliga sozinha ---------- */
  const SLEEP = [0, 15, 30, 60, 90];
  let sleepMin = 0;
  function alternarSleep() {
    if (!ligada) { aviso('Ligue a TV primeiro'); return; }
    sleepMin = SLEEP[(SLEEP.indexOf(sleepMin) + 1) % SLEEP.length];
    clearTimeout(timers.sleep);
    if (sleepMin) timers.sleep = setTimeout(() => { aviso('Boa noite! A TV desligou sozinha (sleep).'); desligar(); }, sleepMin * 60e3);
    el.canal.classList.remove('cabo');
    el.canal.textContent = sleepMin ? 'SLEEP ' + sleepMin : 'SLEEP --';
    el.info.classList.remove('mostra'); piscar(el.canal, 2500);
    aviso(sleepMin ? `A TV desliga sozinha em ${sleepMin} minutos` : 'Sleep desligado');
    atualizarBotoes();
  }

  /* ---------- tela cheia ---------- */
  function telaCheia() {
    if (!el.tela) return;
    const doc = document;
    if (el.tv.classList.contains('cinema')) { sairCinema(); return; }
    if (doc.fullscreenElement || doc.webkitFullscreenElement) { (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc); return; }
    const pedir = el.tela.requestFullscreen || el.tela.webkitRequestFullscreen;
    if (pedir) {
      try {
        const r = pedir.call(el.tela);
        if (r && r.catch) r.catch(() => el.tv.classList.add('cinema'));
      } catch (e) { el.tv.classList.add('cinema'); }
    } else el.tv.classList.add('cinema'); // iPhone: "modo cinema" ocupando a tela
  }
  function sairCinema() { if (el.tv) el.tv.classList.remove('cinema'); }

  /* ---------- guia de programação ---------- */
  const NOMES_DIA = { DOM: 'domingo', SEG: 'segunda', TER: 'terça', QUA: 'quarta', QUI: 'quinta', SEX: 'sexta', SAB: 'sábado' };
  let guiaFaixa = 'aberta';
  function abrirGuia() {
    guiaFaixa = emLista() ? 'aberta' : faixaDe(canais[est.canal]);
    desenharGuia();
    $('#dlgGuia').showModal();
    const sel = $('#guiaLista .atual button') || $('#guiaLista button');
    if (sel) sel.focus();
    publicarEstado();
  }
  function desenharGuia() {
    const agora = Date.now();
    const d = G.diaTV(agora), h = new Date(agora);
    const hora = String(h.getHours()).padStart(2, '0') + 'h' + String(h.getMinutes()).padStart(2, '0');
    $('#guiaTitulo').textContent = 'Guia · ' + tvCfg(era).rotulo;
    const anoDia = G.anoDoDia && G.anoDoDia(era, agora);
    $('#guiaPeriodo').textContent = 'Ao vivo agora: ' + NOMES_DIA[(G.gradeDoDia && anoDia ? G.gradeDoDia(era, canais[0], agora) || d : d).dia] + ', ' + hora +
      (anoDia ? ' · hoje esta TV está em ' + anoDia : '') + '. ' +
      (est.modo === 'aovivo' ? 'Toque num canal para assistir.' : 'Você está no modo ' + modoNome(est.modo) + '; tocar num canal volta para o Ao Vivo.');
    const opc = { ruins: pulados(), duracoes: duracoesTodas() };
    const abas = $('#guiaAbas');
    abas.hidden = !temCabo();
    abas.querySelectorAll('[data-faixa]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.faixa === guiaFaixa ? 'true' : 'false'));
    $('#guiaLista').innerHTML = canais.map((c, i) => {
      if (temCabo() && faixaDe(c) !== guiaFaixa) return '';
      const pr = G.programacao(era, c, agora, opc) || G.programacao(era, c, agora, { duracoes: opc.duracoes });
      const gd = G.gradeDoDia(era, c, agora, opc);
      let agoraTxt, depoisTxt;
      if (gd) {   // canal com grade do dia: o programa da grade e o próximo horário
        const k = gd.slots.findIndex((s) => s.ini <= agora && agora < s.fim), s = gd.slots[k], prox = gd.slots[k + 1];
        agoraTxt = pr && pr.foraDoAr ? 'Fora do ar' : (s ? s.programa : '') + (pr && pr.video && !pr.video.intervalo && s && pr.video.p !== s.programa ? ' · ' + pr.video.t : '');
        depoisTxt = prox ? prox.horaGrade + ' · ' + (prox.foraDoAr ? 'fim da programação' : prox.programa) : '—';
      } else {
        const dep = G.depois(era, c, agora, opc);
        agoraTxt = pr && pr.video ? pr.video.t : 'sem vídeos';
        depoisTxt = dep ? dep.t : '—';
      }
      return `<li class="${i === est.canal && !emLista() ? 'atual' : ''}"><button type="button" data-canal="${i}">
        <span class="g-num">${escHtml(c.num)}</span>
        <span class="g-txt"><b>${escHtml(c.nome)}</b>
          <span>Agora: ${escHtml(agoraTxt)}</span>
          <small>Depois: ${escHtml(depoisTxt)}</small></span>
      </button></li>`;
    }).join('');
    gradeNoGuia(emLista() ? 0 : est.canal);
  }
  // A grade do dia inteiro do canal em destaque no guia (o atual ou o que a pessoa está escolhendo)
  function gradeNoGuia(i) {
    const caixa = $('#guiaDia'); if (!caixa) return;
    const c = canais[i], agora = Date.now();
    const gd = c && G.gradeDoDia(era, c, agora, { ruins: pulados(), duracoes: duracoesTodas() });
    if (!gd) { caixa.hidden = true; return; }
    caixa.hidden = false;
    caixa.innerHTML = `<b>Grade de hoje · ${escHtml(c.nome)} · ${gd.ano}</b>` + gd.slots.map((s) =>
      `<span class="${s.ini <= agora && agora < s.fim ? 'agora' : ''}">${escHtml(s.horaGrade)} ${escHtml(s.foraDoAr ? 'Fora do ar' : s.programa)}</span>`).join('');
  }
  $('#guiaLista').addEventListener('focusin', (e) => { const b = e.target.closest('[data-canal]'); if (b) gradeNoGuia(Number(b.dataset.canal)); });
  function trocarAbaGuia(f) {
    guiaFaixa = f === 'cabo' ? 'cabo' : 'aberta';
    desenharGuia();
    const b = $('#guiaAbas [data-faixa="' + guiaFaixa + '"]'); if (b) b.focus();
    publicarEstado();
  }
  $('#guiaAbas').addEventListener('click', (e) => {
    const b = e.target.closest('[data-faixa]'); if (b) { som.clique(); trocarAbaGuia(b.dataset.faixa); }
  });
  $('#guiaLista').addEventListener('click', (e) => {
    const b = e.target.closest('[data-canal]'); if (!b) return;
    $('#dlgGuia').close();
    if (est.modo !== 'aovivo') { est.modo = 'aovivo'; salvarEstado(); atualizarBotoes(); aviso('Modo Ao Vivo'); }
    irParaCanal(Number(b.dataset.canal));
  });

  /* ---------- menu de modos ---------- */
  function abrirModos() {
    $('#modosTitulo').textContent = 'MODOS · ' + tvCfg(era).rotulo.toUpperCase();
    $('#listaModos').innerHTML = MODOS.map((m) => `<li><button type="button" data-modo="${m.id}" class="${m.id === est.modo ? 'atual' : ''}">
        <span class="m-ico" aria-hidden="true">${ICONES[m.id]}</span>
        <span class="m-txt"><b>${escHtml(m.nome.toUpperCase())}</b><small>${escHtml(m.desc())}</small></span>
        ${m.id === est.modo ? '<em>ATUAL</em>' : '<em></em>'}
      </button></li>`).join('');
    $('#dlgModos').showModal();
    const b = $('#listaModos .atual'); if (b) b.focus();
    publicarEstado();
  }
  function escolherModo(id) {
    $('#dlgModos').close();
    if (!MODOS.some((m) => m.id === id)) return;
    const mudou = est.modo !== id;
    est.modo = id; salvarEstado(); atualizarBotoes();
    if (id === 'kids' || id === 'musica') listas[id] = null; // novo sorteio a cada vez
    aviso('Modo ' + modoNome(id));
    if (!ligada) ligar(); else if (mudou || emLista()) sintonizar();
  }
  $('#listaModos').addEventListener('click', (e) => {
    const b = e.target.closest('[data-modo]'); if (!b) return;
    som.clique(); escolherModo(b.dataset.modo);
  });

  /* ---------- meus vídeos ---------- */
  const pTv = $('#pTv'), pCanal = $('#pCanal'), pLista = $('#pLista');
  const statusP = (t) => { $('#pStatus').textContent = t; };
  const statusB = (t) => { $('#pStatus2').textContent = t; };

  function abrirPainel() {
    pTv.innerHTML = CFG.tvs.map((t) => `<option value="${escHtml(t.id)}">${escHtml(t.rotulo)} (${escHtml(t.anos)})</option>`).join('');
    pTv.value = era;
    preencherCanais();
    statusP(''); statusB('');
    renderLista();
    $('#dlgPainel').showModal();
  }
  function preencherCanais() {
    const tv = tvCfg(pTv.value);
    pCanal.innerHTML = tv.canais.map((c) => `<option value="${escHtml(c.num)}">${escHtml(c.num)} · ${escHtml(c.nome)}${c.cabo ? ' (cabo)' : ''}</option>`).join('');
    if (pTv.value === era) pCanal.value = canais[est.canal].num;
  }
  pTv.addEventListener('change', () => { preencherCanais(); renderLista(); });
  {
    const rot = (h) => (h === 24 ? '24h (meia-noite)' : String(h % 24).padStart(2, '0') + 'h');
    const horas = (desloc) => Array.from({ length: 24 }, (_, i) => 5 + desloc + i).map((h) => (h > 24 ? h - 24 : h));
    $('#pDe').innerHTML = '<option value="">qualquer hora</option>' + horas(0).map((h) => `<option value="${h % 24}">${rot(h % 24)}</option>`).join('');
    $('#pAte').innerHTML = '<option value="">qualquer hora</option>' + horas(1).map((h) => `<option value="${h}">${rot(h)}</option>`).join('');
  }
  pCanal.addEventListener('change', renderLista);

  function renderLista() {
    const tvId = pTv.value, num = pCanal.value;
    const base = (tvCfg(tvId).canais.find((c) => c.num === num) || { videos: [] }).videos;
    const esc = new Set([...extras.escondidos, ...doArquivo.escondidos]);
    const linhas = [
      ...(((extras.adicionados[tvId] || {})[num]) || []).map((v) => ({ v, tipo: 'seu' })),
      ...(((doArquivo.adicionados[tvId] || {})[num]) || []).map((v) => ({ v, tipo: 'arquivo' })),
      ...base.map((v) => ({ v, tipo: 'base' }))
    ];
    const vistos = new Set();
    const html = linhas.filter(({ v }) => !vistos.has(v.id) && vistos.add(v.id)).map(({ v, tipo }) => {
      const off = esc.has(v.id);
      const det = [tipo === 'seu' ? 'Adicionado por você' : tipo === 'arquivo' ? 'Do meus-videos.json' : 'Vídeo inicial'];
      if (v.dias && v.dias !== 'TODOS') det.push(v.dias);
      if (v.h) det.push(v.h.replace(/(\d+)-(\d+)/g, '$1h às $2h'));
      else if (v.per) det.push(v.per);
      if (v.kids) det.push('Kids');
      if (v.musica) det.push('Música');
      if (v.intervalo) det.push('Intervalo');
      if (ruins[v.id]) det.push('indisponível no YouTube');
      const botao = tipo === 'seu'
        ? `<button type="button" data-apagar="${escHtml(v.id)}">Apagar</button>`
        : `<button type="button" data-esconder="${escHtml(v.id)}">${off ? 'Mostrar' : 'Esconder'}</button>`;
      return `<li class="${off ? 'off' : ''}"><span class="pl-t">${escHtml(v.t || titulos[v.id] || 'Vídeo do YouTube')}<small>${escHtml(det.join(' · '))}</small></span>
        <a href="https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}" target="_blank" rel="noopener">Ver</a>${botao}</li>`;
    });
    pLista.innerHTML = html.join('') || '<li class="vazio">Nenhum vídeo neste canal ainda.</li>';
    const noAr = linhas.filter(({ v }) => !esc.has(v.id)).length;
    $('#pConta').textContent = '· ' + noAr + ' no ar';
  }

  pLista.addEventListener('click', (e) => {
    const apagar = e.target.closest('[data-apagar]');
    const esconder = e.target.closest('[data-esconder]');
    const tvId = pTv.value, num = pCanal.value;
    if (apagar) {
      const lista = (extras.adicionados[tvId] || {})[num] || [];
      extras.adicionados[tvId][num] = lista.filter((v) => v.id !== apagar.dataset.apagar);
      statusP('Vídeo apagado.');
    } else if (esconder) {
      const id = esconder.dataset.esconder;
      extras.escondidos = extras.escondidos.includes(id) ? extras.escondidos.filter((x) => x !== id) : [...extras.escondidos, id];
    } else return;
    salvarExtras();
  });

  $('#pAdd').addEventListener('click', () => {
    const ids = [...new Set($('#pLinks').value.split(/\s+/).map(G.extrairId).filter(Boolean))];
    if (!ids.length) { statusP('Cole pelo menos um link do YouTube (ex.: https://youtu.be/abc123XYZ00).'); return; }
    const de = $('#pDe').value, ate = $('#pAte').value;
    if ((de === '') !== (ate === '')) { statusP('Escolha as duas horas (das… até…), ou deixe as duas em “qualquer hora”.'); return; }
    if (de !== '' && Number(de) % 24 === Number(ate) % 24) { statusP('A hora de começo e de fim não podem ser iguais.'); return; }
    const marcas = { kids: $('#pKids').checked, musica: $('#pMusica').checked, intervalo: $('#pIntervalo').checked };
    const tvId = pTv.value, num = pCanal.value, dias = $('#pDias').value;
    const titulo = $('#pTitulo').value.trim().slice(0, 140);
    extras.adicionados[tvId] = extras.adicionados[tvId] || {};
    const lista = extras.adicionados[tvId][num] = extras.adicionados[tvId][num] || [];
    const jaNoCanal = new Set([
      ...(tvCfg(tvId).canais.find((c) => c.num === num) || { videos: [] }).videos.map((v) => v.id),
      ...(((doArquivo.adicionados[tvId] || {})[num]) || []).map((v) => v.id)
    ]);
    let novos = 0;
    ids.forEach((id) => {
      if (jaNoCanal.has(id)) { extras.escondidos = extras.escondidos.filter((x) => x !== id); return; } // só volta a mostrar
      if (lista.some((v) => v.id === id)) return;
      const v = { id, t: ids.length === 1 ? titulo : '' };
      if (dias !== 'TODOS') v.dias = dias;
      if (de !== '') v.h = String(de).padStart(2, '0') + '-' + String(ate).padStart(2, '0');
      Object.keys(marcas).forEach((k) => { if (marcas[k]) v[k] = true; });
      lista.push(v); novos++;
      extras.escondidos = extras.escondidos.filter((x) => x !== id);
      delete ruins[id];
    });
    MEM.gravar('ruins', ruins);
    $('#pLinks').value = ''; $('#pTitulo').value = '';
    ['#pKids', '#pMusica', '#pIntervalo'].forEach((q) => { $(q).checked = false; });
    statusP(novos ? `${novos} vídeo${novos > 1 ? 's adicionados' : ' adicionado'} no canal ${num}.` : 'Esses vídeos já estavam nesse canal.');
    salvarExtras();
    buscarTitulos(ids);
  });

  // Busca o nome do vídeo no YouTube (e avisa se o dono não deixa passar fora do YouTube).
  async function buscarTitulos(ids) {
    let bloqueados = 0;
    for (const id of ids) {
      if (titulos[id]) continue;
      try {
        const r = await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id));
        if (r.status === 401 || r.status === 403) { bloqueados++; continue; }
        if (!r.ok) continue;
        const j = await r.json();
        if (j && j.title) titulos[id] = String(j.title).slice(0, 140);
      } catch (e) { /* sem problema: o título aparece quando o vídeo tocar */ }
    }
    MEM.gravar('titulos', titulos);
    if (bloqueados) statusP(`Atenção: ${bloqueados} vídeo(s) não podem passar fora do YouTube (o dono bloqueou). A TV vai pular eles.`);
    recarregarCanais();
    if ($('#dlgPainel').open) renderLista();
  }

  function salvarExtras() {
    MEM.gravar('extras', extras);
    recarregarCanais();
    if ($('#dlgPainel').open) renderLista();
  }

  function recarregarCanais() {
    if (!era) return;
    const idAtual = atual && atual.video.id;
    canais = canaisDe(era);
    listas = {};
    est.canal = limitar(est.canal, 0, canais.length - 1);
    // se o vídeo que estava passando foi apagado/escondido, troca na hora
    if (ligada && idAtual && !canais[est.canal].videos.some((v) => v.id === idAtual)) sintonizar();
  }

  function textoBackup() {
    return JSON.stringify({ versao: 1, adicionados: extras.adicionados, escondidos: extras.escondidos, duracoes: duracoesBrutas() }, null, 2);
  }
  $('#pBaixar').addEventListener('click', () => {
    try {
      const url = URL.createObjectURL(new Blob([textoBackup()], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url; a.download = 'meus-videos.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
      statusB('Se o download não começar, use “Copiar texto”. Coloque o meus-videos.json na mesma pasta do index.html.');
    } catch (e) { statusB('Não deu para baixar aqui. Use “Copiar texto”.'); }
  });
  $('#pCopiar').addEventListener('click', async () => {
    const t = textoBackup();
    $('#pBackup').value = t;
    try { await navigator.clipboard.writeText(t); statusB('Copiado!'); }
    catch (e) { $('#pBackup').select(); statusB('Texto selecionado: copie segurando o dedo (ou Ctrl+C).'); }
  });
  $('#pImportar').addEventListener('click', () => {
    let j;
    try { j = JSON.parse($('#pBackup').value); } catch (e) { statusB('Não entendi esse texto. Cole o backup inteiro, do { até o }.'); return; }
    const novo = limparExtras(j);
    Object.keys(novo.adicionados).forEach((tv) => {
      extras.adicionados[tv] = extras.adicionados[tv] || {};
      Object.keys(novo.adicionados[tv]).forEach((num) => {
        const lista = extras.adicionados[tv][num] = extras.adicionados[tv][num] || [];
        novo.adicionados[tv][num].forEach((v) => { if (!lista.some((x) => x.id === v.id)) lista.push(v); });
      });
    });
    extras.escondidos = [...new Set([...extras.escondidos, ...novo.escondidos])];
    Object.assign(duracoes, novo.duracoes); MEM.gravar('duracoes', duracoes);
    salvarExtras();
    statusB('Backup importado!');
  });

  /* ---------- aviso rápido ---------- */
  let avisoT = null;
  function aviso(txt) {
    const a = $('#aviso');
    a.textContent = txt; a.classList.add('mostra');
    clearTimeout(avisoT); avisoT = setTimeout(() => a.classList.remove('mostra'), 3200);
  }

  /* ---------- botões e teclado ---------- */
  const ACOES = {
    liga: () => (ligada ? desligar() : ligar()),
    'canal+': () => mudarCanal(1),
    'canal-': () => mudarCanal(-1),
    cabo: alternarCabo,
    'vol+': () => mudarVolume(5),
    'vol-': () => mudarVolume(-5),
    mudo: alternarMudo,
    info: () => (ligada ? mostrarInfo(6000) : aviso('Ligue a TV primeiro')),
    filtro: alternarFiltro,
    tela: telaCheia,
    guia: abrirGuia,
    modos: abrirModos,
    sleep: alternarSleep,
    trocartv: () => { const ids = CFG.tvs.map((t) => t.id); trocarTV(ids[(ids.indexOf(era) + 1) % ids.length], ligada); },
    painel: abrirPainel,
    celular: () => abrirCelular(),
    ajuda: () => $('#dlgAjuda').showModal()
  };
  document.addEventListener('click', (e) => {
    if (mudoAuto) ligarSom();   // qualquer toque na página devolve o som
    const b = e.target.closest('[data-acao]');
    if (b && ACOES[b.dataset.acao]) { som.destravar(); som.clique(); ACOES[b.dataset.acao](); return; }
    const dg = e.target.closest('[data-digito]');
    if (dg) { som.destravar(); som.clique(); if (ligada) digitar(dg.dataset.digito); else aviso('Ligue a TV primeiro'); return; }
    const t = e.target.closest('#seletor [data-tv]');
    if (t) { som.destravar(); trocarTV(t.dataset.tv, ligada); }
  });
  $('#seletor').addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const ids = CFG.tvs.map((t) => t.id);
    const prox = ids[(ids.indexOf(era) + (e.key === 'ArrowRight' ? 1 : ids.length - 1)) % ids.length];
    trocarTV(prox, ligada);
    const b = $('#seletor [data-tv="' + prox + '"]'); if (b) b.focus();
    e.preventDefault();
  });
  // teclas coloridas e "voltar" dos controles de Smart TV
  const TECLAS_COR = { ColorF0Red: 'trocartv', ColorF1Green: 'modos', ColorF2Yellow: 'guia', ColorF3Blue: 'celular', 403: 'trocartv', 404: 'modos', 405: 'guia', 406: 'celular' };
  const eVoltar = (e) => ['BrowserBack', 'GoBack', 'Backspace'].includes(e.key) || [10009, 461].includes(e.keyCode);
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (mudoAuto && !e.repeat) ligarSom();   // qualquer tecla (OK do controle da TV) devolve o som
    const dlg = document.querySelector('dialog[open]');
    if (dlg) {
      if (e.target.closest && e.target.closest('input, textarea, select')) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { moverFoco(dlg, e.key === 'ArrowDown' ? 1 : -1); e.preventDefault(); }
      else if (eVoltar(e)) { dlg.close(); e.preventDefault(); }
      return;
    }
    // Smart TV: "Voltar" esconde o cartão do código do celular (se estiver na tela)
    if (MODO_TV && eVoltar(e) && !$('#parTV').hidden && ligada) { $('#parTV').hidden = true; e.preventDefault(); return; }
    const cor = TECLAS_COR[e.key] || TECLAS_COR[e.keyCode];
    if (cor) { if (cor === 'celular' && MODO_TV) mostrarParTV(true); else ACOES[cor](); e.preventDefault(); return; }
    const alvo = e.target.closest ? e.target : document.body;
    if (alvo.closest('input, textarea, select')) return;
    if (alvo.closest('button, a') && (e.key === 'Enter' || e.key === ' ')) return; // o botão já age sozinho
    if (alvo.closest('#seletor') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return;
    const k = e.key;
    let feito = true;
    if (k === 'Enter') {
      if (!MODO_TV) ACOES.liga();
      else if (el.tela && el.tela.classList.contains('precisa-toque')) el.toque.click();
      else if (!ligada) ligar();
      else mostrarInfo(6000);
    }
    else if (k === 'ArrowUp') mudarCanal(1);
    else if (k === 'ArrowDown') mudarCanal(-1);
    else if (k === 'ArrowRight') mudarVolume(5);
    else if (k === 'ArrowLeft') mudarVolume(-5);
    else if (/^[0-9]$/.test(k)) digitar(k);
    else if (/^[tT]$/.test(k)) { const ids = CFG.tvs.map((t) => t.id); trocarTV(ids[(ids.indexOf(era) + 1) % ids.length], ligada); }
    else if (/^[gG]$/.test(k)) abrirGuia();
    else if (/^[aA]$/.test(k)) alternarCabo();
    else if (/^[oO]$/.test(k)) abrirModos();
    else if (/^[sS]$/.test(k)) alternarSleep();
    else if (/^[iI]$/.test(k)) ACOES.info();
    else if (/^[mM]$/.test(k)) alternarMudo();
    else if (/^[fF]$/.test(k)) alternarFiltro();
    else if (/^[cC]$/.test(k)) telaCheia();
    else if (/^[vV]$/.test(k)) abrirPainel();
    else feito = false;
    if (feito) { som.destravar(); e.preventDefault(); }
  });
  window.addEventListener('hashchange', () => {
    const id = location.hash.slice(1);
    if (CFG.tvs.some((t) => t.id === id) && id !== era) trocarTV(id, ligada);
  });
  document.addEventListener('keyup', (e) => { if (e.key === 'Escape') sairCinema(); });

  /* ---------- celular como controle ---------- */
  let sala = null, abrindoSala = null, celularConectado = false, estadoT = null, qrPromessa = null;
  const baseSite = () => location.href.replace(/[?#].*$/, '').replace(/[^/]*$/, '');
  const semProtocolo = (u) => u.replace(/^https?:\/\//, '');
  const precisaSala = () => MODO_TV || celularConectado || $('#dlgCelular').open;
  function statusPar(t) { ['#celStatus', '#tvStatus'].forEach((q) => { $(q).textContent = t; }); }

  function abrirSala() {
    if (sala) return Promise.resolve(sala);
    if (abrindoSala) return abrindoSala;
    if (!window.Conexao || location.protocol === 'file:') { statusPar('Abra o site por um endereço http para usar o celular.'); return Promise.resolve(null); }
    statusPar('Conectando…');
    abrindoSala = Conexao.abrirTV({
      anterior: MEM.ler('sala', {}),
      aoComando: comandoRemoto,
      aoCair: () => { sala = null; statusPar('A conexão caiu. Tentando de novo…'); setTimeout(() => { if (precisaSala()) abrirSala(); }, 4000); }
    }).then((s) => {
      sala = s;
      MEM.gravar('sala', { codigo: s.codigo, id: s.id, servidor: s.servidor });
      mostrarCodigo(); publicarEstado();
      return s;
    }).catch(() => {
      statusPar('Não deu para conectar ao servidor do controle. Confira a internet.');
      setTimeout(() => { if (!sala && precisaSala()) abrirSala(); }, 15000);
      return null;
    }).finally(() => { abrindoSala = null; });
    return abrindoSala;
  }
  window.addEventListener('pagehide', () => { if (sala) sala.fechar(); });

  function carregarQR() {
    if (window.qrcode) return Promise.resolve();
    if (!qrPromessa) qrPromessa = new Promise((ok, falha) => {
      const sc = document.createElement('script'); sc.src = 'libs/qrcode.js';
      sc.onload = ok; sc.onerror = () => { qrPromessa = null; falha(new Error('qr')); };
      document.head.appendChild(sc);
    });
    return qrPromessa;
  }
  async function mostrarCodigo() {
    if (!sala) return;
    const link = sala.link(baseSite());
    ['#celCodigo', '#tvCodigo'].forEach((q) => { $(q).textContent = sala.codigo; });
    ['#celEnd', '#tvEnd'].forEach((q) => { $(q).textContent = semProtocolo(baseSite()) + 'controle.html'; });
    $('#celLink').href = link;
    $('#celTv').textContent = semProtocolo(baseSite()) + 'tv';
    statusPar(celularConectado ? 'Celular conectado ✓' : 'Pronto! Esperando o celular…');
    try {
      await carregarQR();
      const q = qrcode(0, 'M'); q.addData(link); q.make();
      const svg = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true, alt: 'QR code do controle', title: '' });
      ['#celQr', '#tvQr'].forEach((x) => { $(x).innerHTML = svg; });
    } catch (e) { /* sem QR: o código de 4 números continua valendo */ }
  }
  function abrirCelular() {
    $('#dlgCelular').showModal();
    if (sala) mostrarCodigo(); else abrirSala();
  }
  function mostrarParTV(grande) {
    if (!MODO_TV) return;
    const p = $('#parTV');
    p.hidden = false;
    p.classList.toggle('mini', !grande);
    $('#tvDica').innerHTML = ligada ? 'Tecla <b>azul</b> do controle da TV: mostrar este código' : 'Aperte <b>OK</b> no controle da TV para ligar';
    clearTimeout(p._t);
    if (!grande || ligada) p._t = setTimeout(() => { p.hidden = true; }, grande ? 20000 : 12000);
    if (!sala) abrirSala();
  }

  // O que a TV está mostrando, para o celular exibir.
  function publicarEstado() {
    if (!sala || !est) return;
    clearTimeout(estadoT);
    estadoT = setTimeout(() => {
      if (!sala) return;
      const c = (atual && atual.origem) || canais[est.canal] || {};
      const dlg = document.querySelector('dialog[open]');
      sala.estado({
        ligada, era, tv: tvCfg(era).rotulo, canal: c.num || '', nome: c.nome || '', cabo: !!c.cabo,
        titulo: atual ? atual.video.t : (el.tela && el.tela.classList.contains('fora-do-ar') ? 'Fora do ar' : ''), modo: est.modo, modoNome: modoNome(est.modo),
        volume: est.volume, mudo: !!est.mudo, semSom: !!(el.somOff && !el.somOff.hidden), sleep: sleepMin, menu: dlg ? dlg.id.replace('dlg', '').toLowerCase() : ''
      });
    }, 120);
  }
  document.querySelectorAll('dialog').forEach((d) => d.addEventListener('close', () => publicarEstado()));

  function moverFoco(dlg, dir) {
    const bs = [...dlg.querySelectorAll('button:not([disabled])')].filter((b) => b.offsetParent !== null && !b.classList.contains('x'));
    if (!bs.length) return;
    const i = bs.indexOf(document.activeElement);
    const j = i < 0 ? 0 : (i + dir + bs.length) % bs.length;
    bs[j].focus(); bs[j].scrollIntoView({ block: 'nearest' });
    publicarEstado();
  }

  // Comandos que chegam do celular.
  const REMOTOS = ['liga', 'canal+', 'canal-', 'cabo', 'vol+', 'vol-', 'mudo', 'info', 'filtro', 'guia', 'modos', 'sleep', 'trocartv'];
  function comandoRemoto(c, g) {
    if (!celularConectado) {
      celularConectado = true;
      aviso('Celular conectado como controle 📱');
      statusPar('Celular conectado ✓');
      if (MODO_TV && ligada) $('#parTV').hidden = true;
    }
    if (c === 'hello') { publicarEstado(); return; }
    if ($('#dlgCelular').open) $('#dlgCelular').close();   // o celular já conectou: não precisa mais do QR
    const dlg = document.querySelector('#dlgModos[open], #dlgGuia[open]');
    if (dlg) {                                   // menu aberto na TV: o celular navega nele
      if (c === 'canal+') moverFoco(dlg, -1);
      else if (c === 'canal-') moverFoco(dlg, 1);
      else if (c === 'ok' || c === 'info') { const a = document.activeElement; if (a && dlg.contains(a) && a.tagName === 'BUTTON') a.click(); }
      else if (c === 'cabo' && dlg.id === 'dlgGuia') trocarAbaGuia(guiaFaixa === 'cabo' ? 'aberta' : 'cabo');
      else if (c === 'voltar' || c === 'modos' || c === 'guia') dlg.close();
      else if (c === 'vol+' || c === 'vol-' || c === 'mudo') ACOES[c]();
      publicarEstado();
      return;
    }
    if (c === 'digito') { if (/^\d$/.test(g)) { if (ligada) digitar(g); else aviso('Ligue a TV primeiro'); } return; }
    if (c === 'modo') { if (MODOS.some((m) => m.id === g)) escolherModo(g); return; }
    if (c === 'ok') { if (!ligada) ligar(); else mostrarInfo(6000); return; }
    if (REMOTOS.includes(c)) { ACOES[c](); publicarEstado(); }
  }

  /* ---------- começo ---------- */
  $('#marca').textContent = CFG.nome;
  $('#seletor').innerHTML = CFG.tvs.map((t) =>
    `<button type="button" role="tab" data-tv="${escHtml(t.id)}" aria-selected="false">${escHtml(t.rotulo)}<small>${escHtml(t.anos)}</small></button>`
  ).join('');
  const doLink = location.hash.slice(1);
  const inicial = CFG.tvs.some((t) => t.id === doLink) ? doLink : (CFG.tvs.some((t) => t.id === MEM.ler('era')) ? MEM.ler('era') : CFG.tvs[0].id);
  trocarTV(inicial, false);
  if (MODO_TV) {
    document.body.classList.add('modo-tv');
    mostrarParTV(true);
    let parado = null;   // esconde a setinha do mouse quando ninguém mexe
    document.addEventListener('pointermove', () => { document.body.classList.remove('sem-cursor'); clearTimeout(parado); parado = setTimeout(() => document.body.classList.add('sem-cursor'), 3000); });
  }

  // Vídeos extras publicados junto com o site (arquivo opcional meus-videos.json).
  if (location.protocol !== 'file:') {
    fetch('meus-videos.json', { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (j) { doArquivo = limparExtras(j); recarregarCanais(); } })
      .catch(() => {});
  }
}
