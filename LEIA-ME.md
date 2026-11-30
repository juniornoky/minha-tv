# Minha TV · Anos 90 e Anos 2000

Duas TVs retrô no navegador, **separadas**: uma com a TV aberta e a TV a cabo dos **anos 90** e outra dos **anos 2000 (2000 a 2010)**.
O botão no topo troca de TV: a que estava na tela é desligada e removida, e a outra aparece no lugar. Nunca ficam as duas juntas.

## Os canais (20 em cada TV: 8 de TV aberta + 12 de TV a cabo)
### TV aberta (numeração da Grande São Paulo)
| Canal | Anos 90 | Anos 2000 |
|---|---|---|
| 02 | TV Cultura | TV Cultura |
| 04 | SBT | SBT |
| 05 | TV Globo | TV Globo |
| 07 | Record | Record |
| 09 | Rede Manchete | RedeTV! (que entrou no lugar da Manchete em 1999) |
| 11 | CNT/Gazeta | TV Gazeta |
| 13 | Band | Band |
| 32 | MTV Brasil | MTV Brasil |

### TV a cabo (do 40 ao 80)
| Canal | Anos 90 | Anos 2000 |
|---|---|---|
| 40 | Telecine | Telecine |
| 41 | HBO | HBO |
| 42 | Warner Channel | Warner Channel |
| 43 | Sony | Fox (Os Simpsons, Prison Break…) |
| 50 | Cartoon Network | Cartoon Network |
| 51 | Nickelodeon | Disney Channel (chegou em 2001) |
| 52 | Fox Kids | Fox Kids · Jetix (o Fox Kids virou Jetix em 2004) |
| 53 | Discovery Kids | Discovery Kids |
| 60 | Multishow | Multishow |
| 70 | SporTV | SporTV |
| 71 | ESPN Brasil | ESPN Brasil |
| 80 | GloboNews | GloboNews |

Para passar da TV aberta para a TV a cabo, toque no botão **CABO** (na barra embaixo da TV). O **conversor** em cima da TV
(a caixinha com o visor) mostra o número do canal de cabo.
Canal ▲▼ anda dentro da faixa em que você está, e o CABO volta sempre para o último canal que você viu em cada faixa.
Os números (ex.: `5` `0`) vão direto para qualquer canal, aberto ou de cabo. O guia tem uma aba para cada faixa.

Nos canais de cabo, quase tudo o que sobrou daquela época no YouTube são **intervalos, vinhetas, chamadas e aberturas**
(filmes, séries e desenhos completos costumam ser apagados por direitos autorais). Por isso eles passam mais "o clima" do canal.
A FX dos anos 2000 ficou de fora porque quase não há vídeos dela no YouTube; no lugar entrou o canal Fox.

## Os 4 modos (botão **Modo** na barra, MENU ou teclas coloridas no celular, ou tecla `O`)
- **Ao Vivo** (começa nele): **a grade do dia, como no jornal.** Cada dia, cada TV sorteia um **ano** (a dos 90, de
  1990 a 1999; a dos 2000, de 2000 a 2010) e cada emissora aberta passa a grade **daquele dia da semana naquele ano**, das
  6h à madrugada: na Globo de uma segunda de 1995, Telecurso às 6h, Bom Dia Brasil, TV Colosso às 8h, Globo Esporte,
  Jornal Hoje, Sessão da Tarde, Jornal Nacional às 20h, a novela das oito, Jornal da Globo e o Corujão; no domingo,
  Esporte Espetacular, futebol, Faustão e Fantástico. Entre um episódio e outro entra o **intervalo comercial** da
  emissora. As que encerravam a programação ficam **fora do ar** de madrugada (barras coloridas) e voltam de manhã.
  O ano do dia aparece no guia e no letreiro do canal, e o guia mostra a grade do dia inteiro do canal escolhido.
  Quem liga no mesmo minuto vê o mesmo programa, em qualquer aparelho. A grade fica no arquivo `grades.js` (dá para
  editar: cada linha é um horário e um programa, com os anos em que ele passava). Nada é cortado no meio: o horário é
  preenchido com o que cabe, e o próximo programa começa um pouco antes ou depois da hora, como na TV de verdade.
  Os canais de cabo continuam com a programação por horário de antes.
- **Clássico:** cada canal sorteia os programas dele, a qualquer hora.
- **Kids:** só desenhos e programas infantis, de todas as emissoras. Canal ▲▼ pula para o próximo.
- **Música:** só clipes, um atrás do outro. Canal ▲▼ pula de clipe.

