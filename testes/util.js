// Peças comuns dos testes de navegador: servidor local, YouTube falso e verificações.
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const { chromium, devices } = require('playwright');
const RAIZ = path.join(__dirname, '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json' };

// extras: { '/meus-videos.json': { tipo, corpo } } para simular arquivos opcionais
function servidor(porta, extras = {}) {
  const srv = http.createServer((q, r) => {
    const url = decodeURIComponent(q.url.split('?')[0]);
    if (extras[url]) { r.writeHead(200, { 'Content-Type': extras[url].tipo }); r.end(extras[url].corpo); return; }
    let f = path.join(RAIZ, url);
    if (f.startsWith(RAIZ) && fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); // como os servidores de verdade
    if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end('não existe'); return; }
    // como o GitHub Pages: texto vai comprimido (gzip) quando o navegador aceita
    const tipo = TIPOS[path.extname(f)] || 'application/octet-stream', corpo = fs.readFileSync(f);
    if (/text|json/.test(tipo) && /gzip/.test(q.headers['accept-encoding'] || '')) { r.writeHead(200, { 'Content-Type': tipo, 'Content-Encoding': 'gzip' }); r.end(zlib.gzipSync(corpo)); return; }
    r.writeHead(200, { 'Content-Type': tipo }); r.end(corpo);
  });
  return new Promise((ok) => srv.listen(porta, () => ok(srv)));
}

