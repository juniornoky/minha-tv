// Teste 2: o catálogo (dados) e a grade (lógica de horário), em vários fusos horários
const path = require('path'), { execFileSync } = require('child_process');
const RAIZ = path.join(__dirname, '..');
global.window = {}; require(path.join(RAIZ, 'catalogo.js')); const CFG = window.MINHA_TV;
const G = require(path.join(RAIZ, 'grade.js'));
let falhas = 0; const problemas = [];
const ok = (c, m) => { if (!c) { falhas++; if (problemas.length < 25) problemas.push(m); } return c; };
const FUSO = process.env.TZ || 'padrão';

if (!process.env.SO_GRADE) {
  console.log('Catálogo:');
  const DIAS_OK = /^(TODOS|SEMANA|FDS|SEG_A_SAB|DOM|SEG|TER|QUA|QUI|SEX|SAB)(\|(TODOS|SEMANA|FDS|SEG_A_SAB|DOM|SEG|TER|QUA|QUI|SEX|SAB))*$/;
  const CHAVES = new Set(['id', 't', 'dias', 'h', 'per', 'kids', 'musica', 'intervalo', 'd', 'p']);
  const nCanais = CFG.tvs.map((tv) => tv.canais.length);
  ok(new Set(nCanais).size === 1, 'as duas TVs têm o mesmo número de canais: ' + nCanais.join(' x '));
  CFG.tvs.forEach((tv) => {
    const nums = tv.canais.map((c) => c.num);
    ok(new Set(nums).size === nums.length, tv.id + ': números de canal repetidos');
    ok(nums.join() === [...nums].sort((a, b) => a - b).join(), tv.id + ': canais fora de ordem');
    const vistos = new Map();
    tv.canais.forEach((c) => {
      ok(/^\d{2}$/.test(c.num) && c.nome && c.nome.length <= 20, `${tv.id} canal ${c.num}: número ou nome inválido`);
      const progs = c.videos.filter((v) => !v.intervalo), ints = c.videos.filter((v) => v.intervalo);
      ok(progs.length >= 2, `${tv.id} ${c.nome}: só ${progs.length} programa(s)`);
      ok(ints.length >= 1, `${tv.id} ${c.nome}: sem intervalo`);
      c.videos.forEach((v) => {
        const onde = `${tv.id} ${c.nome} ${v.id}`;
        ok(/^[A-Za-z0-9_-]{11}$/.test(v.id), onde + ': id inválido');
        ok(typeof v.t === 'string' && v.t.trim().length > 2 && v.t.length <= 140, onde + ': título');
        ok(!/[<>]/.test(v.t), onde + ': título com < ou >');
        Object.keys(v).forEach((k) => ok(CHAVES.has(k), onde + ': campo desconhecido "' + k + '"'));
        if (v.dias) ok(DIAS_OK.test(v.dias), onde + ': dias inválidos ' + v.dias);
        if (v.h) {
          const f = G.faixas(v.h);
          ok(f.length === v.h.split(',').length, onde + ': horário mal escrito ' + v.h);
          v.h.split(',').forEach((x) => { const [a, b] = x.split('-').map(Number); ok(a >= 0 && a <= 24 && b >= 0 && b <= 24 && a % 24 !== b % 24, onde + ': faixa inválida ' + x); });
        }
        ['kids', 'musica', 'intervalo'].forEach((k) => { if (k in v) ok(v[k] === true, onde + ': ' + k + ' deve ser true'); });
        if (v.intervalo) ok(!v.kids && !v.musica, onde + ': intervalo marcado como Kids/Música');
        ok(!vistos.has(v.id), onde + ': vídeo repetido (também em ' + vistos.get(v.id) + ')'); vistos.set(v.id, c.nome);
      });
    });
    const kids = tv.canais.flatMap((c) => c.videos.filter((v) => v.kids)).length;
    const mus = tv.canais.flatMap((c) => c.videos.filter((v) => v.musica)).length;
    ok(kids >= 8, tv.id + ': poucos vídeos Kids (' + kids + ')'); ok(mus >= 8, tv.id + ': poucos vídeos de Música (' + mus + ')');
    // cobertura: horas da semana com programa certo para aquele dia e hora
    const linhas = tv.canais.map((c) => {
      let certas = 0;
      for (const dia of G.DIAS) for (let H = 0; H < 24; H++) if (c.videos.some((v) => !v.intervalo && (v.h || v.dias) && G.casaDia(v.dias, dia) && G.casaHora(v, H))) certas++;
      return `${c.num} ${c.nome}: ${Math.round(certas / 168 * 100)}%`;
    });
    console.log(`  ${tv.rotulo}: ${tv.canais.reduce((s, c) => s + c.videos.length, 0)} vídeos, ${kids} Kids, ${mus} Música`);
    console.log('    horas da semana com programa da época marcado → ' + linhas.join(' · '));
  });
  const entre = CFG.tvs[0].canais.flatMap((c) => c.videos.map((v) => v.id)).filter((id) => CFG.tvs[1].canais.some((c) => c.videos.some((v) => v.id === id)));
  console.log('    vídeos que aparecem nas duas TVs: ' + (entre.length ? entre.join(', ') : 'nenhum'));
  console.log(problemas.length ? '  ✗ ' + problemas.join('\n  ✗ ') : '  ✓ catálogo sem problemas');
  problemas.length = 0;

  console.log('Links do YouTube (5000 textos aleatórios e maliciosos):');
  const lixo = ['', ' ', 'javascript:alert(1)', '<script>', 'https://youtu.be/', 'https://youtube.com/watch?v=abc', 'https://www.youtube.com/watch?v=dy_JHix5JRA<img>', '\u0000‮', 'a'.repeat(100000)];
  for (let i = 0; i < 5000; i++) lixo.push(Array.from({ length: Math.random() * 60 | 0 }, () => String.fromCharCode(Math.random() * 0x2fff | 0)).join(''));
  let quebrou = 0; for (const x of lixo) { try { const r = G.extrairId(x); if (r !== null && !/^[A-Za-z0-9_-]{11}$/.test(r)) quebrou++; } catch (e) { quebrou++; } }
  console.log(ok(!quebrou, 'extrairId quebrou ' + quebrou + ' vezes') ? '  ✓ nunca quebra e só devolve códigos válidos' : '  ✗ ' + problemas.pop());

  console.log('Casos extremos da grade:');
  const T0 = new Date(2026, 10, 23, 10, 0).getTime();
  const casos = [
    ['canal vazio', { num: '01', videos: [] }, (r) => r === null],
    ['só intervalos', { num: '01', videos: [{ id: 'iiiiiiiiiii', t: 'I', intervalo: true }] }, (r) => r && r.video.intervalo],
    ['um vídeo só', { num: '01', videos: [{ id: 'aaaaaaaaaaa', t: 'A' }] }, (r) => r && r.video.id === 'aaaaaaaaaaa' && r.proximo.id === 'aaaaaaaaaaa'],
    ['duração zero', { num: '01', videos: [{ id: 'aaaaaaaaaaa', t: 'A', d: 0 }] }, (r) => r && r.resta > 0],
    ['duração negativa', { num: '01', videos: [{ id: 'aaaaaaaaaaa', t: 'A', d: -50 }] }, (r) => r && r.resta > 0],
    ['duração gigante', { num: '01', videos: [{ id: 'aaaaaaaaaaa', t: 'A', d: 1e9 }, { id: 'bbbbbbbbbbb', t: 'B' }] }, (r) => r && Number.isFinite(r.inicio)],
    ['duração texto', { num: '01', videos: [{ id: 'aaaaaaaaaaa', t: 'A', d: 'abc' }] }, (r) => r && Number.isFinite(r.inicio)],
    ['horário estranho', { num: '01', videos: [{ id: 'aaaaaaaaaaa', t: 'A', h: 'xx' }, { id: 'bbbbbbbbbbb', t: 'B', h: '25-99' }] }, (r) => r !== null],
    ['vídeo sem id', { num: '01', videos: [{ t: 'sem id' }, null, { id: 'aaaaaaaaaaa', t: 'A' }] }, (r) => r && r.video.id === 'aaaaaaaaaaa'],
    ['sem lista de vídeos', { num: '01' }, (r) => r === null]
  ];
  for (const [nome, canal, cond] of casos) { let r; try { r = G.programacao('x', canal, T0); } catch (e) { r = e; } console.log((ok(!(r instanceof Error) && cond(r), 'caso extremo: ' + nome) ? '  ✓ ' : '  ✗ ') + nome); }
  problemas.length = 0;
}