Os horários são **aproximados**, pela grade de cada época. Cada TV guarda o próprio modo, canal, volume e filtro.

## O que mais tem
- **TV desenhada em CSS** (sem imagens): vermelha e branca nos anos 90, prata e preta nos anos 2000, com antenas, pés cromados e botões giratórios de canal e volume.
  Os botões desenhados na TV são enfeite e indicador (giram e acendem junto); os botões de verdade ficam todos na barra embaixo da TV,
  um para cada função, sem repetição: ⏻, CH −/+, CABO, VOL −/+ e mudo.
- **Conversor da TV a cabo** em cima da TV: visor vermelho nos 90 e azul nos 2000, com o número do canal de cabo (na TV aberta ele mostra o relógio, como os aparelhos da época).
- **Sleep:** a TV desliga sozinha depois de 15, 30, 60 ou 90 minutos (tecla `S` ou botão S do controle).
- **Chiado** ao trocar de canal (som e imagem gerados na hora), letreiro verde nos 90 e azul nos 2000, filtro de TV de tubo.
- **Guia** com o que passa agora e depois em cada emissora.
- **Meus vídeos:** cole links do YouTube e escolha a TV, a emissora, os dias, o horário (das __h até __h) e se é Kids, Música ou intervalo. Dá também para esconder vídeos que vieram prontos.
- Se um vídeo sair do YouTube, a TV pula para o próximo sozinha.
- **Cara de TV, sem cara de YouTube:** o vídeo não recebe toques (não dá para pausar, como na TV ao vivo; se o celular
  pausar sozinho, ele volta a tocar e, no Ao Vivo, volta no ponto em que o programa estaria). Cada vídeo é **cortado um pouco
  antes do fim** e entra o próximo programa, então a tela de "mais vídeos" do YouTube nunca aparece. A troca automática de
  programa é um corte seco para o preto; o chiado fica para quando você troca de canal; internet engasgada vira "sinal fraco".
- **O programa só troca no fim dele.** Se o YouTube passar um anúncio no meio do vídeo, a TV espera o programa voltar
  (não confunde o fim do anúncio com o fim do programa). Se a internet falhar no meio, volta o mesmo programa de onde
  parou. A duração de cada vídeo do catálogo é a medida no YouTube, igual em todos os aparelhos, então a TV e o celular
  passam a mesma coisa na mesma hora.
- **A imagem inteira, sem cortar nada:** o arquivo `formatos.js` diz o formato de cada vídeo (4:3, 16:9 ou "janela" = vídeo
  16:9 que é uma gravação 4:3 com faixas pretas dos lados). Gravação 4:3 enche a TV; vídeo largo aparece inteiro com faixa
  preta em cima e embaixo; as faixas laterais da "janela" ficam fora. O título e o logo do YouTube ficam numa faixa escondida
  em cima e embaixo do vídeo. Vídeo que não está no `formatos.js` (como os de "Meus vídeos") é medido sozinho.
- **No celular,** a imagem e o som entram juntos, e nos primeiros ~4 segundos de cada vídeo um selo com o canal (no estilo
  do letreiro da TV) aparece no meio da tela: é exatamente onde o YouTube do iPhone mostra o botão de pausa "‖" nesses
  segundos. Depois o selo some e vem o nome do programa embaixo.
- **Começa sozinho:** ao ligar a TV e ao trocar de canal o vídeo começa sem precisar apertar play. Alguns navegadores
  (principalmente iPhone/Safari) só deixam um vídeo começar **com som** depois de um toque; nesse caso ele começa **sem som**
  e aparece **"🔇 Toque para ligar o som"**. Um toque em qualquer botão (ou no aviso) liga o som, e daí em diante tudo começa com som.

## Na Smart TV e com o celular de controle
- **Modo TV:** no navegador da Smart TV (ou num computador ligado na TV), abra o endereço do site com **/tv** no final
  (ex.: `seu-site.com/tv`). A programação ocupa a tela inteira, sem moldura, e aparece um **QR code** com um **código de 4 números**.
  No controle da própria TV: **OK** liga e mostra o programa, **setas** trocam canal e volume, **números** vão direto ao canal,
  tecla **vermelha** troca de TV (90 ⇄ 2000), **verde** abre os modos, **amarela** o guia e **azul** mostra o código de novo
  (a tecla **Voltar** esconde o código e fecha o guia ou os modos).
  Para a TV a cabo: digite o número (40 a 80) ou abra o guia e suba até a aba **TV a cabo**.
