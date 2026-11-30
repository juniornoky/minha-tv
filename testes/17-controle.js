// Teste 17: controle no celular, conexão a fundo ("digito o código e o botão Conectar não vai")
// Servidores MQTT locais no lugar dos públicos: A e B funcionam, "buraco" aceita e nunca responde
// (rede que engole a conexão), "morto" nem existe. Relógio errado na TV, servidor sem mensagem guardada,
// TV fechada sem avisar, código digitado com a conexão automática ainda tentando o código antigo…
const { servidor, navegador, brokerLocal, pagina, placar } = require('./util');
const { ok, secao, fim } = placar('CONTROLE A FUNDO');
const PORTA = 8796, URL = `http://localhost:${PORTA}/`;
const ate = async (p, fn, arg, ms = 6000) => { try { await p.waitForFunction(fn, arg, { timeout: ms }); return true; } catch (e) { return false; } };
const semErros = (p, onde) => ok(!p.erros.length, onde + ': nenhum erro de JavaScript' + (p.erros.length ? ' → ' + [...new Set(p.erros)].slice(0, 3).join(' | ') : ''));
const relogio = (ms) => `{ const n = Date.now; Date.now = () => n() + ${ms}; }`;
const conectado = (c) => ate(c, () => document.querySelector('#ponto').classList.contains('on') && /TV|Canal|desligada/.test(document.querySelector('#status').textContent), null, 12000);

