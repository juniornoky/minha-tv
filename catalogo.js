/*
  CATÁLOGO DA MINHA TV
  --------------------
  Duas TVs, 8 emissoras em cada uma (numeração da Grande São Paulo).

  Cada vídeo:
    id        = código do vídeo no YouTube (o que vem depois de "watch?v=")
    t         = título que aparece na tela
    dias      = quando passava: SEMANA (seg a sex), SEG_A_SAB, FDS (sáb e dom),
                um dia (DOM, SEG, TER, QUA, QUI, SEX, SAB) ou vários "SAB|DOM".
                Sem "dias" = qualquer dia.
    h         = horário em que passava, "08-12" = das 8h às 12h.
                Vale mais de uma faixa ("08-12,17-19") e virar a meia-noite ("23-01").
                Sem "h" = qualquer hora.
    kids      = true -> também passa no modo Kids
    musica    = true -> também passa no modo Música
    intervalo = true -> comercial/vinheta: entra entre um programa e outro
    d         = (opcional) duração em segundos; o site descobre sozinho

  Modo Ao Vivo: em cada hora, o canal passa os programas daquele dia e horário,
  com intervalos entre eles. Se nenhum programa combinar com a hora, passa
  os programas do canal que não têm horário; se não houver, passa todos.

  Os horários são aproximados, pela grade de cada época.
  Dica: dá para adicionar vídeos pelo botão "Meus vídeos" no site.
*/
window.MINHA_TV = {
  nome: 'Minha TV',
  tvs: [
    {
      id: 'anos90',
      rotulo: 'Anos 90',
      marca: 'MINHA TV',
      anos: '1990 a 1999',
      musica: 'Clipes dos anos 90, um atrás do outro',
      canais: [
        { num: '02', nome: 'TV Cultura', videos: [
          { id: 'HuKELwFsRLo', t: 'Castelo Rá-Tim-Bum · Abertura (1994)', dias: 'SEMANA', h: '08-12,17-19', kids: true },
          { id: 'jQeAWGMdGBA', t: 'Glub Glub · Episódio completo (1991)', dias: 'SEMANA', h: '08-12', kids: true },
          { id: '0B_vPD9Mo0o', t: 'Glub Glub · Abertura', dias: 'SEMANA', h: '08-12', kids: true },
          { id: 'MT_RnvCpOsc', t: 'Cocoricó · Abertura (anos 90)', dias: 'SEMANA', h: '12-18', kids: true },
          { id: 'qzzr7NN1EKU', t: 'Mundo da Lua · Episódio 52 "Alô, Alô… Tchau, Tchau!" (1991)', dias: 'SEMANA', h: '12-18', kids: true },
          { id: '9RxqNqcjQBs', t: 'Vinheta da TV Cultura (anos 90)', intervalo: true },
          { id: 'Cdy5fzlKzLw', t: 'Castelo Rá-Tim-Bum · Anúncio da fita VHS', intervalo: true },
          { id: '_kxg9Ye1k-4', t: 'Chamada do Roda Viva com Jô Soares (1995)', intervalo: true }
        ] },
        { num: '04', nome: 'SBT', videos: [
          { id: 'Kf3L3uccdkI', t: 'Chaves · Abertura do SBT (anos 90)', dias: 'SEMANA', h: '08-19', kids: true },
          { id: 'UgD4XCosonA', t: 'Chaves · Abertura (SBT, 1993)', dias: 'SEMANA', h: '08-19', kids: true },
          { id: 'mg45N7-gcAY', t: 'Chiquititas · Abertura “Mexe Lá” (1998)', dias: 'SEMANA', h: '20-21', kids: true },
          { id: 'ILn5Jb41oeI', t: 'Chiquititas · Abertura', dias: 'SEMANA', h: '20-21', kids: true },
          { id: 'zrAnhBX3Css', t: 'Jô Soares Onze e Meia · Zé do Caixão (30/08/1996)', dias: 'SEMANA', h: '23-01' },
          { id: 'YjsD7NZriJ0', t: 'Jô Soares Onze e Meia · Rony Cócegas (1996)', dias: 'SEMANA', h: '23-01' },
          { id: 'pYLl0uFVfXs', t: 'Jô Soares Onze e Meia · Outubro de 1996', dias: 'SEMANA', h: '23-01' },
          { id: 'kem13BVEmOY', t: 'Jô Soares Onze e Meia · Oswaldo Sargentelli (1996)', dias: 'SEMANA', h: '23-01' },
          { id: 'st6SprZgKBE', t: 'Domingo Legal com Gugu · Março de 1997', dias: 'DOM', h: '11-17' },
          { id: 'Y7bvTt2o910', t: 'Domingo Legal com Gugu (17/08/1997)', dias: 'DOM', h: '11-17' },
          { id: 'KFXUoEGkIw4', t: 'Domingo Legal · O Chupa-Cabras (06/07/1997)', dias: 'DOM', h: '11-17' },
          { id: '1_ZiANbrZIs', t: 'Domingo Legal · Banheira do Gugu (1997)', dias: 'DOM', h: '11-17' },
          { id: 'nynZ8UMUNhE', t: 'Programa Silvio Santos (1994/95)', dias: 'DOM', h: '17-23' },
          { id: 'vAW8NDXhc94', t: 'Intervalo do SBT · Dezembro de 1996', intervalo: true },
          { id: 'ECJ1VtaMgWU', t: 'Intervalos do SBT (1996)', intervalo: true },
          { id: 'nYpzJvknY_8', t: 'Intervalo do SBT · Festolândia (18/11/1998)', intervalo: true },
          { id: 'MQ3SjO92k0A', t: 'Chamada do Domingo Legal (19/10/1997)', intervalo: true }
        ] },
        { num: '05', nome: 'TV Globo', videos: [
          { id: 'N55r_SeRaRE', t: 'Telecurso 2000 · Vinheta (1995)', dias: 'SEG_A_SAB', h: '05-08' },
          { id: 'Lu3V0ySM4lY', t: 'Xou da Xuxa (1990)', dias: 'SEMANA', h: '08-12', kids: true },
          { id: '0DPAi6AEp-s', t: 'Xou da Xuxa · Roupa Nova (12/09/1990)', dias: 'SEMANA', h: '08-12', kids: true },
          { id: 'ZPZ_2Zc85PQ', t: 'Xou da Xuxa (1990)', dias: 'SEMANA', h: '08-12', kids: true },
          { id: 'p_xfy8mxBtk', t: 'Estreia da TV Colosso (1993)', dias: 'SEMANA', h: '08-12', kids: true },
          { id: 'mwuvLB43-0I', t: 'Paquitas · TV Colosso', dias: 'SEMANA', h: '08-12', kids: true },
          { id: 'UvBvJ4O6_m8', t: 'Final da TV Colosso + Globo Esporte (1995)', dias: 'SEMANA', h: '11-13', kids: true },
          { id: 'ZWG1S0b3Q6Y', t: 'Escolinha do Professor Raimundo · Mazarito (04/05/1991)', dias: 'SEMANA', h: '17-19' },
          { id: 'ZdQzKHxOb-c', t: 'Escolinha do Professor Raimundo · Paulo Cintura (1991)', dias: 'SEMANA', h: '17-19' },
          { id: 'TYaTTGLKI2Y', t: 'Escolinha · Suppapou Uaçu e os esportes perigosos', dias: 'SEMANA', h: '17-19' },
          { id: 'V1q_350KS4E', t: 'Escolinha do Professor Raimundo · Episódio 44', dias: 'SEMANA', h: '17-19' },
          { id: 'yxIeHCwi8dU', t: 'Lua Cheia de Amor · Abertura (1990)', dias: 'SEG_A_SAB', h: '19-20' },
          { id: 'y70i7hw3kMA', t: 'Vamp · Abertura (1991)', dias: 'SEG_A_SAB', h: '19-20' },
          { id: 'ugLcPPfjx7s', t: 'Jornal Nacional · Escalada (19/04/1994)', dias: 'SEG_A_SAB', h: '20-21' },
          { id: 'zi_D22C7oMc', t: 'Jornal Nacional · Escalada (25/05/1995)', dias: 'SEG_A_SAB', h: '20-21' },
          { id: 'qMZT3jKPvE0', t: 'Jornal Nacional · Escalada (1992)', dias: 'SEG_A_SAB', h: '20-21' },
          { id: '1iQk_SU-TN0', t: 'Explode Coração · Abertura (1995)', dias: 'SEG_A_SAB', h: '20-22' },
          { id: 'Bw1WBruxjDE', t: 'O Rei do Gado · Abertura (1996)', dias: 'SEG_A_SAB', h: '20-22' },
          { id: 'hw0yaHubcrQ', t: 'O Rei do Gado · Tema de abertura completo', dias: 'SEG_A_SAB', h: '20-22' },
          { id: 'Wh9Lq1hQ9W0', t: 'Brasil x Itália · Final da Copa de 1994 (jogo completo)', dias: 'DOM', h: '13-19' },
          { id: 'uh7d_mTti2U', t: 'Brasil 0x0 Itália (3x2) · Final da Copa (17/07/1994)', dias: 'DOM', h: '13-19' },
          { id: 'UAMMY7wYLvU', t: 'Copa 94 · O último pênalti do Tetra', h: '13-19' },
          { id: 'yhNxbTvtUvU', t: '1994: Brasil bate a Itália nos pênaltis', h: '13-19' },
          { id: 'EwOX3EUocxY', t: 'Domingão do Faustão (24/03/1996)', dias: 'DOM', h: '14-20' },
          { id: 'bJ6yv7BSXRY', t: 'Domingão do Faustão · Tiririca (1996)', dias: 'DOM', h: '14-20' },
          { id: 'NXzygZqFNmw', t: 'Domingão do Faustão (08/09/1996)', dias: 'DOM', h: '14-20' },
          { id: 'Sob1xGthNOk', t: 'Domingão do Faustão · Marcelinho Carioca na montanha-russa (1996)', dias: 'DOM', h: '14-20' },
          { id: '9gljpclt20I', t: 'Domingão do Faustão · Dercy Gonçalves (1996)', dias: 'DOM', h: '14-20' },
          { id: 'ZwEtuIzGI08', t: 'Sai de Baixo · Primeiro episódio (1996)', dias: 'DOM', h: '21-24' },
          { id: '8xCSJ1NvjjQ', t: 'Intervalo da Globo (1993)', intervalo: true },
          { id: 'p5wZ7Cg8gVo', t: 'Intervalo da Globo · Fantástico (1996)', intervalo: true },
          { id: 'H9rVlxzt8DM', t: 'Intervalo da Globo · Sessão de Sábado (1996)', intervalo: true },
          { id: 'lWk9Zo5OnSE', t: 'Intervalo da Globo (07/10/1996)', intervalo: true },
          { id: 'KDvSUm66nuI', t: 'Intervalo da Escolinha do Prof. Raimundo (29/06/1991)', intervalo: true },
          { id: 'hT7Bw40aGPQ', t: 'Intervalo da novela Era Uma Vez (1998)', intervalo: true },
          { id: 'EnTMSO8zkzM', t: 'Intervalo do Domingo Maior (1995)', intervalo: true },
          { id: 'QmB0qKS4xeE', t: 'Chamada do Sai de Baixo', intervalo: true }
        ] },
        { num: '07', nome: 'Record', videos: [
          { id: 'lfNikzAhIvo', t: 'Note e Anote com Ana Maria Braga (1996)', dias: 'SEMANA', h: '08-12' },
          { id: 'Q6WCPzsoAps', t: 'Note e Anote · Especial 5 anos (05/04/1996)', dias: 'SEMANA', h: '08-12' },
          { id: 'M9xFHg8diXs', t: 'Note e Anote · Quiche (09/1998)', dias: 'SEMANA', h: '08-12' },
          { id: 'xgxs7xHPgwg', t: 'Note e Anote · Bolo de Abacaxi (05/02/1998)', dias: 'SEMANA', h: '08-12' },
          { id: 'Rcr9GffeInk', t: 'Note e Anote · Brigadeiro Branco e Escuro (1994)', dias: 'SEMANA', h: '08-12' },
          { id: 'wsjy-e6kFRI', t: 'Programação da Record na estreia do Ratinho Livre (1997)', dias: 'SEMANA', h: '18-21' },
          { id: 'Oe86_4QEAZM', t: 'Ratinho Livre (anos 90)', dias: 'SEMANA', h: '21-23' },
          { id: '7i6PBzL_SRU', t: 'Ratinho Livre (1997)', dias: 'SEMANA', h: '21-23' },
          { id: 'E-R2NQ5uDRQ', t: 'Ratinho Livre · Abertura (1998)', dias: 'SEMANA', h: '21-23' },
          { id: 'woBw_Dk7kmk', t: 'Ratinho Livre (08/1998)', dias: 'SEMANA', h: '21-23' },
          { id: 'G3YHhAuihiE', t: 'Intervalo da Record · Arquivo X (1996)', intervalo: true },
          { id: '1HJ8Gj9YwGs', t: 'Intervalo da Record · 25ª Hora (10/05/1996)', intervalo: true },
          { id: 'qgeu-ULQb48', t: 'Intervalo da Record (01/05/1993)', intervalo: true },
          { id: 'pFtHpIJB3ck', t: 'Chamada do Ratinho Livre (1997)', intervalo: true }
        ] },
        { num: '09', nome: 'Rede Manchete', videos: [
          { id: 'D93NfCKGpM4', t: 'Clube da Criança · Circo Show Changeman e Jaspion', dias: 'SEMANA', h: '08-12', kids: true },
          { id: 'prbKuey9pVc', t: 'Os Cavaleiros do Zodíaco · 1ª abertura (01/09/1994)', dias: 'SEMANA', h: '12-19', kids: true },
          { id: 'Q57xu1lUrT8', t: 'Os Cavaleiros do Zodíaco · Abertura da Manchete (1994–1998)', dias: 'SEMANA', h: '12-19', kids: true },
          { id: 'B7w5FBJflWc', t: 'Programação da Manchete na estreia dos Cavaleiros (1994)', dias: 'SEMANA', h: '12-19', kids: true },
          { id: 'hfth1z2rHB8', t: 'Pantanal · Abertura (1990)', dias: 'SEG_A_SAB', h: '21-23' },
          { id: 'zp2eCchXjKI', t: 'Pantanal · Abertura da novela (1990)', dias: 'SEG_A_SAB', h: '21-23' },
          { id: 'gpiEHtV0IPI', t: 'Pantanal · Abertura (Manchete, 1990)', dias: 'SEG_A_SAB', h: '21-23' },
          { id: 'AQwGjPZL9a0', t: 'Intervalo da Manchete (1996)', intervalo: true },
          { id: 'i9L_-UkUdy0', t: 'Intervalos da Manchete (1996)', intervalo: true },
          { id: 'uwzGpbOq2Fc', t: 'Intervalos da Manchete (1993)', intervalo: true },
          { id: 'B84Wm9P8FcI', t: 'Intervalo da Manchete (1991)', intervalo: true },
          { id: 'BoRgL1YzJlc', t: 'Intervalo com vinheta Dudalegria e Solbrain', intervalo: true },
          { id: 'B_O8FCMG1h8', t: 'Comercial · Peça de teatro de Changeman e Jaspion (1990)', intervalo: true }
        ] },
        { num: '11', nome: 'CNT/Gazeta', videos: [
          { id: 'Z5CIlR194-U', t: 'Mulheres · Ione Borges e Claudete Troiano com Wanderléa (1993)', dias: 'SEMANA', h: '13-17' },
          { id: 'YFyjDvEQNQg', t: 'Mulheres · Titãs no programa (1996)', dias: 'SEMANA', h: '13-17' },
          { id: 'Rv_5Zz0ZfII', t: 'Mulheres com Ione Borges', dias: 'SEMANA', h: '13-17' },
          { id: 'EI5IYwSBox0', t: 'Hugo Game com Vanessa Vholker (1995)', dias: 'SEMANA', h: '17-19', kids: true },
          { id: 'Xo3V-f7erXE', t: 'Furacão 2000 · Rap do Silva com MC Bob Rum', dias: 'SAB', h: '16-20', musica: true },
          { id: 'V3FUUEPXCtA', t: 'Furacão 2000 · Rap da Felicidade com Cidinho e Doca', dias: 'SAB', h: '16-20', musica: true },
          { id: 'UAwU_eU2DJ0', t: 'Comerciais da CNT/Gazeta São Paulo (1994)', intervalo: true },
          { id: 'o2f5XvQ9iS8', t: 'Encerramento da programação · CNT/Gazeta (1997)', intervalo: true }
        ] },
        { num: '13', nome: 'Band', videos: [
          { id: '6BF1_z1zlIM', t: 'Esporte Total (anos 90)', dias: 'SEMANA', h: '12-14' },
          { id: '2aziLLbFm-c', t: 'Esporte Total III (anos 90)', dias: 'SEMANA', h: '12-14' },
          { id: 'YAiBIIGznmU', t: 'Programação da Band em 1996: estreia do H', dias: 'SAB', h: '16-20' },
          { id: '8c5ydS-kKdc', t: 'H com Luciano Huck e Susana Werner (1997)', dias: 'SAB', h: '16-20' },
          { id: '2sddp3jVozE', t: 'H com Luciano Huck · Edson e Hudson', dias: 'SAB', h: '16-20' },
          { id: '2V6S4zW5WuY', t: 'H · Festa Hip Hop na Veia (1997)', dias: 'SAB', h: '16-20' },
          { id: 'MGt7pTKVH7A', t: 'H com Luciano Huck · Ivete Sangalo, Rogério Flausino e Alexandre Pires (1999)', dias: 'SAB', h: '16-20' },
          { id: 'vbIzgrQCxLs', t: 'Jornal da Noite · Escalada e final (1995)', dias: 'SEMANA', h: '23-01' },
          { id: 'UgKTR0MLjYc', t: 'Intervalo da Band · Amaury Jr (1996)', intervalo: true },
          { id: 'dAMrtpjfekw', t: 'Vinheta da Band (1996)', intervalo: true }
        ] },
        { num: '32', nome: 'MTV Brasil', videos: [
          { id: 'EHlZEcy24q8', t: 'Mamonas Assassinas · Pelados em Santos (1995)', musica: true },
          { id: 'DjPtwYunRq4', t: 'Skank · Garota Nacional (1996)', musica: true },
          { id: 'Yjvt3NTvaVI', t: 'Charlie Brown Jr · Proibida pra Mim (1997)', musica: true },
          { id: 'HzbOhR_b0XM', t: 'Charlie Brown Jr · Zóio de Lula (1999)', musica: true },
          { id: 'aL7RF2vcC5c', t: 'É o Tchan · Ralando o Tchan', musica: true },
          { id: '1fFvtVnsowM', t: 'É o Tchan · Ariga Tchan (1998)', musica: true },
          { id: 'Sihs30O3qVI', t: 'É o Tchan · Tchan na Selva (1999)', musica: true },
          { id: 'Rr1psSJOzQg', t: 'Disk MTV com Angra (1997)', dias: 'SEMANA', h: '17-19', musica: true },
          { id: '7f9xShH_Vhs', t: 'Disk MTV com Sabrina Parlatore (1996)', dias: 'SEMANA', h: '17-19', musica: true },
          { id: 'iurCtqJfinw', t: 'Disk MTV · Trecho (1996)', dias: 'SEMANA', h: '17-19', musica: true },
          { id: 'dMmd-61N82g', t: 'Vinheta do Gás Total (1996)', intervalo: true },
          { id: '-uNBMs8htT4', t: 'Vinhetas do Disk MTV', intervalo: true },
          { id: 'vPD5SPzdHck', t: 'Vinhetas da MTV Brasil', intervalo: true },
          { id: 'D5rUTXfK8z4', t: 'Vinheta · MTV saindo do ar (1990)', intervalo: true }
        ] }
      ]
    },
    {
      id: 'anos2000',
      rotulo: 'Anos 2000',
      marca: 'MINHA TV · SLIM',
      anos: '2000 a 2010',
      musica: 'Clipes dos anos 2000, um atrás do outro',
      canais: [
        { num: '02', nome: 'TV Cultura', videos: [
          { id: '8R26nn7M208', t: 'Rá-Tim-Bum · Episódio 32 (reprise na TV Cultura)', dias: 'SEMANA', h: '08-12', kids: true },
          { id: 'pqu6J3-LRp8', t: 'Cocoricó · Abertura e encerramento', dias: 'SEMANA', h: '08-12,15-18', kids: true },
          { id: 'IQHjbL0qZbY', t: 'Cocoricó · Abertura e encerramento', dias: 'SEMANA', h: '08-12,15-18', kids: true },
          { id: 'CPyse6dMIH4', t: 'Ilha Rá-Tim-Bum · Abertura (2002)', dias: 'SEMANA', h: '12-18', kids: true },
          { id: 'fspXnq3Q7RU', t: 'Ilha Rá-Tim-Bum · Episódio 1 "Perdidos no Mar" (2002)', dias: 'SEMANA', h: '12-18', kids: true },
          { id: 'FKqSLDJm60Y', t: 'Aberturas de desenhos da TV Cultura (anos 2000)', dias: 'SEMANA', h: '12-18', kids: true },
          { id: 'xhCtZha_reQ', t: 'Roda Viva', dias: 'SEG', h: '22-24' },
          { id: 'ytG4TAHki_M', t: 'Vinheta da TV Cultura (2001)', intervalo: true },
          { id: 'AoyMnBU1vRU', t: 'Vinheta da TV Cultura (2006/2007)', intervalo: true },
          { id: 'umcX19AviwY', t: 'Vinheta de intervalo do Jornal da Cultura (2007/2008)', intervalo: true }
        ] },
        { num: '04', nome: 'SBT', videos: [
          { id: 'pborBLhRbYo', t: 'Bom Dia & Cia com Jéssica e Kauê (2003–2005)', dias: 'SEMANA', h: '07-12', kids: true },
          { id: 'zuaG-3YsnE0', t: 'Chaves · Abertura no SBT', dias: 'SEMANA', h: '08-19', kids: true },
          { id: 'e6bB22G7E2o', t: 'Domingo Legal (18/08/2002)', dias: 'DOM', h: '11-17' },
          { id: 'MTGswg9Hy_8', t: 'Domingo Legal · Xuxa no Parque do Gugu', dias: 'DOM', h: '11-17' },
          { id: 'v0O9Ki4I6vs', t: 'Show do Milhão (08/03/2001)', h: '19-22' },
          { id: 'detrIBy00aI', t: 'Show do Milhão (12/04/2001)', h: '19-22' },
          { id: 'UtURstRRrFw', t: 'Show do Milhão (04/03/2001)', h: '19-22' },
          { id: 'UA8GcYzIOQk', t: 'Show do Milhão (15/07/2001)', h: '19-22' },
          { id: 'cR021aRtw9Q', t: 'Casa dos Artistas · Grande final (2001)', h: '21-24' },
          { id: 'Kt5Vo-x7hy8', t: 'Casa dos Artistas · Último programa (2001)', dias: 'DOM', h: '21-24' },
          { id: 'CvsA5t_Mqj0', t: 'Casa dos Artistas · Grande final (16/12/2001)', dias: 'DOM', h: '21-24' },
          { id: 'PHDrKXaTG84', t: 'Programa do Ratinho · Trecho (2003)', dias: 'SEMANA', h: '21-23' },
          { id: 'Uoo_KXZE0Zc', t: 'Intervalo do SBT (04/10/2005)', intervalo: true },
          { id: 'APbyeIbKdjE', t: 'Intervalo do SBT (05/09/2005)', intervalo: true },
          { id: 'IROgVmzgfKM', t: 'Intervalo do SBT · Programa Hebe (06/10/2003)', intervalo: true },
          { id: '3FkmLwprWNg', t: 'Chamada da Casa dos Artistas (2001)', intervalo: true }
        ] },
        { num: '05', nome: 'TV Globo', videos: [
          { id: 'TN8ixGGe660', t: 'Abertura da TV Globinho (2000–2002)', dias: 'SEMANA', h: '08-12', kids: true },
          { id: '_qQNwnJLiLg', t: 'Vinheta da TV Globinho (2002–2009)', dias: 'SEMANA', h: '08-12', kids: true },
          { id: 'jslsk7FDE2w', t: 'TV Globinho com Letícia Colin (28/05/2004)', dias: 'SEMANA', h: '08-12', kids: true },
          { id: 'cthm4-iTPls', t: 'TV Globinho de Ano Novo (2004)', dias: 'SEMANA', h: '08-12', kids: true },
          { id: '49AMC1K-RJw', t: 'Yu-Gi-Oh! na TV Globinho (2004)', dias: 'SEMANA', h: '08-12', kids: true },
          { id: '81CCNz0zu5o', t: 'Vinheta do Bob Esponja na Globo', dias: 'SEMANA', h: '08-12', kids: true },
          { id: 'Biax7TOEj3I', t: 'Abertura da final Brasil x Alemanha · Copa 2002', h: '06-10' },
          { id: 'eY0qm-31ZAU', t: 'Final da Copa de 2002 · Brasil 2x0 Alemanha (jogo completo)', h: '06-10' },
          { id: '22ocrZjEkJU', t: '2º gol de Ronaldo · Brasil x Alemanha (2002)', h: '06-10' },
          { id: 'yJiOpftRoNU', t: 'Brasil 2x0 Bélgica · Oitavas da Copa 2002', h: '06-10' },
          { id: '3Uq2Gt5N5Z8', t: 'Brasil 2 x 0 Alemanha (2002)', h: '06-10' },
          { id: '8VKuUWE-0KE', t: 'Novelas da Globo nos anos 2000', dias: 'SEG_A_SAB', h: '18-19' },
          { id: '8IklWF_p_sw', t: 'Uga Uga · Abertura (2000)', dias: 'SEG_A_SAB', h: '19-20' },
          { id: 'eAS0XDyI_M8', t: 'O Clone · Abertura (2001)', dias: 'SEG_A_SAB', h: '20-22' },
          { id: '-vPTX1ZFRcc', t: 'Duas Caras · Abertura (2007)', dias: 'SEG_A_SAB', h: '21-22' },
          { id: 'eloXpWbHl-8', t: 'Big Brother Brasil 1 · Abertura (2002)', h: '22-24' },
          { id: '937elPTUk0c', t: 'Big Brother Brasil (2002)', h: '22-24' },
          { id: 'HvEi0d0iKx0', t: 'Leonardo no Domingão do Faustão (07/09/2003)', dias: 'DOM', h: '14-20' },
          { id: 'Ih8vMsJa4Ro', t: 'Domingão do Faustão · Videocassetadas (31/08/2003)', dias: 'DOM', h: '14-20' },
          { id: 'apgtcl_4KnY', t: 'MV Bill no Domingão do Faustão (2004)', dias: 'DOM', h: '14-20' },
          { id: 'z6E9FHo85kQ', t: 'Gugu e Faustão juntos · Junta Brasil (2003)', dias: 'DOM', h: '14-20' },
          { id: '_35GESHE5SI', t: 'Intervalo da Globo · Fantástico (maio de 2005)', intervalo: true },
          { id: 'mGdKP8R656A', t: 'Intervalos da Tela Quente (28/03/2005)', intervalo: true },
          { id: '-lWOxalV0ho', t: 'Intervalos da Tela Quente (04/04/2005)', intervalo: true },
          { id: 'XOOUxz-63uw', t: 'Intervalos de Belíssima (2005)', intervalo: true },
          { id: 'WbuGegayiPs', t: 'Comerciais na Globo · Os Normais', intervalo: true },
          { id: 'bReyliPpBKc', t: 'Comerciais exibidos no ano 2000', intervalo: true },
          { id: 'v_ata31lSo8', t: 'Intervalo da Sessão da Tarde (2006)', intervalo: true },
          { id: 'U2XHmTo9Fhk', t: 'Intervalo com Globeleza (2006)', intervalo: true },
          { id: '_xIuE-l-ObY', t: 'Intervalo do Supercine (2003)', intervalo: true },
          { id: 'DQKk4cydNUc', t: 'Chamada do Domingão do Faustão (2003)', intervalo: true },
          { id: 'Jz-BjrCLeVs', t: 'Chamada do Big Brother Brasil 1 (2002)', intervalo: true }
        ] },
        { num: '07', nome: 'Record', videos: [
          { id: 'Mt08KMETjRk', t: 'A Escrava Isaura · Abertura (2004)', dias: 'SEG_A_SAB', h: '19-21' },
          { id: 'g6k4yxj2YY0', t: 'A Escrava Isaura · Capítulo 22 (2004)', dias: 'SEG_A_SAB', h: '19-21' },
          { id: '7Xncva0vO9E', t: 'Os Mutantes · Abertura (2008)', dias: 'SEG_A_SAB', h: '22-23' },
          { id: 'Jni0PtSVsWM', t: 'Os Mutantes · Abertura', dias: 'SEG_A_SAB', h: '22-23' },
          { id: '9Q9xPrrNZQE', t: 'Estreia do Domingo Espetacular (2004)', dias: 'DOM', h: '19-23' },
          { id: 'dfhMU0AuBJ0', t: 'Programação da Record na estreia do Domingo Espetacular (2004)', dias: 'DOM', h: '19-23' },
          { id: 'obLBEW_jR28', t: 'Intervalo do Cine Aventura (24/11/2006)', intervalo: true },
          { id: '-78IpWoRUSc', t: 'Intervalos da Record · Luz do Sol (24/04/2007)', intervalo: true },
          { id: '0VTvJ-_4phM', t: 'Vinheta de intervalo dos filmes da Record (2005)', intervalo: true },
          { id: 'ZbAJl5FRtEY', t: 'Chamada da estreia de A Escrava Isaura (2004)', intervalo: true }
        ] },
        { num: '09', nome: 'RedeTV!', videos: [
          { id: 'rGrqZnlwRqA', t: 'Te Vi na TV com João Kléber (1999)', dias: 'SEMANA', h: '20-22' },
          { id: 'oMsbC0VXk9g', t: 'Te Vi na TV · Trechos (1999)', dias: 'SEMANA', h: '20-22' },
          { id: 'GGHv11n13z0', t: 'Te Vi na TV · A estreia de João Kléber', dias: 'SEMANA', h: '20-22' },
          { id: 'sp4gBzeFmIs', t: 'SuperPop com Luciana Gimenez · Dercy Gonçalves (26/07/2005)', dias: 'SEMANA', h: '22-24' },
          { id: 'XTwsO0zGj7c', t: 'Pânico na TV (02/01/2005)', dias: 'DOM', h: '18-23' },
          { id: 'cD06rlqS6Qw', t: 'Pânico na TV (09/01/2005)', dias: 'DOM', h: '18-23' },
          { id: 'sYp0vblBfGc', t: 'Pânico na TV (16/01/2005)', dias: 'DOM', h: '18-23' },
          { id: 'mLjAjcYI7A8', t: 'Programa 100 do Pânico na TV (17/08/2005)', dias: 'DOM', h: '18-23' },
          { id: 'qC0Nhw13L-E', t: 'Pânico na TV · Vesgo e Silvio na Copa de 2006', dias: 'DOM', h: '18-23' },
          { id: 'w5Ge4AMNIas', t: 'Pânico na TV · Trecho (15/05/2005)', dias: 'DOM', h: '18-23' },
          { id: 'k1j8jqU9EfM', t: 'Intervalo da RedeTV! · Betty, a Feia (27/06/2003)', intervalo: true },
          { id: 'ncwRO3Gzuqk', t: 'Intervalo da RedeTV! · Betty, a Feia (27/06/2003) parte 2', intervalo: true },
          { id: 'qiWgcGmET80', t: 'Intervalo da RedeTV! · Betty, a Feia (2003)', intervalo: true },
          { id: 'txFsM8s-_Y0', t: 'Chamada do Eu Vi na TV com João Kléber', intervalo: true }
        ] },
        { num: '11', nome: 'TV Gazeta', videos: [
          { id: 'x5cdCh9WAj8', t: 'Mulheres com Cátia Fonseca · Sensitiva Márcia Fernandes', dias: 'SEMANA', h: '13-17' },
          { id: 'piOIkinulPc', t: 'Mulheres com Cátia Fonseca · Viciado em pimentas', dias: 'SEMANA', h: '13-17' },
          { id: 'lFX4nDZ0yFY', t: 'Todo Seu com Ronnie Von · Rubber Soul', dias: 'SEMANA', h: '22-24' },
          { id: '75lScwEq7ow', t: 'Todo Seu com Ronnie Von · Hits Again', dias: 'SEMANA', h: '22-24' },
          { id: 'ty8Y36Sczzg', t: 'Todo Seu com Ronnie Von · Nany People e Rogéria', dias: 'SEMANA', h: '22-24' },
          { id: 'FOYDV0svQPs', t: 'Vinheta da TV Gazeta (2000–2003)', intervalo: true },
          { id: 'BeEXQTWZvZ8', t: 'Vinheta da TV Gazeta (2002)', intervalo: true },
          { id: 'E-la3WQ9yyw', t: 'Vinheta da TV Gazeta (2005)', intervalo: true },
          { id: '6RBGJqYKWhQ', t: 'Vinheta de fim de ano da TV Gazeta (2003)', intervalo: true }
        ] },
        { num: '13', nome: 'Band', videos: [
          { id: 'wPC7olgiwZc', t: 'Joga 10 · Abertura (2005)', dias: 'DOM', h: '11-14' },
          { id: 'CYay0K9T2S4', t: 'CQC · Programa completo (09/03/2009)', dias: 'SEG', h: '22-24' },
          { id: 'ch8LCXMEAwg', t: 'CQC · Programa completo (16/03/2009)', dias: 'SEG', h: '22-24' },
          { id: 'DHTiLjmu9_M', t: 'Intervalo da Band · Jogo Aberto (01/10/2009)', intervalo: true },
          { id: 'Mq3UXBXKV28', t: 'Intervalo da Band · Band Folia (2006)', intervalo: true }
        ] },
        { num: '32', nome: 'MTV Brasil', videos: [
          { id: 'oyikMlvYTC8', t: 'Rouge · Ragatanga (2002)', musica: true },
          { id: 'aXJ_Ub1xbhw', t: 'Pitty · Admirável Chip Novo (2003)', musica: true },
          { id: 'W4-G-itMgjI', t: 'Pitty · Máscara (2003)', musica: true },
          { id: 'x7WHL-o5tMo', t: 'Pitty · Equalize (2004)', musica: true },
          { id: 't_7Fc_wZgEM', t: 'Pitty · Semana que Vem (2004)', musica: true },
          { id: 'bzh6nH0RBZ0', t: 'Capital Inicial · À Sua Maneira (2002)', musica: true },
          { id: 'M7hIP41Cf8o', t: 'Charlie Brown Jr · Confisco', musica: true },
          { id: '0dLX40UMUKo', t: 'Charlie Brown Jr · Céu Azul (2009)', musica: true },
          { id: 'ZX4-_f-66FU', t: 'Piores Clipes do Mundo com Marcos Mion (11/2001)', h: '21-23' },
          { id: 'OrhMDE6oVhk', t: 'Hermes e Renato · Programa completo (2004)', h: '22-24' },
          { id: '8SGAU9UUMsk', t: 'Hermes e Renato · Bastidores (2000)', h: '22-24' },
          { id: '7GvpWl--X3s', t: 'Hermes e Renato', h: '22-24' },
          { id: 'G8VLd5gS8OI', t: 'Top Top MTV · Abertura e vinhetas (2005)', intervalo: true },
          { id: 'O3nau-Bs6ik', t: 'Vinheta da MTV · “Desligue a TV e vá ler um livro”', intervalo: true },
          { id: 'nL3Rmbu01yQ', t: 'Vinheta da MTV Brasil (2005)', intervalo: true }
        ] }
      ]
    }
  ]
};
