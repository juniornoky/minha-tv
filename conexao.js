/*
  CONEXÃO TV ⇄ CELULAR
  --------------------
  O celular vira o controle remoto da TV. Não precisa de servidor próprio:
  a TV e o celular se encontram num servidor de mensagens público e gratuito (MQTT),
  usando um código de 4 números. A TV entra em todos os servidores que conseguir, e o celular
  procura em todos ao mesmo tempo: se um estiver fora do ar ou lento, os outros resolvem.

  Tópicos (prefixo minhatv/v1/<código>/):
    tv     → a TV avisa que está no ar (fica guardado no servidor, renovado a cada minuto)
    cmd    → comandos do celular para a TV ("ping" = tem alguém aí? · a TV responde em "oi")
    oi     → resposta AO VIVO da TV ao ping: é assim que o celular sabe que a TV está ligada
             (sem depender do relógio da TV, que em TV box costuma estar errado)
    estado → o que a TV está mostrando (para o celular exibir)
*/
(function (raiz) {
  'use strict';
  const SERVIDORES = raiz.MINHA_TV_SERVIDORES || [
    'wss://broker.hivemq.com:8884/mqtt',
    'wss://broker.emqx.io:8084/mqtt',
    'wss://test.mosquitto.org:8081'
  ];
  const PREFIXO = 'minhatv/v1/';
  const VALIDADE = 10 * 60e3;   // presença mais velha que isso = TV que fechou sem avisar
  const enc = new TextEncoder(), dec = new TextDecoder();

  /* ---------- cliente MQTT 3.1.1 mínimo (só o que a TV precisa, QoS 0) ---------- */
  const tamanho = (n) => { const b = []; do { let x = n % 128; n = Math.floor(n / 128); if (n > 0) x |= 128; b.push(x); } while (n > 0); return b; };
  const texto = (s) => { const u = enc.encode(s); return [u.length >> 8, u.length & 255, ...u]; };
  const pacote = (tipo, corpo) => new Uint8Array([tipo, ...tamanho(corpo.length), ...corpo]);
  const casa = (filtro, topico) => filtro === topico || (filtro.endsWith('/#') && topico.startsWith(filtro.slice(0, -1)));

  function conectar(url, idCliente, limite) {
    return new Promise((ok, falha) => {
      let ws;
      try { ws = new WebSocket(url, ['mqtt']); } catch (e) { falha(e); return; }
      ws.binaryType = 'arraybuffer';
      const ouvintes = new Map();
      let buf = new Uint8Array(0), pronto = false, numero = 1, ping = null, caiu = false;
      const proximo = () => { numero = (numero % 65535) + 1; return numero; };
      const cli = {
        url,
        aoCair: null,
        get aberto() { return pronto && ws.readyState === 1; },
        publicar(topico, msg, reter) {
          if (ws.readyState !== 1) return false;
          const dados = msg == null ? '' : typeof msg === 'string' ? msg : JSON.stringify(msg);
          ws.send(pacote(0x30 | (reter ? 1 : 0), [...texto(topico), ...enc.encode(dados)]));
          return true;
        },
        assinar(topico, fn) {
          ouvintes.set(topico, fn);
          const id = proximo();
          if (ws.readyState === 1) ws.send(pacote(0x82, [id >> 8, id & 255, ...texto(topico), 0]));
        },
        cancelar(topico) {
          ouvintes.delete(topico);
          const id = proximo();
          if (ws.readyState === 1) ws.send(pacote(0xa2, [id >> 8, id & 255, ...texto(topico)]));
        },
        sair() { clearInterval(ping); cli.aoCair = null; try { ws.send(new Uint8Array([0xe0, 0])); } catch (e) {} try { ws.close(); } catch (e) {} }
      };
      const tempo = setTimeout(() => { try { ws.close(); } catch (e) {} falha(new Error('tempo esgotado')); }, limite || 6000);
      ws.onopen = () => ws.send(pacote(0x10, [...texto('MQTT'), 4, 0x02, 0, 40, ...texto(idCliente)]));
      ws.onmessage = (ev) => {
        const novo = new Uint8Array(ev.data);
        const junto = new Uint8Array(buf.length + novo.length); junto.set(buf); junto.set(novo, buf.length); buf = junto;
        while (buf.length >= 2) {
          let mult = 1, tam = 0, i = 1, b;
          do { if (i >= buf.length) return; b = buf[i++]; tam += (b & 127) * mult; mult *= 128; } while (b & 128);
          if (buf.length < i + tam) return;
          const tipo = buf[0], corpo = buf.slice(i, i + tam);
          buf = buf.slice(i + tam);
          if (tipo >> 4 === 2) {                       // CONNACK
            clearTimeout(tempo);
            if (corpo[1] === 0) {
              pronto = true;
              ping = setInterval(() => { try { ws.send(new Uint8Array([0xc0, 0])); } catch (e) {} }, 25000);
              ok(cli);
            } else { falha(new Error('servidor recusou (' + corpo[1] + ')')); try { ws.close(); } catch (e) {} }
          } else if (tipo >> 4 === 3) {                // PUBLISH
            const qos = (tipo >> 1) & 3, retido = !!(tipo & 1);
            const tl = (corpo[0] << 8) | corpo[1];
            const topico = dec.decode(corpo.subarray(2, 2 + tl));
            const msg = dec.decode(corpo.subarray(2 + tl + (qos ? 2 : 0)));
            ouvintes.forEach((fn, filtro) => { if (casa(filtro, topico)) { try { fn(msg, retido, topico); } catch (e) {} } });
          }
        }
      };
      const fechou = () => {
        clearInterval(ping); clearTimeout(tempo);
        if (!pronto) { falha(new Error('sem conexão')); return; }
        pronto = false;
        if (!caiu) { caiu = true; const f = cli.aoCair; cli.aoCair = null; if (f) f(); }
      };
      ws.onclose = fechou; ws.onerror = fechou;
    });
  }

  const aleatorio = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => (b % 36).toString(36)).join('');
  const ler = (msg) => { try { return msg ? JSON.parse(msg) : null; } catch (e) { return null; } };
  const viva = (p, meuId) => p && p.id !== meuId && Math.abs(Date.now() - p.t) < VALIDADE;

  // "Tem uma TV com este código aí?": manda um ping e espera a TV responder AO VIVO no tópico "oi".
  // Não depende do relógio da TV (TV box costuma estar com a hora ou o fuso errado) nem do servidor
  // guardar mensagens. aceitarPresenca: também conta a presença guardada com hora recente (usado pela
  // TV para não pegar o código de outra TV com a página antiga, que ainda não responde ao ping).
  function procurarTV(cli, codigo, meuId, espera, aceitarPresenca) {
    return new Promise((ok) => {
      const base = PREFIXO + codigo + '/', n = aleatorio(10);
      let rep = null;
      const fim = (v) => { clearTimeout(t); clearInterval(rep); cli.cancelar(base + 'oi'); if (aceitarPresenca) cli.cancelar(base + 'tv'); ok(v); };
      const t = setTimeout(() => fim(false), espera);
      cli.assinar(base + 'oi', (msg) => { const j = ler(msg); if (j && j.n === n && j.id !== meuId) fim(true); });
      if (aceitarPresenca) cli.assinar(base + 'tv', (msg) => { if (viva(ler(msg), meuId)) fim(true); });
      const perguntar = () => cli.publicar(base + 'cmd', { c: 'ping', n, de: meuId });
      perguntar(); rep = setInterval(perguntar, 700);
    });
  }

  /* ---------- lado da TV ---------- */
  // A TV entra em TODOS os servidores que conseguir, ao mesmo tempo: o celular acha a TV em qualquer um
  // (útil quando o celular está noutra rede, ou um servidor público está lento ou fora do ar).
  // opc: { anterior: {codigo, id}, aoComando(c, g), aoCair() }
  async function abrirTV(opc) {
    opc = opc || {};
    const ant = opc.anterior || {};
    const meuId = ant.id && /^tv-[a-z0-9]{10}$/.test(ant.id) ? ant.id : 'tv-' + aleatorio(10);
    const tentativas = SERVIDORES.map((url, i) => conectar(url, meuId, 8000).then((cli) => ({ cli, i }), () => null));
    // espera o primeiro servidor responder e dá mais um instante para os outros
    const prontos = [];
    await new Promise((ok) => {
      let faltam = tentativas.length, t = null;
      tentativas.forEach((pr) => pr.then((r) => {
        faltam--;
        if (r) { prontos.push(r); if (!t) t = setTimeout(ok, 1200); }
        if (!faltam) { clearTimeout(t); ok(); }
      }));
    });
    if (!prontos.length) throw new Error('sem servidor de mensagens');
    let codigo = null;
    const livre = async (c) => !(await Promise.all(prontos.map((r) => procurarTV(r.cli, c, meuId, 900, true)))).some(Boolean);
    for (let k = 0; k < 8 && !codigo; k++) {
      const c = k === 0 && /^\d{4}$/.test(ant.codigo || '') ? ant.codigo : String(1000 + Math.floor(Math.random() * 9000));
      if (await livre(c)) codigo = c;
    }
    if (!codigo) { prontos.forEach((r) => r.cli.sair()); throw new Error('nenhum código livre'); }
    const base = PREFIXO + codigo + '/';
    const ativos = new Map();      // servidor -> cliente
    let fechada = false, ultimoEstado = null, renovar = null;
    const anunciar = (cli) => cli.publicar(base + 'tv', { t: Date.now(), id: meuId }, true);
    const religar = (i, depois) => setTimeout(() => {
      if (fechada || ativos.has(i)) return;
      conectar(SERVIDORES[i], meuId, 8000).then((cli) => { if (fechada || ativos.has(i)) cli.sair(); else entrarNo(cli, i); }, () => religar(i, 60e3));
    }, depois);
    function entrarNo(cli, i) {
      ativos.set(i, cli);
      anunciar(cli);
      cli.assinar(base + 'cmd', (msg) => {
        const j = ler(msg);
        if (!j || typeof j.c !== 'string' || j.c.length >= 20) return;
        if ((j.c === 'ping' || j.c === 'hello') && typeof j.n === 'string') cli.publicar(base + 'oi', { n: j.n.slice(0, 20), id: meuId });
        if (j.c === 'ping') return;    // só "tem alguém aí?": não é um comando
        if (opc.aoComando) opc.aoComando(j.c, typeof j.g === 'string' ? j.g.slice(0, 20) : '', String(j.de || '').slice(0, 20));
      });
      if (ultimoEstado) cli.publicar(base + 'estado', ultimoEstado, true);
      cli.aoCair = () => {
        ativos.delete(i);
        if (fechada) return;
        if (ativos.size) { religar(i, 5000); return; }          // ainda está em outro servidor: volta a este depois
        fechada = true; clearInterval(renovar);                  // caiu de todos: quem abriu a sala decide o que fazer
        if (opc.aoCair) opc.aoCair();
      };
    }
    prontos.forEach((r) => entrarNo(r.cli, r.i));
    // servidores que responderam depois (ou não responderam: tenta de novo mais tarde)
    tentativas.forEach((pr, i) => pr.then((r) => {
      if (r && prontos.includes(r)) return;
      if (!r) { religar(i, 60e3); return; }
      if (fechada || ativos.has(i)) r.cli.sair(); else entrarNo(r.cli, i);
    }));
    renovar = setInterval(() => ativos.forEach(anunciar), 60e3);
    const sala = {
      codigo, id: meuId, servidor: Math.min(...prontos.map((r) => r.i)),
      link(paginaBase) { return paginaBase + 'controle.html?c=' + codigo + (sala.servidor ? '&s=' + sala.servidor : ''); },
      estado(obj) { ultimoEstado = Object.assign({ t: Date.now() }, obj); ativos.forEach((cli) => cli.publicar(base + 'estado', ultimoEstado, true)); },
      fechar() {
        if (fechada) return; fechada = true;
        clearInterval(renovar);
        ativos.forEach((cli) => { cli.publicar(base + 'tv', '', true); cli.publicar(base + 'estado', '', true); cli.sair(); });
        ativos.clear();
      }
    };
    return sala;
  }

  /* ---------- lado do celular ---------- */
  // Procura a TV em todos os servidores AO MESMO TEMPO e fica com o primeiro em que ela responder.
  // opc: { aoEstado(estado|null), aoSumir(), aoCair() }
  function entrar(codigo, opc) {
    opc = opc || {};
    if (!/^\d{4}$/.test(codigo)) return Promise.reject(Object.assign(new Error('código inválido'), { tipo: 'codigo' }));
    const meuId = 'cel-' + aleatorio(10), base = PREFIXO + codigo + '/';
    return new Promise((ok, falha) => {
      let faltam = SERVIDORES.length, algumServidor = false, feito = false;
      const abertos = [];
      const desistiu = () => {
        if (--faltam > 0 || feito) return;
        feito = true;
        falha(Object.assign(new Error(algumServidor ? 'código não encontrado' : 'sem conexão'), { tipo: algumServidor ? 'codigo' : 'rede' }));
      };
      SERVIDORES.forEach((url, i) => {
        conectar(url, meuId, 6000).then((cli) => {
          if (feito) { cli.sair(); return; }
          algumServidor = true; abertos.push(cli);
          procurarTV(cli, codigo, meuId, 3500, false).then((achou) => {
            if (!achou) { cli.sair(); desistiu(); return; }
            if (feito) { cli.sair(); return; }
            feito = true;
            abertos.forEach((o) => { if (o !== cli) o.sair(); });
            cli.assinar(base + 'estado', (msg) => { if (opc.aoEstado) opc.aoEstado(ler(msg)); });
            cli.assinar(base + 'tv', (msg) => { if (!msg && opc.aoSumir) opc.aoSumir(); });
            cli.aoCair = () => { if (opc.aoCair) opc.aoCair(); };
            const ctrl = {
              codigo, servidor: i,
              enviar(c, g) { return cli.publicar(base + 'cmd', { c, g: g == null ? '' : String(g), de: meuId }); },
              sair() { cli.sair(); }
            };
            ctrl.enviar('hello');
            ok(ctrl);
          });
        }, desistiu);
      });
    });
  }

  raiz.Conexao = { abrirTV, entrar, SERVIDORES };
})(this);