(async () => {
  const srv = await servidor(PORTA);
  const A = await brokerLocal(8797), B = await brokerLocal(8798);
  const { WebSocketServer } = require('ws');
  const buraco = new WebSocketServer({ port: 8799 });           // aceita e fica mudo (firewall que engole)
  await new Promise((r) => buraco.on('listening', r));
  const BURACO = 'ws://localhost:8799', MORTO = 'ws://localhost:8795';
  const b = await navegador();
  const abertas = [];
  const tv = async (servs, extra = {}) => {
    const p = await pagina(b, Object.assign({ contexto: { viewport: { width: 1280, height: 720 } }, servidores: servs }, extra));
    abertas.push(p); await p.goto(URL + 'tv/');
    await ate(p, () => /^\d{4}$/.test(document.querySelector('#tvCodigo').textContent.trim()), null, 15000);
    return p;
  };
  const cod = async (p) => (await p.textContent('#tvCodigo')).trim();
  const cel = async (servs, extra = {}, url = 'controle.html') => {
    const p = await pagina(b, Object.assign({ contexto: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, servidores: servs }, extra));
    abertas.push(p); await p.goto(URL + url); await p.waitForTimeout(300);
    return p;
  };
  const fechar = async () => { while (abertas.length) { const p = abertas.pop(); await p.context().close().catch(() => {}); } };
  const tvLiga = async (t, c) => { if (!(await c.click('.ct-power', { timeout: 3000 }).then(() => true, () => false))) return false; return ate(t, () => !!document.querySelector('.tv.ligada'), null, 5000); };

  try {
    secao('Básico: digitar o código e conectar');
    {
      const t = await tv([A.url]); const c = await cel([A.url]); const k = await cod(t);
      ok(await c.evaluate(() => document.querySelector('#dlgCodigo').open), 'controle abre pedindo o código');
      await c.fill('#codigo', k);
      const fb = await c.evaluate(() => { const d = document.querySelector('#dlgCodigo'); return d.open ? d.innerText : 'fechou'; });
      ok(/Conectando|fechou/.test(fb), 'logo depois de digitar, a própria janela mostra "Conectando…" (não fica parada sem resposta)');
      const t0 = Date.now();
      ok(await conectado(c), 'conecta');
      ok(Date.now() - t0 < 4000, `conecta rápido (${Date.now() - t0} ms)`);
      ok(await tvLiga(t, c), 'botão ⏻ do celular liga a TV');
      semErros(c, 'controle'); semErros(t, 'TV');
      await fechar();
    }

    secao('Botão Conectar:');
    {
      const t = await tv([A.url]); const c = await cel([A.url]); const k = await cod(t);
      await c.click('#codigo'); await c.keyboard.type(k.slice(0, 3)); await c.click('#btConectar');
      ok(/4 números/.test(await c.textContent('#codErro')), 'com 3 números, o botão avisa que faltam números');
      ok(await c.evaluate(() => document.activeElement === document.querySelector('#codigo')), 'e volta o cursor para o campo do código');
      await c.click('#codigo'); await c.keyboard.type(k.slice(3));        // o 4º número já conecta sozinho…
      await c.click('#btConectar', { timeout: 1000 }).catch(() => {});   // …e a pessoa ainda aperta Conectar
      const rotulo = await c.evaluate(() => { const bt = document.querySelector('#btConectar'); return bt.offsetParent ? bt.textContent : 'fechou'; });
      ok(/Conectando|fechou/.test(rotulo), `enquanto conecta, o botão diz "Conectando…" (estava: "${rotulo}")`);
      ok(await conectado(c), 'apertar Conectar depois do 4º número não atrapalha: conecta');
      await fechar();
      const t2 = await tv([A.url]); const c2 = await cel([A.url]); const k2 = await cod(t2);
      await c2.click('#codigo'); await c2.keyboard.insertText('Código: ' + k2.slice(0, 2) + ' ' + k2.slice(2));
      ok(await conectado(c2), 'código colado com texto e espaço ("Código: 12 34") também conecta');
      await fechar();
      const t3 = await tv([A.url]); const c3 = await cel([A.url]); const k3 = await cod(t3);
      await c3.fill('#codigo', k3);
      for (let i = 0; i < 4; i++) await c3.click('#btConectar', { force: true, timeout: 500 }).catch(() => {});
      ok(await conectado(c3), 'apertar Conectar várias vezes seguidas: conecta uma vez só');
      ok(await tvLiga(t3, c3), 'e os botões funcionam');
      semErros(c3, 'vários toques');
      await fechar();
    }

    secao('Código errado:');
    {
      await tv([A.url]); const c = await cel([A.url]);
      const t0 = Date.now();
      await c.fill('#codigo', '0000');
      ok(await ate(c, () => /não encontrad/i.test(document.querySelector('#codErro').textContent), null, 12000), 'código que não existe: avisa "Código não encontrado"');
      ok(Date.now() - t0 < 9000, `e avisa logo (${Date.now() - t0} ms)`);
      ok(await c.evaluate(() => { const bt = document.querySelector('#btConectar'); return !bt.disabled && /Conectar/.test(bt.textContent); }), 'botão volta a ficar pronto para tentar de novo');
      await fechar();
    }

    secao('Relógio errado na TV (TV box com hora ou fuso trocado):');
    for (const [nome, ms] of [['3 horas adiantado', 3 * 3600e3], ['3 horas atrasado', -3 * 3600e3], ['1 dia atrasado', -86400e3]]) {
      const t = await tv([A.url], { antes: relogio(ms) }); const c = await cel([A.url]); const k = await cod(t);
      await c.fill('#codigo', k);
      ok(await conectado(c), `TV com relógio ${nome}: conecta`);
      ok(await tvLiga(t, c), `TV com relógio ${nome}: comandos chegam`);
      await fechar();
    }
    {
      const t = await tv([A.url]); const c = await cel([A.url], { antes: relogio(2 * 3600e3) }); const k = await cod(t);
      await c.fill('#codigo', k);
      ok(await conectado(c), 'celular com relógio errado: conecta');
      await fechar();
    }

    secao('Servidores de mensagem com problema:');
    {
      const t = await tv([B.url]); const c = await cel([BURACO, A.url, B.url]); const k = await cod(t);
      const t0 = Date.now(); await c.fill('#codigo', k);
      ok(await conectado(c), 'primeiro servidor engole a conexão e a TV está no terceiro: conecta');
      ok(Date.now() - t0 < 5000, `sem esperar servidor por servidor (${Date.now() - t0} ms)`);
      await fechar();
    }
    {
      const t = await tv([MORTO, BURACO, A.url]); const k = await cod(t);
      ok(/^\d{4}$/.test(k), 'TV acha um servidor bom mesmo com os primeiros fora do ar');
      const c = await cel([MORTO, BURACO, A.url]); await c.fill('#codigo', k);
      ok(await conectado(c) && await tvLiga(t, c), 'e o celular conecta e manda comandos');
      await fechar();
    }
    {
      const t = await tv([A.url, B.url]); const k = await cod(t);
      const c = await cel([B.url]); await c.fill('#codigo', k);
      ok(await conectado(c), 'celular só alcança o 2º servidor (rede diferente da TV): conecta mesmo assim');
      ok(await tvLiga(t, c), 'e manda comandos');
      await fechar();
    }
    {
      // servidor que não guarda a mensagem de presença da TV (alguns públicos limitam isso)
      const t = await tv([A.url]); const k = await cod(t);
      await t.evaluate((k) => new Promise((ok) => {
        const ws = new WebSocket(window.MINHA_TV_SERVIDORES[0], ['mqtt']); ws.binaryType = 'arraybuffer';
        const e = new TextEncoder(), s = (x) => { const u = e.encode(x); return [u.length >> 8, u.length & 255, ...u]; };
        const pk = (t, c) => new Uint8Array([t, c.length, ...c]);
        ws.onopen = () => ws.send(pk(0x10, [...s('MQTT'), 4, 2, 0, 30, ...s('limpador')]));
        ws.onmessage = () => { ws.send(pk(0x31, [...s('minhatv/v1/' + k + '/tv')])); setTimeout(() => { ws.close(); ok(); }, 200); };
      }), k);
      const c = await cel([A.url]); await c.fill('#codigo', k);
      ok(await conectado(c), 'servidor sem a presença guardada: conecta (a TV responde na hora)');
      await fechar();
    }

    secao('TV fechada sem avisar (presença velha ficou no servidor):');
    {
      const t = await tv([A.url]); const k = await cod(t);
      await t.context().close(); abertas.splice(abertas.indexOf(t), 1);
      // TV que caiu sem conseguir apagar a presença (luz acabou, aba congelada): fica uma presença "fresca" no servidor
      const c0 = await cel([A.url]);
      await c0.evaluate((k) => new Promise((ok) => {
        const ws = new WebSocket(window.MINHA_TV_SERVIDORES[0], ['mqtt']); ws.binaryType = 'arraybuffer';
        const e = new TextEncoder(), s = (x) => { const u = e.encode(x); return [u.length >> 8, u.length & 255, ...u]; };
        const corpo = [...s('minhatv/v1/' + k + '/tv'), ...e.encode(JSON.stringify({ t: Date.now(), id: 'tv-fantasma00' }))];
        const con = [...s('MQTT'), 4, 2, 0, 30, ...s('fantasma0')];
        ws.onopen = () => ws.send(new Uint8Array([0x10, con.length, ...con]));
        ws.onmessage = () => { ws.send(new Uint8Array([0x31, corpo.length, ...corpo])); setTimeout(() => { ws.close(); ok(); }, 200); };
      }), k);
      const c = await cel([A.url]); await c.fill('#codigo', k);
      const achou = await ate(c, () => /não encontrad/i.test(document.querySelector('#codErro').textContent) || document.querySelector('#ponto').classList.contains('on'), null, 12000);
      ok(achou && !(await c.evaluate(() => document.querySelector('#ponto').classList.contains('on'))), 'não finge que conectou numa TV que já foi fechada: diz "não encontrado"');
      await fechar();
    }

    secao('Conexão automática com a TV antiga ainda tentando:');
    {
      const t = await tv([A.url]); const k = await cod(t);
      const velho = k === '9999' ? '9998' : '9999';
      const c = await cel([BURACO, A.url], { antes: `localStorage.setItem('minhatv:tv', JSON.stringify({ codigo: '${velho}', servidor: 0, t: Date.now() }))` });
      ok(/Conectando/.test(await c.textContent('#status')), `ao abrir, tenta sozinho a última TV usada (${velho})`);
      await c.click('#bolha'); await c.fill('#codigo', k);
      await c.click('#btConectar', { timeout: 1000 }).catch(() => {});
      ok(await conectado(c), 'digitar o código novo enquanto isso: conecta na TV nova (não fica ignorando o botão)');
      ok(await tvLiga(t, c), 'e manda comandos para a TV certa');
      await c.waitForTimeout(7000);
      ok(await c.evaluate(() => document.querySelector('#ponto').classList.contains('on') && !document.querySelector('#dlgCodigo').open), 'a tentativa antiga, quando termina, não derruba a conexão nova');
      semErros(c, 'troca de código');
      await fechar();
    }

    secao('QR code e TV recarregada:');
    {
      const t = await tv([A.url, B.url]); const k = await cod(t);
      const c = await cel([A.url, B.url], {}, `controle.html?c=${k}&s=1`);
      ok(await conectado(c), 'QR code (link com o código) conecta sozinho');
      await t.reload(); await ate(t, () => /^\d{4}$/.test(document.querySelector('#tvCodigo').textContent.trim()), null, 15000);
      ok(await cod(t) === k, 'TV recarregada mantém o mesmo código');
      ok(await ate(c, () => document.querySelector('#ponto').classList.contains('on') && !/procurando|saiu/.test(document.querySelector('#status').textContent), null, 20000), 'controle volta sozinho depois que a TV recarrega');
      ok(await tvLiga(t, c), 'e continua mandando comandos');
      semErros(c, 'QR e recarga');
      await fechar();
    }
  } catch (e) {
    ok(false, 'erro inesperado: ' + (e && e.stack || e));
  } finally {
    await fechar(); await b.close(); srv.close(); buraco.close(); await A.fechar(); await B.fechar();
    fim();
  }
})();
