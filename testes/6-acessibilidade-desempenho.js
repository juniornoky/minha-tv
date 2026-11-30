// Teste 6: acessibilidade (axe-core) e desempenho (peso, tempo de carregar, travadas)
const fs = require('fs'), path = require('path');
const { servidor, navegador, pagina, placar, RAIZ } = require('./util');
const { ok, secao, fim } = placar('ACESSIBILIDADE E DESEMPENHO');
const PORTA = 8774, URL = `http://localhost:${PORTA}/`;
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

(async () => {
  const srv = await servidor(PORTA); const b = await navegador();
  try {
    secao('Acessibilidade (axe-core, padrão WCAG 2.1 AA):');
    const p = await pagina(b);
    await p.goto(URL); await p.waitForTimeout(400); await p.addScriptTag({ content: AXE });
    const rodar = async (nome) => {
      const r = await p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] })).violations
        .map((v) => ({ id: v.id, impacto: v.impact, ajuda: v.help, qtd: v.nodes.length, ex: v.nodes.slice(0, 2).map((n) => n.target.join(' ')) })));
      const graves = r.filter((v) => v.impacto === 'critical' || v.impacto === 'serious');
      ok(!graves.length, `${nome}: sem problema grave` + (graves.length ? ' → ' + graves.map((v) => `${v.id} (${v.qtd}x: ${v.ajuda}; ex.: ${v.ex.join(', ')})`).join(' | ') : ''));
      const leves = r.filter((v) => !graves.includes(v));
      if (leves.length) console.log('      avisos leves: ' + leves.map((v) => `${v.id} (${v.qtd}x)`).join(', '));
    };
    for (const era of ['anos90', 'anos2000']) {
      await p.evaluate((e) => { location.hash = e; }, era); await p.waitForTimeout(500);
      await rodar(`${era} desligada`);
      await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(600); await rodar(`${era} ligada`);
      await p.click('.dock [data-acao=modos]'); await p.waitForTimeout(200); await rodar(`${era} menu de modos`); await p.keyboard.press('Escape');
      await p.keyboard.press('g'); await p.waitForTimeout(200); await rodar(`${era} guia`); await p.keyboard.press('Escape');
      await p.click('[data-acao=painel]'); await p.waitForTimeout(200); await rodar(`${era} meus vídeos`); await p.keyboard.press('Escape');
      await p.click('.botoeira [data-acao=cabo]'); await p.waitForTimeout(400); await rodar(`${era} TV a cabo`);
      await p.keyboard.press('g'); await p.waitForTimeout(200); await rodar(`${era} guia na aba TV a cabo`); await p.keyboard.press('Escape');
      await p.click('.botoeira [data-acao=cabo]'); await p.waitForTimeout(300);
      await p.click('.botoeira [data-acao=liga]'); await p.waitForTimeout(200);
    }
    for (const [nome, url] of [['controle do celular', 'controle.html'], ['modo TV', 'index.html?modo=tv']]) {
      await p.goto(URL + url); await p.waitForTimeout(500); await p.addScriptTag({ content: AXE });
      if (nome === 'controle do celular') await p.keyboard.press('Escape');
      await rodar(nome);
    }
    secao('Teclado (sem mouse):');
    const k = await pagina(b); await k.goto(URL); await k.waitForTimeout(300);
    const focos = [];
    for (let i = 0; i < 40; i++) { await k.keyboard.press('Tab'); focos.push(await k.evaluate(() => { const a = document.activeElement; return a ? (a.getAttribute('aria-label') || a.textContent.trim().slice(0, 20) || a.tagName) : ''; })); }
    const todos = ['Guia', 'Meus vídeos', 'Celular', 'Ajuda e atalhos', 'Liga e desliga', 'próximo canal', 'aumentar volume', 'Tela cheia', 'TV aberta e TV a cabo'];
    ok(todos.every((t) => focos.some((f) => f.includes(t))), 'Tab passa por todos os botões principais');
    for (let i = 0; i < 50 && await k.evaluate(() => document.activeElement.tagName !== 'BUTTON'); i++) await k.keyboard.press('Tab');
    const contorno = await k.evaluate(() => { const a = document.activeElement; const s = getComputedStyle(a); return a.tagName === 'BUTTON' && s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2; });
    ok(contorno, 'botão com foco tem contorno visível');
    ok(await k.evaluate(() => [...document.querySelectorAll('button')].every((bt) => (bt.getAttribute('aria-label') || bt.textContent).trim().length > 0)), 'todo botão tem nome (para leitor de tela)');
    ok(await k.evaluate(() => document.documentElement.lang === 'pt-BR'), 'página declarada em português');

    secao('Desempenho:');
    const arquivos = ['index.html', 'estilo.css', 'app.js', 'grade.js', 'grades.js', 'catalogo.js', 'formatos.js', 'conexao.js'];
    const peso = arquivos.reduce((s, f) => s + fs.statSync(path.join(RAIZ, f)).size, 0);
    const comprimido = arquivos.reduce((s, f) => s + require('zlib').gzipSync(fs.readFileSync(path.join(RAIZ, f))).length, 0);
    ok(peso < 350 * 1024 && comprimido < 120 * 1024, `site inteiro pesa ${(peso / 1024).toFixed(0)} KB (${(comprimido / 1024).toFixed(0)} KB comprimido, como chega pela internet; o TV 90 pesa ~2.700 KB só na página inicial)`);
    const d = await pagina(b);
    await d.goto(URL); await d.waitForTimeout(300);
    const t = await d.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; return { dom: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd) }; });
    ok(t.dom < 1500, `página pronta em ${t.dom} ms (servidor local)`);
    await d.evaluate(() => { window.__longas = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__longas.push(Math.round(e.duration)))).observe({ type: 'longtask', buffered: true }); });
    await d.click('.botoeira [data-acao=liga]');
    for (let i = 0; i < 16; i++) { await d.click('.botoeira [data-acao="canal+"]'); await d.waitForTimeout(120); }
    for (let i = 0; i < 6; i++) { await d.keyboard.press('t'); await d.waitForTimeout(300); }
    await d.keyboard.press('g'); await d.waitForTimeout(300);
    const longas = await d.evaluate(() => window.__longas);
    ok(!longas.some((x) => x > 200), `nenhuma travada perceptível ao usar (tarefas longas: ${longas.length ? longas.join(', ') + ' ms' : 'nenhuma'})`);
    const fps = await d.evaluate(() => new Promise((res) => { document.querySelector('.tela').classList.add('chiando'); let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 1000) requestAnimationFrame(f); else res(n); }; requestAnimationFrame(f); }));
    ok(fps >= 30, `chiado na tela roda liso (${fps} quadros por segundo)`);
    const heap = await d.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null);
    if (heap !== null) ok(heap < 60, `memória usada pela página: ${heap} MB`);
    ok(!p.erros.length && !k.erros.length && !d.erros.length, 'nenhum erro de JavaScript');
  } catch (e) { ok(false, 'o teste parou: ' + e.message.split('\n')[0]); }
  await b.close(); srv.close(); fim();
})();