// Varredura: todos os canais, de 5 em 5 minutos, por 14 dias (inclui troca de horário de verão nos fusos que têm)
const inicioVarredura = process.env.INICIO ? Number(process.env.INICIO) : new Date(2026, 9, 25, 0, 0).getTime();
const PASSO = 5 * 60e3, PASSOS = 14 * 24 * 12;
const sorteioDur = {}; let chamadas = 0;
CFG.tvs.forEach((tv) => tv.canais.forEach((c) => c.videos.forEach((v, i) => { sorteioDur[v.id] = 30 + ((i * 7919) % 5400); })));
for (const duracoes of [{}, sorteioDur]) {
  CFG.tvs.forEach((tv) => tv.canais.forEach((c) => {
    const ids = new Set(c.videos.map((v) => v.id));
    const ruins = {}; c.videos.forEach((v, i) => { if (i % 5 === 1) ruins[v.id] = 1; });
    let ant = null;
    for (let k = 0; k < PASSOS; k++) {
      const agora = inicioVarredura + k * PASSO;
      for (const opc of [{ duracoes }, { duracoes, ruins }]) {
        let p; try { p = G.programacao(tv.id, c, agora, opc); } catch (e) { ok(false, `${FUSO} ${tv.id} ${c.nome} ${new Date(agora).toString().slice(0, 21)}: erro ${e.message}`); continue; }
        chamadas++;
        const onde = `${FUSO} ${tv.id} ${c.nome} ${new Date(agora).toString().slice(0, 21)}`;
        if (!ok(p && p.video, onde + ': sem programa')) continue;
        ok(ids.has(p.video.id), onde + ': vídeo de outro canal');
        ok(p.inicio >= 0 && p.resta > 0 && Number.isFinite(p.inicio), onde + `: posição inválida (inicio=${p.inicio}, resta=${p.resta})`);
        if (opc.ruins) ok(!opc.ruins[p.video.id], onde + ': passou vídeo com erro');
        // se existe programa certo para o dia/hora, tem que passar ele (ou intervalo)
        const H = new Date(agora).getHours(), dia = G.diaTV(agora).dia;
        const certos = c.videos.filter((v) => !v.intervalo && !(opc.ruins || {})[v.id] && (v.h || v.dias) && G.casaDia(v.dias, dia) && G.casaHora(v, H));
        if (certos.length) ok(p.video.intervalo || certos.some((v) => v.id === p.video.id), onde + `: passou "${p.video.t}" fora do horário`);
        if (!opc.ruins) {
          if (ant && ant.video.id === p.video.id && ant.resta > PASSO / 1000 + 1 && ant.bloco === H) ok(Math.abs(p.inicio - ant.inicio - PASSO / 1000) < 0.01, onde + ': o tempo não andou junto com o relógio');
          ant = Object.assign({}, p, { bloco: H });
        }
      }
    }
  }));
}
// horário de verão: programa da madrugada no dia em que o relógio pula (ou volta) uma hora
const madrugada = { num: '01', videos: [{ id: 'aaaaaaaaaaa', t: 'M', h: '03-05', d: 600 }, { id: 'bbbbbbbbbbb', t: 'O', h: '18-03', d: 600 }, { id: 'iiiiiiiiiii', t: 'I', intervalo: true, d: 60 }] };
for (const dia of ['2026-03-08', '2026-03-29', '2026-10-25', '2026-11-01', '2026-02-22']) {
  for (let m = 0; m < 6 * 60; m += 1) {
    const agora = new Date(dia + 'T00:00:00').getTime() + m * 60e3;
    const p = G.programacao('x', madrugada, agora);
    ok(p && p.inicio >= 0 && p.resta > 0, `${FUSO} ${new Date(agora).toString().slice(0, 21)}: posição inválida no horário de verão (inicio=${p && p.inicio})`);
  }
}
// mesmo instante = mesmo resultado
const c0 = CFG.tvs[0].canais[2], t0 = inicioVarredura + 123456789;
ok(JSON.stringify(G.programacao('anos90', c0, t0)) === JSON.stringify(G.programacao('anos90', c0, t0)), FUSO + ': resultado muda no mesmo instante');
console.log(`Grade no fuso ${FUSO}: ${chamadas.toLocaleString('pt-BR')} consultas → ` + (problemas.length ? `✗ ${falhas} problema(s)\n  ` + problemas.join('\n  ') : '✓ sem problemas'));

if (!process.env.SO_GRADE) {
  for (const tz of ['America/Sao_Paulo', 'America/Manaus', 'America/Noronha', 'America/Rio_Branco', 'UTC', 'America/New_York', 'Europe/Lisbon', 'Asia/Tokyo']) {
    try { process.stdout.write(execFileSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { TZ: tz, SO_GRADE: '1' }), encoding: 'utf8' })); }
    catch (e) { process.stdout.write(e.stdout || ''); falhas++; }
  }
  console.log(falhas ? `\n${falhas} FALHA(S)` : '\nCATÁLOGO E GRADE OK');
}
process.exitCode = falhas ? 1 : 0;
