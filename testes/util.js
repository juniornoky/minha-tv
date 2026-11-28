// Peças comuns dos testes de navegador: servidor local, YouTube falso e verificações.
const http = require('http'), fs = require('fs'), path = require('path');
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
    r.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
  });
  return new Promise((ok) => srv.listen(porta, () => ok(srv)));
}

// YouTube falso. window.__ytConfig (antes da página carregar) muda o comportamento:
//   atrasoPronto: ms até o player ficar pronto · nuncaToca: fica parado (como autoplay bloqueado)
//   erroSempre: todo vídeo dá erro · duracao: segundos
//   velocidade: o tempo do vídeo anda N vezes mais rápido (para testar o corte antes do fim)
//   comecaEm: todo vídeo começa nesse segundo · atrasoToca: ms entre pedir o vídeo e ele começar (padrão 120)
//   semRetomar: depois de uma pausa, playVideo() não faz o vídeo voltar (como o iPhone em segundo plano)
//   bloqueiaSom: como no iPhone, só começa sozinho SEM som; o som volta com unMute() dentro de um toque,
//                e daí em diante o player toca com som sozinho
const YT_FALSO = `
window.__yt = { created: 0, destroyed: 0, loads: [], plays: 0 };
window.YT = { PlayerState: { UNSTARTED: -1, ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 },
  Player: function (el, opts) {
    const cfg = window.__ytConfig || {};
    const f = document.createElement('iframe'); f.className = 'fake';
    f.style.background = 'linear-gradient(135deg,#2a6,#c63)';
    el.replaceWith(f); __yt.created++; const self = this; this._s = -1; let vivo = true; let liberado = false;
    const tocar = () => { self._s = 1; self._t0 = Date.now(); opts.events.onStateChange({ data: 1 }); };
    __yt.cortes = __yt.cortes || []; __yt.fins = __yt.fins || 0;
    this.loadVideoById = (o) => { if (!vivo) throw new Error('player destruído');
      if (self._vid && self._s === 1) __yt.cortes.push({ id: self._vid, t: self.getCurrentTime(), d: self.getDuration() }); // onde o vídeo anterior foi cortado
      __yt.loads.push(o); self._vid = o.videoId; self._ini = cfg.comecaEm != null ? cfg.comecaEm : (o.startSeconds || 0); self._s = 3;
      setTimeout(() => { if (!vivo) return;
        if (cfg.erroSempre || window.__ytErroProximo) { window.__ytErroProximo = false; window.__ytErro = o.videoId; opts.events.onError({ data: 150 }); return; }
        if (cfg.nuncaToca) { self._s = -1; return; }
        if (cfg.bloqueiaSom && !__yt.muted && !liberado) { self._s = -1; return; }
        tocar(); }, cfg.atrasoToca || 120); };
    this.getPlayerState = () => self._s; this.getDuration = () => cfg.duracao || 240;
    this.getCurrentTime = () => Math.min(self.getDuration(), (self._ini || 0) + (self._s === 1 ? (Date.now() - self._t0) / 1000 * (cfg.velocidade || 1) : 0));
    this._engasgar = (ms) => { self._s = 3; opts.events.onStateChange({ data: 3 }); setTimeout(() => { if (vivo) tocar(); }, ms); };
    this.getVideoData = () => ({ title: 'Título real ' + self._vid });
    this.setVolume = (v) => { __yt.vol = v; }; this.mute = () => { __yt.muted = true; };
    // como no iPhone: o som só é liberado se o pedido sair DURANTE o toque/tecla (não depois)
    const noToque = () => { const ev = window.event; return !!(ev && ev.isTrusted && /^(click|keydown|keyup|touchend|pointerup|mouseup)$/.test(ev.type)); };
    this.unMute = () => { __yt.muted = false; if (cfg.bloqueiaSom && noToque()) liberado = true; };
    this.isMuted = () => !!__yt.muted;
    this.getIframe = () => f;
    this.stopVideo = () => { self._s = 5; };
    this.playVideo = () => { __yt.plays++; if (!cfg.nuncaToca && !cfg.semRetomar && self._vid && self._s !== 1 && self._s !== 3 && (!cfg.bloqueiaSom || __yt.muted || liberado)) setTimeout(() => { if (vivo) tocar(); }, 60); };
    this.pauseVideo = () => { if (self._s === 1) { self._ini = self.getCurrentTime(); self._s = 2; opts.events.onStateChange({ data: 2 }); } };
    this.destroy = () => { vivo = false; __yt.destroyed++; f.remove(); };
    this._fim = () => { __yt.fins++; self._s = 0; opts.events.onStateChange({ data: 0 }); };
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
  if (opcoes.servidores) await ctx.addInitScript(`window.MINHA_TV_SERVIDORES = ${JSON.stringify(opcoes.servidores)};`);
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
