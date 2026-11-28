/*
  CONEXÃO TV ⇄ CELULAR
  --------------------
  O celular vira o controle remoto da TV. Não precisa de servidor próprio:
  a TV e o celular se encontram num servidor de mensagens público e gratuito (MQTT),
  usando um código de 4 números. Se um servidor estiver fora do ar, tenta o próximo.

  Tópicos (prefixo minhatv/v1/<código>/):
    tv     → a TV avisa que está no ar (fica guardado no servidor, renovado a cada minuto)
    cmd    → comandos do celular para a TV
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

  // Espera a presença guardada de uma TV (ou nada) por alguns instantes.
  function presenca(cli, codigo, espera) {
    return new Promise((ok) => {
      const topico = PREFIXO + codigo + '/tv';
      const fim = (v) => { clearTimeout(t); cli.cancelar(topico); ok(v); };
      const t = setTimeout(() => fim(null), espera);
      cli.assinar(topico, (msg) => { const p = ler(msg); fim(p && p.t ? p : null); });
    });
  }
  const viva = (p, meuId) => p && p.id !== meuId && Math.abs(Date.now() - p.t) < VALIDADE;

  async function primeiroServidor(idCliente, preferido) {
    const ordem = SERVIDORES.map((_, i) => i);
    if (preferido > 0 && preferido < SERVIDORES.length) { ordem.splice(preferido, 1); ordem.unshift(preferido); }
    for (const i of ordem) {
      try { return { cli: await conectar(SERVIDORES[i], idCliente), indice: i }; } catch (e) { /* tenta o próximo */ }
    }
    throw new Error('sem servidor de mensagens');
  }

  /* ---------- lado da TV ---------- */
  // opc: { anterior: {codigo, id, servidor}, aoComando(c, g), aoCair() }
  async function abrirTV(opc) {
    opc = opc || {};
    const ant = opc.anterior || {};
    const meuId = ant.id && /^tv-[a-z0-9]{10}$/.test(ant.id) ? ant.id : 'tv-' + aleatorio(10);
    const { cli, indice } = await primeiroServidor(meuId, ant.servidor | 0);
    let codigo = null;
    for (let k = 0; k < 8 && !codigo; k++) {
      const c = k === 0 && /^\d{4}$/.test(ant.codigo || '') ? ant.codigo : String(1000 + Math.floor(Math.random() * 9000));
      if (!viva(await presenca(cli, c, 900), meuId)) codigo = c;
    }
    if (!codigo) { cli.sair(); throw new Error('nenhum código livre'); }
    const base = PREFIXO + codigo + '/';
    const anunciar = () => cli.publicar(base + 'tv', { t: Date.now(), id: meuId }, true);
    anunciar();
    const renovar = setInterval(anunciar, 60e3);
    cli.assinar(base + 'cmd', (msg) => {
      const j = ler(msg);
      if (j && typeof j.c === 'string' && j.c.length < 20 && opc.aoComando) opc.aoComando(j.c, typeof j.g === 'string' ? j.g.slice(0, 20) : '', String(j.de || '').slice(0, 20));
    });
    let fechada = false;
    const sala = {
      codigo, id: meuId, servidor: indice,
      link(paginaBase) { return paginaBase + 'controle.html?c=' + codigo + (indice ? '&s=' + indice : ''); },
      estado(obj) { cli.publicar(base + 'estado', Object.assign({ t: Date.now() }, obj), true); },
      fechar() {
        if (fechada) return; fechada = true;
        clearInterval(renovar);
        cli.publicar(base + 'tv', '', true); cli.publicar(base + 'estado', '', true);
        cli.sair();
      }
    };
    cli.aoCair = () => { clearInterval(renovar); fechada = true; if (opc.aoCair) opc.aoCair(); };
    return sala;
  }

  /* ---------- lado do celular ---------- */
  // opc: { servidor, aoEstado(estado|null), aoSumir(), aoCair() }
  async function entrar(codigo, opc) {
    opc = opc || {};
    if (!/^\d{4}$/.test(codigo)) throw Object.assign(new Error('código inválido'), { tipo: 'codigo' });
    const meuId = 'cel-' + aleatorio(10);
    const ordem = SERVIDORES.map((_, i) => i);
    const pref = opc.servidor | 0;
    if (pref > 0 && pref < SERVIDORES.length) { ordem.splice(pref, 1); ordem.unshift(pref); }
    let algumServidor = false;
    for (const i of ordem) {
      let cli;
      try { cli = await conectar(SERVIDORES[i], meuId); } catch (e) { continue; }
      algumServidor = true;
      if (!viva(await presenca(cli, codigo, 2500), meuId)) { cli.sair(); continue; }
      const base = PREFIXO + codigo + '/';
      cli.assinar(base + 'estado', (msg) => { if (opc.aoEstado) opc.aoEstado(ler(msg)); });
      cli.assinar(base + 'tv', (msg) => { if (!msg && opc.aoSumir) opc.aoSumir(); });
      cli.aoCair = () => { if (opc.aoCair) opc.aoCair(); };
      const ctrl = {
        codigo, servidor: i,
        enviar(c, g) { return cli.publicar(base + 'cmd', { c, g: g == null ? '' : String(g), de: meuId }); },
        sair() { cli.sair(); }
      };
      ctrl.enviar('hello');
      return ctrl;
    }
    throw Object.assign(new Error(algumServidor ? 'código não encontrado' : 'sem conexão'), { tipo: algumServidor ? 'codigo' : 'rede' });
  }

  raiz.Conexao = { abrirTV, entrar, SERVIDORES };
})(this);
