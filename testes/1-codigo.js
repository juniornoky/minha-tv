// Teste 1: o código em si (sintaxe, variáveis, HTML e CSS)
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.join(__dirname, '..');
const ler = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8');
let falhas = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) falhas++; };

(async () => {
  console.log('Sintaxe JavaScript:');
  for (const f of ['catalogo.js', 'formatos.js', 'grade.js', 'app.js', 'conexao.js']) {
    try { new vm.Script(ler(f), { filename: f }); ok(true, f); } catch (e) { ok(false, f + ': ' + e.message); }
  }

  console.log('ESLint (variáveis inexistentes, código morto, erros comuns):');
  const { ESLint } = require('eslint'); const js = require('@eslint/js'); const globals = require('globals');
  const eslint = new ESLint({ cwd: RAIZ, overrideConfigFile: true, overrideConfig: [js.configs.recommended, {
    languageOptions: { ecmaVersion: 2022, sourceType: 'script', globals: { ...globals.browser, YT: 'readonly', module: 'readonly', Conexao: 'readonly', qrcode: 'readonly' } },
    rules: { 'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }], 'no-empty': ['error', { allowEmptyCatch: true }], eqeqeq: ['error', 'smart'], 'no-implicit-globals': 'error' }
  }] });
  const res = await eslint.lintFiles(['catalogo.js', 'formatos.js', 'grade.js', 'app.js', 'conexao.js']);
  for (const r of res) {
    const msgs = r.messages.filter((m) => m.severity === 2);
    ok(!msgs.length, path.basename(r.filePath) + (msgs.length ? ': ' + msgs.map((m) => `linha ${m.line}: ${m.message} (${m.ruleId})`).join(' | ') : ''));
  }

  console.log('HTML (html-validate):');
  const { HtmlValidate } = require('html-validate');
  const hv = new HtmlValidate({ extends: ['html-validate:recommended'], rules: { 'no-inline-style': 'off', 'prefer-native-element': 'off' } });
  for (const f of ['index.html', 'verificar.html', 'controle.html', 'tv/index.html']) {
    const rel = await hv.validateString(ler(f), f);
    const erros = rel.results.flatMap((r) => r.messages);
    ok(!erros.length, f + (erros.length ? ': ' + erros.map((m) => `linha ${m.line}: ${m.message} (${m.ruleId})`).join(' | ') : ''));
  }
  // os scripts de dentro das páginas também passam pelo ESLint
  for (const f of ['verificar.html', 'controle.html']) {
    const dentro = ler(f).match(/<script>([\s\S]*?)<\/script>/)[1];
    const r2 = await eslint.lintText(dentro, { filePath: path.join(RAIZ, f.replace('.html', '-script.js')) });
    const m2 = r2[0].messages.filter((m) => m.severity === 2);
    ok(!m2.length, 'script do ' + f + (m2.length ? ': ' + m2.map((m) => `linha ${m.line}: ${m.message}`).join(' | ') : ''));
  }

  console.log('CSS (css-tree):');
  const csstree = require('css-tree');
  const css = ler('estilo.css'); const parseErros = [];
  const ast = csstree.parse(css, { positions: true, onParseError: (e) => parseErros.push(`linha ${e.line}: ${e.message}`) });
  ok(!parseErros.length, 'estilo.css sem erro de escrita' + (parseErros.length ? ': ' + parseErros.join(' | ') : ''));
  const suspeitos = [];
  csstree.walk(ast, { visit: 'Declaration', enter(d) {
    if (d.property.startsWith('--') || d.property.startsWith('-webkit-')) return;
    const m = csstree.lexer.matchDeclaration(d);
    if (m.error && !/cqw|dvh|env\(|light-dark|container|var\(/.test(csstree.generate(d))) suspeitos.push(`linha ${d.loc.start.line}: ${csstree.generate(d).slice(0, 70)}`);
  } });
  ok(!suspeitos.length, 'propriedades e valores reconhecidos' + (suspeitos.length ? ':\n      ' + suspeitos.join('\n      ') : ''));

  console.log(falhas ? `\n${falhas} FALHA(S)` : '\nCÓDIGO OK');
  process.exitCode = falhas ? 1 : 0;
})();
