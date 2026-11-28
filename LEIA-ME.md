# Minha TV · Anos 90 e Anos 2000

Duas TVs retrô no navegador, **separadas**: uma com a TV aberta dos **anos 90** e outra dos **anos 2000 (2000 a 2010)**.
O botão no topo troca de TV: a que estava na tela é desligada e removida, e a outra aparece no lugar. Nunca ficam as duas juntas.

## Os canais (8 em cada TV, numeração da Grande São Paulo)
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

## Os 4 modos (botão **Modo** na barra, MENU ou teclas coloridas no celular, ou tecla `O`)
- **Ao Vivo** (começa nele): cada emissora passa o que passava **naquele dia e horário**: Xuxa e TV Colosso de manhã, Chaves à tarde, Jornal Nacional e novela à noite, Faustão e Domingo Legal no domingo, Jô Soares de madrugada… Entre um programa e outro entra um **intervalo comercial** da própria emissora. Quem liga no mesmo minuto vê o mesmo programa. De madrugada, ou quando faltar programa para aquela hora, entra reprise de um programa da noite.
- **Clássico:** cada canal sorteia os programas dele, a qualquer hora.
- **Kids:** só desenhos e programas infantis, de todas as emissoras. Canal ▲▼ pula para o próximo.
- **Música:** só clipes, um atrás do outro. Canal ▲▼ pula de clipe.

Os horários são **aproximados**, pela grade de cada época. Cada TV guarda o próprio modo, canal, volume e filtro.

## O que mais tem
- **TV desenhada em CSS** (sem imagens): vermelha e branca nos anos 90, prata e preta nos anos 2000, com antenas, pés cromados e botões giratórios de canal e volume.
- **Sleep:** a TV desliga sozinha depois de 15, 30, 60 ou 90 minutos (tecla `S` ou botão S do controle).
- **Chiado** ao trocar de canal (som e imagem gerados na hora), letreiro verde nos 90 e azul nos 2000, filtro de TV de tubo.
- **Guia** com o que passa agora e depois em cada emissora.
- **Meus vídeos:** cole links do YouTube e escolha a TV, a emissora, os dias, o horário (das __h até __h) e se é Kids, Música ou intervalo. Dá também para esconder vídeos que vieram prontos.
- Se um vídeo sair do YouTube, a TV pula para o próximo sozinha.

## Na Smart TV e com o celular de controle
- **Modo TV:** no navegador da Smart TV (ou num computador ligado na TV), abra o endereço do site com **/tv** no final
  (ex.: `seu-site.com/tv`). A programação ocupa a tela inteira, sem moldura, e aparece um **QR code** com um **código de 4 números**.
  No controle da própria TV: **OK** liga e mostra o programa, **setas** trocam canal e volume, **números** vão direto ao canal,
  tecla **vermelha** troca de TV (90 ⇄ 2000), **verde** abre os modos, **amarela** o guia e **azul** mostra o código de novo.
- **Controle no celular:** aponte a câmera para o QR code, ou abra **controle.html** no celular e digite o código.
  O celular vira um controle remoto completo: power, MENU, cruz de CH/VOL com OK, info, mudo, S (sleep), números, GUIA,
  A/V (troca de TV) e as **4 teclas coloridas dos modos**. Em cima aparece o que está passando na TV.
  Segurar CH ou VOL repete, a tela do celular não apaga, e se a TV for recarregada o celular reconecta sozinho.
- No site normal, o botão **Celular** da barra mostra o QR code: dá para usar o celular de controle no computador também.
- **Como funciona por dentro:** a TV e o celular se encontram num servidor de mensagens público e gratuito (MQTT), sem você
  precisar de servidor próprio. Se um servidor estiver fora do ar, tenta o próximo (são 3). Esses servidores são gratuitos e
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
A TV pula sozinha os vídeos que deram erro. Para ver a lista completa, abra **verificar.html** no mesmo endereço do site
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
- Em cada vídeo: `dias`, `h` (horário), `kids`, `musica` e `intervalo` (explicado no começo do arquivo).

> Por que não "TV 90"? É o nome de outro site (tv90.com.br). Se você publicar com o mesmo nome, pode confundir as pessoas e dar problema com o dono. Escolha um nome seu.
> Os nomes das emissoras aparecem só como texto, sem logotipos, e a TV desenhada não usa logo de nenhuma marca.

## Atalhos do teclado
`Enter` liga/desliga · `↑ ↓` canal · `← →` volume · `0–9` número do canal · `O` modos · `T` troca de TV · `G` guia · `I` info · `M` mudo · `F` filtro · `C` tela cheia · `V` meus vídeos

## Arquivos
| Arquivo | Para que serve |
|---|---|
| `index.html` | a página |
| `estilo.css` | o visual (salas, TVs, controle) |
| `app.js` | o funcionamento (player, troca de TV, guia, meus vídeos) |
| `grade.js` | a grade ao vivo por dia e hora |
| `catalogo.js` | as duas TVs, as emissoras e os vídeos com dia e horário |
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
Na pasta `testes/` ficam 9 grupos de testes: código, catálogo e grade em 8 fusos horários,
uso normal, situações ruins (YouTube lento ou fora do ar, vídeos quebrados, memória do navegador corrompida, tentativa
de invasão pelo painel, uso frenético), 9 tamanhos de tela, acessibilidade, desempenho, a página de verificação,
resistência (sessão longa, internet lenta, catálogo gigante) e o celular como controle com o modo TV
(usando um servidor de mensagens local no lugar do público).
Para rodar num computador com Node.js:

```
cd minha-tv/testes
npm install
npx playwright install chromium
node rodar-tudo.js
```
O YouTube de verdade não entra nos testes (é trocado por um falso); para conferir os vídeos reais, use o `verificar.html`.