- **Controle no celular:** aponte a câmera para o QR code, ou abra **controle.html** no celular e digite o código.
  O celular vira um controle remoto completo: power, **CABO**, MENU, cruz de CH/VOL com OK, info, mudo, S (sleep), números, GUIA,
  A/V (troca de TV) e as **4 teclas coloridas dos modos**. Em cima aparece o que está passando na TV.
  Segurar CH ou VOL repete, a tela do celular não apaga, e se a TV for recarregada o celular reconecta sozinho.
- No site normal, o botão **Celular** da barra mostra o QR code: dá para usar o celular de controle no computador também.
- **Como funciona por dentro:** a TV e o celular se encontram num servidor de mensagens público e gratuito (MQTT), sem você
  precisar de servidor próprio. A TV entra em todos os servidores que conseguir (são 3) e o celular procura nos 3 ao mesmo
  tempo, então um servidor fora do ar ou lento não atrapalha. O celular só conecta quando a TV responde na hora, por isso
  funciona mesmo com o relógio da TV errado (comum em TV box) e não "conecta" numa TV que já foi fechada. Esses servidores são gratuitos e
  de uso geral, então podem ficar lentos ou fora do ar de vez em quando; nesse caso o site continua funcionando normalmente,
  só o celular de controle não conecta. Para um uso mais sério, dá para trocar por um servidor próprio no `conexao.js`.

## Como abrir no computador
O YouTube **não toca** se você abrir o `index.html` com dois cliques. Precisa ser por um endereço `http://`:

```
cd minha-tv
python3 -m http.server 8000
```
Depois abra **http://localhost:8000** no navegador.

## Como publicar de graça (para abrir no celular)
Escolha um:
- **Netlify Drop:** entre em https://app.netlify.com/drop e arraste a pasta `minha-tv`. Ele te dá um link.
- **GitHub Pages:** crie um repositório, envie os arquivos e ative *Settings → Pages*.
- **Cloudflare Pages:** crie um projeto e envie a pasta.

## Como colocar seus vídeos
1. No site, toque em **Meus vídeos**.
2. Escolha a TV e o canal, cole os links do YouTube (um por linha) e toque em **Adicionar ao canal**.
3. Para levar seus vídeos para o site publicado ou outro aparelho: toque em **Baixar meus-videos.json** e coloque esse arquivo **na mesma pasta do index.html**. O site lê o arquivo sozinho.

Também dá para editar direto o arquivo `catalogo.js` (as explicações estão no começo dele).

## Vídeo saiu do YouTube?
A TV pula sozinha os vídeos que deram erro. Só fica guardado (por 3 dias) o vídeo que o YouTube diz que saiu do ar
ou não pode passar fora do site dele. Uma falha passageira (internet caiu, player engasgou) faz pular só aquela vez.
Se todos os vídeos de um canal estiverem marcados, a TV ignora as marcas e tenta de novo. Se nenhum passar, ela mostra
"SEM SINAL" e para de tentar. Para ver a lista completa, abra **verificar.html** no mesmo endereço do site
(ou pelo link no painel "Meus vídeos") e toque em **Verificar agora**. Ela confere todos os vídeos e mostra quais foram
apagados ou estão bloqueados fora do YouTube, com o link de cada um. Vale rodar de vez em quando.

## Navegadores
Funciona em Chrome, Edge e navegadores Android recentes, Safari 16+ (iPhone com iOS 16 ou mais novo) e Firefox 110+.
Os testes automáticos rodam no motor do Chrome; Safari e Firefox usam os mesmos recursos padrão, mas não foram testados aqui.

## Como mudar nomes
Tudo fica no `catalogo.js`:
- `nome`: nome do site (hoje "Minha TV").
- `rotulo`: texto do botão de cada TV ("Anos 90" e "Anos 2000").
- `marca`: o nome escrito na frente da TV.
- `nome` e `num` de cada canal.
- Em cada vídeo: `p` (o programa da grade do dia a que ele pertence, igual ao nome no `grades.js`), `dias`, `h` (horário), `kids`, `musica`, `intervalo` e `d` (duração em segundos, para a grade Ao Vivo
  ser igual em todo aparelho desde a primeira visita) — explicado no começo do arquivo.

> Por que não "TV 90"? É o nome de outro site (tv90.com.br). Se você publicar com o mesmo nome, pode confundir as pessoas e dar problema com o dono. Escolha um nome seu.
> Os nomes das emissoras aparecem só como texto, sem logotipos, e a TV desenhada não usa logo de nenhuma marca.