// YouTube falso. window.__ytConfig (antes da página carregar) muda o comportamento:
//   atrasoPronto: ms até o player ficar pronto · nuncaToca: fica parado (como autoplay bloqueado)
//   erroSempre: todo vídeo dá erro · duracao: segundos
//   velocidade: o tempo do vídeo anda N vezes mais rápido (para testar o corte antes do fim)
//   iPhone: controlesNoComeco: ms com o botão do meio por cima da imagem (fica cinza) no começo de cada vídeo ·
//           pausaSemSom: começa e o iPhone pausa se estiver com som (sem toque liberando) · demoraCarregar: ms parado
//           antes de começar a carregar (4G lento)
//   (cada vídeo dura o "d" do catálogo) · antesDoCorte: s — todo vídeo começa esse tanto antes do corte
//   comecaEm: todo vídeo começa nesse segundo · atrasoToca: ms entre pedir o vídeo e ele começar (padrão 120)
//   semRetomar: depois de uma pausa, playVideo() não faz o vídeo voltar (como o iPhone em segundo plano)
//   bloqueiaSom: como no iPhone, só começa sozinho SEM som; o som volta com unMute() dentro de um toque,
//                e daí em diante o player toca com som sozinho
//   anuncio: { em, dur, modo, outroId, fimEvento } — anúncio do YouTube no meio do vídeo: quando o vídeo chega em
//            "em" (segundos, ou fração da duração se ≤ 1), por "dur" segundos o player informa a duração do ANÚNCIO.
//            modo 'misto': o tempo continua sendo o do programa (o pior caso) · senão: o tempo é o do anúncio.
//            outroId: getVideoData() dá o id do anúncio · fimEvento: o fim do anúncio dispara ENDED
//   _erroNoMeio(código): erro do player com o vídeo tocando · seekTo(s)
const YT_FALSO = `
window.__yt = { created: 0, destroyed: 0, loads: [], plays: 0 };
window.YT = { PlayerState: { UNSTARTED: -1, ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 },
  Player: function (el, opts) {
    const cfg = window.__ytConfig || {};
    // como o YouTube de verdade: o iframe herda a classe e o id do elemento que substitui e vem com width/height="100%"
    const f = document.createElement('iframe'); f.className = el.className; f.id = el.id || 'widget2';
    f.setAttribute('width', opts.width || '100%'); f.setAttribute('height', opts.height || '100%'); f.setAttribute('frameborder', '0');
    f.style.background = 'linear-gradient(135deg,#2a6,#c63)';   // a "imagem" do vídeo
    el.replaceWith(f); __yt.created++; const self = this; this._s = -1; let vivo = true; let liberado = false;
    const COR = 'linear-gradient(135deg,#2a6,#c63)';
    const tocar = () => { self._s = 1; self._t0 = Date.now(); opts.events.onStateChange({ data: 1 });
      if (cfg.controlesNoComeco) { f.style.background = 'radial-gradient(circle at 50% 50%, #777 0 26px, transparent 27px), ' + COR; clearTimeout(self._ct); self._ct = setTimeout(() => { f.style.background = COR; }, cfg.controlesNoComeco); }
      if (cfg.pausaSemSom && !__yt.muted && !liberado) setTimeout(() => { if (vivo && self._s === 1 && !__yt.muted && !liberado) { self._ini = self.getCurrentTime(); self._s = 2; opts.events.onStateChange({ data: 2 }); } }, 200); };
    __yt.cortes = __yt.cortes || []; __yt.fins = __yt.fins || 0; __yt.anuncios = __yt.anuncios || 0;
    const A = cfg.anuncio, vel = () => cfg.velocidade || 1;
    const durPrograma = () => cfg.duracao || durReal(self._vid);
    // "depois": o anúncio entra N segundos depois do ponto em que o vídeo começou (não depende da duração)
    const emAnuncio = () => (A.depois != null ? (self._iniCarga || 0) + A.depois : A.em <= 1 ? A.em * durPrograma() : A.em);
    const tPrograma = () => Math.min(durPrograma(), (self._ini || 0) + (self._s === 1 && !self._ad ? (Date.now() - self._t0) / 1000 * vel() : 0));
    if (A) setInterval(() => {
      if (!vivo || self._s !== 1 || !self._vid) return;
      if (!self._ad && !self._adFeito && tPrograma() >= emAnuncio()) { self._ini = emAnuncio(); self._ad = Date.now(); __yt.anuncios++; }
      else if (self._ad && Date.now() - self._ad >= A.dur * 1000 / vel()) {
        self._ad = 0; self._adFeito = true; self._t0 = Date.now();
        if (A.fimEvento) { self._s = 0; opts.events.onStateChange({ data: 0 }); setTimeout(() => { if (vivo && self._s === 0) { self._s = 1; self._t0 = Date.now(); opts.events.onStateChange({ data: 1 }); } }, 100); }
      }
    }, 30);
    this.loadVideoById = (o) => { if (!vivo) throw new Error('player destruído');
      if (self._vid && (self._s === 1 || self._s === 0)) __yt.cortes.push({ id: self._vid, t: tPrograma(), d: durPrograma(), novo: o.videoId, anuncio: !!self._ad }); // onde o vídeo anterior foi cortado
      __yt.loads.push(o); self._vid = o.videoId; self._ad = 0; self._adFeito = false; self._ini = cfg.comecaEm != null ? cfg.comecaEm : (o.startSeconds || 0); self._s = cfg.demoraCarregar ? -1 : 3;
      if (cfg.comecaFr != null) self._ini = Math.floor(cfg.comecaFr * durPrograma());
      self._iniCarga = self._ini;
      if (cfg.antesDoCorte != null) { const d = self.getDuration(), c = d <= 25 ? 0.6 : d <= 90 ? 3 : d <= 300 ? 10 : 20; self._ini = Math.max(0, d - c - cfg.antesDoCorte); }
      setTimeout(() => { if (!vivo) return;
        if (cfg.erroSempre || window.__ytErroProximo) { window.__ytErroProximo = false; window.__ytErro = o.videoId; opts.events.onError({ data: window.__ytCodigoErro || cfg.codigoErro || 150 }); return; }
        if (cfg.nuncaToca) { self._s = -1; return; }
        if (cfg.bloqueiaSom && !__yt.muted && !liberado) { self._s = -1; return; }
        tocar(); }, (cfg.atrasoToca || 120) + (cfg.demoraCarregar || 0)); };
    const durReal = (id) => { try { for (const t of window.MINHA_TV.tvs) for (const c of t.canais) { const v = c.videos.find((x) => x.id === id); if (v && v.d) return v.d; } } catch (e) {} return 240; };
    // a duração é a de verdade (o "d" do catálogo), como a grade Ao Vivo espera; cfg.duracao força outra
    this.getPlayerState = () => self._s;
    this.getDuration = () => (self._ad ? A.dur : durPrograma());
    this.getCurrentTime = () => (self._ad ? (A.modo === 'misto' ? self._ini : Math.min(A.dur, (Date.now() - self._ad) / 1000 * vel())) : tPrograma());
    this.seekTo = (s) => { self._ini = s; self._t0 = Date.now(); __yt.seeks = (__yt.seeks || 0) + 1; };
    this._erroNoMeio = (codigo) => { self._ini = self.getCurrentTime(); self._s = -1; opts.events.onError({ data: codigo || 5 }); };
    this._engasgar = (ms) => { self._s = 3; opts.events.onStateChange({ data: 3 }); setTimeout(() => { if (vivo) tocar(); }, ms); };
    this.getVideoData = () => ({ title: 'Título real ' + self._vid, video_id: self._ad && A.outroId ? 'anuncio0001' : self._vid });
    this.setVolume = (v) => { __yt.vol = v; }; this.mute = () => { __yt.muted = true; };
    // como no iPhone: o som só é liberado se o pedido sair DURANTE o toque/tecla (não depois)
    const noToque = () => { const ev = window.event; return !!(ev && ev.isTrusted && /^(click|keydown|keyup|touchend|pointerup|mouseup)$/.test(ev.type)); };
    this.unMute = () => { __yt.muted = false; if ((cfg.bloqueiaSom || cfg.pausaSemSom) && noToque()) liberado = true; };
    this.isMuted = () => !!__yt.muted;
    this.getIframe = () => f;
    this.stopVideo = () => { self._s = 5; };
    this.playVideo = () => { __yt.plays++; if (!cfg.nuncaToca && !cfg.semRetomar && self._vid && self._s !== 1 && self._s !== 3 && ((!cfg.bloqueiaSom && !cfg.pausaSemSom) || __yt.muted || liberado)) setTimeout(() => { if (vivo) tocar(); }, 60); };
    if (cfg.cicloPausa) cfg.pausaSemSom = true;   // cicloPausa: o play volta a tocar e o iPhone pausa de novo (ciclo)
    if (cfg.cicloPausa) this.playVideo = () => { __yt.plays++; if (self._vid && self._s !== 1 && self._s !== 3) setTimeout(() => { if (vivo) tocar(); }, 60); };
    this.pauseVideo = () => { if (self._s === 1) { self._ini = self.getCurrentTime(); self._s = 2; opts.events.onStateChange({ data: 2 }); } };
    this.destroy = () => { vivo = false; __yt.destroyed++; f.remove(); };
    this._fim = () => { __yt.fins++; self._ad = 0; self._ini = durPrograma(); self._s = 0; opts.events.onStateChange({ data: 0 }); };   // chegou ao fim
    this._fimNoMeio = () => { self._ini = self.getCurrentTime(); self._s = 0; opts.events.onStateChange({ data: 0 }); };   // "ENDED" falso no meio
    window.__player = this;
    setTimeout(() => { if (vivo) opts.events.onReady({ target: self }); }, cfg.atrasoPronto || 80);
  } };
setTimeout(() => window.onYouTubeIframeAPIReady && window.onYouTubeIframeAPIReady(), 10);`;

