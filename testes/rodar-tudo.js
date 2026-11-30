// Roda todos os testes em sequência e mostra um resumo.  Uso: node testes/rodar-tudo.js
const { spawnSync } = require('child_process'), path = require('path');
const TESTES = [
  ['1-codigo.js', 'Código (sintaxe, ESLint, HTML, CSS)'],
  ['2-catalogo-e-grade.js', 'Catálogo e grade (8 fusos, 2 semanas)'],
  ['3-navegador.js', 'Uso normal no navegador'],
  ['4-robustez.js', 'Robustez (situações ruins)'],
  ['5-telas.js', 'Telas (9 tamanhos)'],
  ['6-acessibilidade-desempenho.js', 'Acessibilidade e desempenho'],
  ['7-verificador.js', 'Página verificar.html'],
  ['8-resistencia.js', 'Resistência (sessão longa, internet lenta, catálogo gigante)'],
  ['9-celular-e-tv.js', 'Celular como controle e modo TV'],
  ['10-tv-a-cabo.js', 'TV a cabo (conversor, faixas, guia, Kids, memória)'],
  ['11-comecar-sozinho.js', 'Começar sozinho ao ligar e trocar de canal (com e sem som)'],
  ['13-estabilidade.js', 'Estabilidade (botões repetidos, todos os botões, teste do macaco, memória, toques rápidos)'],
  ['14-cara-de-tv.js', 'Cara de TV (YouTube escondido, sem pausa, corte antes do fim)'],
  ['15-bateria-final.js', 'Bateria final: a imagem aparece (TV, Smart TV e controle no celular)'],
  ['16-iphone-profundo.js', 'iPhone profundo (botão do YouTube no começo, pausa do iPhone, 4G lento)'],
  ['17-controle.js', 'Controle a fundo (código, relógio errado na TV, servidores com problema, TV fechada)'],
  ['18-cortes.js', 'Cortes no meio do programa (anúncio do YouTube, falha no meio, "acabou" falso, pausa no Ao Vivo)'],
  ['19-grade-do-dia.js', 'Grade do dia (programa certo no dia e na hora, ano sorteado, fora do ar de madrugada)'],
  ['12-youtube-de-verdade.js', 'Vídeos no YouTube de verdade (precisa de internet)']
];
// atrás de um proxy (HTTPS_PROXY), o fetch do Node só usa o proxy com esta variável
const env = Object.assign({}, process.env, process.env.HTTPS_PROXY || process.env.https_proxy ? { NODE_USE_ENV_PROXY: '1' } : {});
const resumo = [];
for (const [arq, nome] of TESTES) {
  console.log(`\n=== ${nome} ===`);
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [path.join(__dirname, arq)], { stdio: 'inherit', env });
  resumo.push([nome, r.status === 0, Math.round((Date.now() - t0) / 1000)]);
}
console.log('\n================ RESUMO ================');
resumo.forEach(([n, ok, s]) => console.log(`${ok ? '✓' : '✗'} ${n} (${s}s)`));
const falhou = resumo.filter((r) => !r[1]).length;
console.log(falhou ? `\n${falhou} grupo(s) com falha` : '\nTODOS OS TESTES PASSARAM');
process.exitCode = falhou ? 1 : 0;