## Atalhos do teclado
`Enter` liga/desliga · `↑ ↓` canal · `← →` volume · `0–9` número do canal · `A` TV aberta ⇄ TV a cabo · `O` modos · `T` troca de TV · `G` guia · `I` info · `M` mudo · `F` filtro · `C` tela cheia · `V` meus vídeos

## Arquivos
| Arquivo | Para que serve |
|---|---|
| `index.html` | a página |
| `estilo.css` | o visual (salas, TVs, controle) |
| `app.js` | o funcionamento (player, troca de TV, guia, meus vídeos) |
| `grade.js` | a grade ao vivo: monta o dia de cada canal |
| `grades.js` | a grade de programação de cada emissora aberta, por dia da semana e ano |
| `catalogo.js` | as duas TVs, as emissoras e os vídeos com dia e horário |
| `formatos.js` | o formato de cada vídeo (4:3, 16:9 ou janela), para a imagem caber inteira |
| `FONTES.md` | a lista dos vídeos iniciais com os links do YouTube |
| `verificar.html` | confere quais vídeos saíram do YouTube |
| `controle.html` | o controle remoto no celular |
| `conexao.js` | a ligação entre a TV e o celular |
| `tv/index.html` | o endereço /tv (modo TV) |
| `libs/qrcode.js` | gerador de QR code (licença MIT, de Kazuhiko Arase) |
| `testes/` | os testes automáticos (não precisa publicar) |

## Avisos
- Os vídeos ficam no YouTube e foram postados por canais de fãs e de acervo. Eles podem sair do ar a qualquer momento. A TV pula os que sumirem, e você pode trocar pelo painel.
- Alguns donos de vídeo não deixam o vídeo passar fora do YouTube. O painel avisa quando você tenta adicionar um desses.

## Testes automáticos
Na pasta `testes/` ficam 19 grupos de testes: código, catálogo e grade em 8 fusos horários,
uso normal, situações ruins (YouTube lento ou fora do ar, vídeos quebrados, memória do navegador corrompida, tentativa
de invasão pelo painel, uso frenético), 9 tamanhos de tela, acessibilidade, desempenho, a página de verificação,
resistência (sessão longa, internet lenta, catálogo gigante), o celular como controle com o modo TV
(usando um servidor de mensagens local no lugar do público), a TV a cabo (conversor, faixas, guia com abas, Kids, memória),
o vídeo começando sozinho (em navegador que deixa começar com som e em navegador que só deixa sem som, como o iPhone),
a estabilidade (nenhum botão repetido, todos os botões em todos os estados, um "teste do macaco" com 800 toques aleatórios,
memória do navegador bloqueada ou cheia, toques rápidos seguidos), a "cara de TV" (imagem inteira em cada formato e
tamanho de tela, YouTube escondido, sem pausa, corte antes do fim, sinal fraco), uma bateria final que confere pelos
pixels da tela que a imagem aparece de verdade (na TV do site, na Smart TV com as teclas do controle e ligando pelo
celular, em todos os caminhos), uma bateria profunda do iPhone (o YouTube de verdade herdando a classe do player,
o "‖" do YouTube no meio da imagem no começo do vídeo, imagem e som juntos, o iPhone pausando vídeo com som, 4G lento e engasgando), o controle a fundo (código digitado, colado ou trocado no meio da conexão, TV com o relógio
errado, servidor que engole a conexão, celular e TV em servidores diferentes, TV fechada sem avisar), os cortes no meio do programa (horas de programação rodando rápido, anúncio do YouTube
no meio do vídeo, falha de internet no meio, "acabou" falso do player, pausa do aparelho no Ao Vivo, duração errada
guardada no aparelho), a grade do dia (21 dias seguidos em cada canal: o programa certo em cada horário, o ano sorteado
igual em todo aparelho, nada cortado na troca de horário, emissora fora do ar de madrugada e voltando de manhã) e, por último, a conferência de **todos os vídeos no YouTube de verdade**, inclusive no player de verdade (pega o vídeo
que o dono não deixa passar fora do YouTube), se o `formatos.js` bate com o formato e se a duração (`d`) bate com a de cada um (precisa de internet; sem internet ele é pulado).
Para rodar num computador com Node.js:

```
cd minha-tv/testes
npm install
npx playwright install chromium
node rodar-tudo.js
```
Nos grupos 3 a 11 e 13 a 16 o YouTube é trocado por um falso (que imita também o jeito do iPhone) (para testar sem depender da internet). O grupo 12 confere os vídeos reais;
no navegador, o `verificar.html` faz a mesma conferência.