async function navegador() { return chromium.launch(); }

// Servidor MQTT local (no lugar dos servidores públicos), para testar TV ⇄ celular sem internet.
async function brokerLocal(porta) {
  const A = require('aedes');
  const aedes = typeof A.createBroker === 'function' ? await A.createBroker() : (A.Aedes ? new A.Aedes() : A());
  const { WebSocketServer, createWebSocketStream } = require('ws');
  const wss = new WebSocketServer({ port: porta });
  wss.on('connection', (s) => aedes.handle(createWebSocketStream(s)));
  await new Promise((ok) => wss.on('listening', ok));
  return { url: `ws://localhost:${porta}`, fechar: () => new Promise((ok) => { wss.close(); aedes.close(() => ok()); }) };
}

// abre uma página com o YouTube falso (ou bloqueado), fontes cortadas e erros anotados
async function pagina(b, opcoes = {}) {
  const ctx = await b.newContext(Object.assign({ viewport: { width: 1280, height: 800 }, locale: 'pt-BR' }, opcoes.contexto || {}));
  if (opcoes.semYouTube) await ctx.route(/youtube\.com|youtube-nocookie/, (r) => r.abort());
  else {
    await ctx.route('https://www.youtube.com/iframe_api', (r) => r.fulfill({ contentType: 'text/javascript', body: YT_FALSO }));
    await ctx.route(/youtube\.com\/oembed/, (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ title: 'Título do oEmbed', width: 200, height: 113 }) }));
    if (!opcoes.capas) await ctx.route(/i\.ytimg\.com/, (r) => r.abort());   // capas dos vídeos: os testes não saem para a internet
  }
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  // relógio dos testes: quarta-feira, 15h (o tempo continua andando). Sem isso o resultado dependeria da hora
  // em que o teste roda: de madrugada algumas emissoras estão "fora do ar" na grade do dia. horaReal: true desliga.
  if (!opcoes.horaReal) await ctx.addInitScript(`(() => { if (window.__relogioTeste) return; window.__relogioTeste = 1;
    const R = Date, alvo = new R(2026, 11, 9, 15, 0, 0).getTime(), off = alvo - R.now();
    function D(...a) { if (!new.target) return new R(R.now() + off).toString(); return a.length ? new R(...a) : new R(R.now() + off); }
    D.prototype = R.prototype; D.now = () => R.now() + off; D.parse = R.parse; D.UTC = R.UTC;
    window.Date = D; })();`);
  if (opcoes.servidores) await ctx.addInitScript(`window.MINHA_TV_SERVIDORES = ${JSON.stringify(opcoes.servidores)};`);
  // __ytConfig.duracao (todo vídeo com essa duração no player): o catálogo passa a dizer a mesma duração,
  // como na vida real (o "d" do catálogo é o medido no YouTube). Sem isso a TV acharia que é um anúncio.
  await ctx.addInitScript(`Object.defineProperty(window, 'MINHA_TV', { configurable: true, get() { return undefined; }, set(v) {
    const c = window.__ytConfig || {};
    if (c.duracao && v && v.tvs) v.tvs.forEach((t) => t.canais.forEach((cn) => cn.videos.forEach((x) => { x.d = c.duracao; })));
    Object.defineProperty(window, 'MINHA_TV', { value: v, writable: true, configurable: true, enumerable: true });
  } });`);
  if (opcoes.antes) await ctx.addInitScript(opcoes.antes);
  const p = await ctx.newPage();
  p.erros = [];
  p.on('pageerror', (e) => p.erros.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/fonts|ERR_FAILED|ERR_ABORTED|Failed to load resource|net::/.test(m.text())) p.erros.push(m.text()); });
  return p;
}

function placar(titulo) {
  let falhas = 0;
  const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) falhas++; return c; };
  return { ok, secao: (t) => console.log(t), fim: () => { console.log(falhas ? `\n${titulo}: ${falhas} FALHA(S)` : `\n${titulo}: OK`); process.exitCode = falhas ? 1 : 0; return falhas; } };
}

const espera = (ms) => new Promise((r) => setTimeout(r, ms));
module.exports = { servidor, navegador, brokerLocal, pagina, placar, espera, devices, RAIZ, YT_FALSO };
