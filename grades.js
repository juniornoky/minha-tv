/*
  GRADES DE PROGRAMAÇÃO (modo Ao Vivo)
  ------------------------------------
  A cada dia, cada TV sorteia um ANO (Anos 90: 1990 a 1999 · Anos 2000: 2000 a 2010) e passa a grade
  daquele dia da semana naquele ano, das 6h da manhã até a madrugada. O dia da TV começa às 6h:
  o que passa de 00:00 às 05:59 é a madrugada do dia anterior.

  Cada linha:   HH:MM Programa [1990-1994] | Outro programa [1995-1999]
    - o horário é quando o programa começa (ele vai até o próximo horário);
    - os anos entre colchetes dizem em que anos ele estava nesse horário. Sem anos = todos os anos da TV;
    - "|" separa os programas que ocuparam esse horário em anos diferentes;
    - FORA DO AR = a emissora encerrava a programação (aparece o encerramento e as barras coloridas);
    - Reprises = episódios de qualquer programa da emissora (para horários sem programa próprio).

  SEMANA = segunda a sexta · SAB = sábado · DOM = domingo.
  SEG, TER, QUA, QUI, SEX = só naquele dia: a linha troca o programa daquele horário na grade da SEMANA.

  O programa precisa ter vídeos no catalogo.js com o mesmo nome (campo "p"). Programa sem nenhum vídeo
  sai da grade e o programa anterior continua no horário dele. Se o programa tiver menos vídeo do que
  o horário, os vídeos dele se repetem (com os intervalos da emissora entre eles), como uma maratona.
  Os horários são aproximados, pela grade de cada época em São Paulo.
*/
window.MINHA_TV_GRADES = {
  anos90: {
    anos: [1990, 1999],
    canais: {
      '02': { // TV Cultura
        SEMANA: `
          06:00 Telecurso 2º Grau [1990-1994] | Telecurso 2000 [1995-1999]
          07:30 Glub Glub [1991-1996] | Cocoricó [1997-1999]
          08:00 Rá-Tim-Bum [1990-1993] | Castelo Rá-Tim-Bum [1994-1999]
          08:30 X-Tudo [1992-1999]
          09:00 Mundo da Lua [1991-1995] | Cocoricó [1996-1999]
          09:30 Desenhos da Cultura
          12:00 Castelo Rá-Tim-Bum [1994-1999] | Rá-Tim-Bum [1990-1993]
          12:30 Glub Glub [1991-1996] | Cocoricó [1997-1999]
          13:00 Mundo da Lua
          14:00 Telecurso 2º Grau [1990-1994] | Telecurso 2000 [1995-1999]
          15:00 Desenhos da Cultura
          17:30 Castelo Rá-Tim-Bum [1994-1999] | Rá-Tim-Bum [1990-1993]
          18:00 X-Tudo [1992-1999]
          18:30 Matéria Prima [1990-1997]
          19:30 Metrópolis
          20:30 Jornal da Cultura
          21:00 Vitrine
          22:00 Cinema na Cultura
          00:00 FORA DO AR`,
        SEG: `22:00 Roda Viva`,
        SAB: `
          07:00 Desenhos da Cultura
          09:00 Castelo Rá-Tim-Bum [1994-1999] | Rá-Tim-Bum [1990-1993]
          10:00 X-Tudo [1992-1999]
          11:00 Confissões de Adolescente [1994-1996]
          12:00 Glub Glub [1991-1996] | Cocoricó [1997-1999]
          13:00 Viola, Minha Viola
          15:00 Cinema na Cultura
          20:30 Jornal da Cultura
          21:00 Cinema na Cultura
          00:00 FORA DO AR`,
        DOM: `
          07:00 Desenhos da Cultura
          09:00 Castelo Rá-Tim-Bum [1994-1999] | Rá-Tim-Bum [1990-1993]
          10:00 Viola, Minha Viola
          12:00 Mundo da Lua
          13:00 Cinema na Cultura
          20:00 Roda Viva
          21:30 Cinema na Cultura
          00:00 FORA DO AR`
      },
      '04': { // SBT
        SEMANA: `
          06:00 Sessão Desenho [1990-1992] | Bom Dia & Cia [1993-1999]
          11:00 Chaves
          12:00 Chapolin
          12:30 Carrossel [1991-1992] | Maria do Bairro [1997-1998] | A Usurpadora [1999]
          14:00 Sessão Desenho [1990-1996] | Fantasia [1997-1999]
          16:00 Programa Livre [1991-1999]
          17:00 Chaves
          18:00 Aqui Agora [1991-1997] | Disney Club [1998-1999]
          19:30 TJ Brasil [1990-1997] | Jornal do SBT [1998-1999]
          20:30 Carrossel [1991-1992] | Chiquititas [1997-1999]
          21:30 Programa do Ratinho [1998-1999] | Cine Espetacular [1990-1997]
          23:30 Jô Soares Onze e Meia
          00:30 Cine Espetacular`,
        SEG: `21:30 Hebe`,
        QUI: `21:30 A Praça é Nossa`,
        SAB: `
          06:00 Sessão Desenho [1990-1992] | Bom Dia & Cia [1993-1999]
          11:00 Chaves
          13:00 Sessão Desenho
          15:00 Sabadão Sertanejo [1993-1997] | Cine Espetacular [1990-1992] | Fantasia [1998-1999]
          18:00 Chaves
          20:00 Viva a Noite [1990-1992] | Cine Espetacular [1993-1999]
          23:30 Cine Espetacular`,
        DOM: `
          06:00 Sessão Desenho
          11:00 Domingo Legal [1993-1999] | Show de Calouros [1990-1992]
          17:00 Programa Silvio Santos
          22:00 Cine Espetacular`
      },
      '05': { // TV Globo
        SEMANA: `
          06:00 Telecurso 2º Grau [1990-1994] | Telecurso 2000 [1995-1999]
          06:30 Bom Dia São Paulo
          07:15 Bom Dia Brasil
          08:00 Xou da Xuxa [1990-1992] | TV Colosso [1993-1997] | Angel Mix [1998-1999]
          12:00 SPTV
          12:30 Globo Esporte
          13:00 Jornal Hoje
          13:30 Vídeo Show
          14:00 Vale a Pena Ver de Novo
          15:00 Sessão da Tarde
          17:00 Escolinha do Professor Raimundo [1990-1995] | Malhação [1996-1999]
          18:00 Novela das Seis
          18:50 SPTV
          19:05 Lua Cheia de Amor [1990-1991] | Vamp [1992] | Novela das Sete [1993-1999]
          20:00 Jornal Nacional
          20:30 Explode Coração [1995] | O Rei do Gado [1996-1997] | Novela das Oito [1990-1994] | Novela das Oito [1998-1999]
          21:30 Tela Quente
          23:30 Jornal da Globo
          00:00 Corujão`,
        TER: `21:30 Comédia da Vida Privada [1995-1997] | Tela Quente [1990-1994] | Tela Quente [1998-1999]`,
        QUI: `21:30 Você Decide [1992-1999] | Tela Quente [1990-1991]`,
        SEX: `21:30 Globo Repórter`,
        SAB: `
          06:00 Telecurso 2º Grau [1990-1994] | Telecurso 2000 [1995-1999]
          07:00 Xou da Xuxa [1990-1992] | TV Colosso [1993-1997] | Angel Mix [1998-1999]
          12:00 SPTV
          12:30 Globo Esporte
          13:00 Jornal Hoje
          13:30 Sessão de Sábado
          17:00 Escolinha do Professor Raimundo [1990-1995] | Sessão de Sábado [1996-1999]
          20:00 Jornal Nacional
          20:30 Explode Coração [1995] | O Rei do Gado [1996-1997] | Novela das Oito [1990-1994] | Novela das Oito [1998-1999]
          21:30 Supercine
          00:00 Corujão`,
        DOM: `
          06:00 Globo Rural
          08:00 Pequenas Empresas Grandes Negócios
          09:00 Esporte Espetacular
          12:00 Temperatura Máxima
          14:00 Futebol
          17:00 Domingão do Faustão
          20:30 Fantástico
          22:30 Sai de Baixo [1996-1999] | Domingo Maior [1990-1995]
          23:30 Domingo Maior`
      },
      '07': { // Record
        SEMANA: `
          06:00 Despertar da Fé
          08:00 Note e Anote
          12:00 Record em Notícias
          13:00 Note e Anote
          15:00 Cine Record
          18:00 Cidade Alerta [1995-1999] | Cine Record [1990-1994]
          20:00 Jornal da Record
          21:00 Ratinho Livre [1997] | Arquivo X [1995-1996] | Cine Record [1990-1994] | Cine Record [1998-1999]
          23:00 25ª Hora
          00:30 Fala que Eu Te Escuto`,
        SAB: `
          08:00 Desenhos da Record
          12:00 Cine Record
          20:00 Jornal da Record
          21:00 Cine Record
          00:30 Fala que Eu Te Escuto`,
        DOM: `
          08:00 Desenhos da Record
          12:00 Cine Record
          21:00 Arquivo X [1995-1999] | Cine Record [1990-1994]
          00:30 Fala que Eu Te Escuto`
      },
      '09': { // Rede Manchete
        SEMANA: `
          06:00 Desenhos da Manchete
          08:00 Clube da Criança
          12:00 Jornal da Manchete
          12:30 Os Cavaleiros do Zodíaco [1994-1998] | Jaspion [1990-1993]
          13:00 Changeman [1990-1993] | Sailor Moon [1996-1998] | Desenhos da Manchete [1994-1995] | Desenhos da Manchete [1999]
          14:00 Desenhos da Manchete
          18:00 Os Cavaleiros do Zodíaco [1994-1998] | Jaspion [1990-1993]
          18:30 Yu Yu Hakusho [1997-1998] | Desenhos da Manchete [1990-1996] | Desenhos da Manchete [1999]
          19:30 Jornal da Manchete
          20:30 Pantanal [1990] | Ana Raio e Zé Trovão [1991] | Xica da Silva [1996-1997] | Cine Manchete [1992-1995] | Cine Manchete [1998-1999]
          21:30 Cine Manchete
          00:00 Shock`,
        SAB: `
          06:00 Desenhos da Manchete
          08:00 Clube da Criança
          12:00 Os Cavaleiros do Zodíaco [1994-1998] | Jaspion [1990-1993]
          13:00 Cine Manchete
          20:30 Cine Manchete
          00:00 Shock`,
        DOM: `
          06:00 Desenhos da Manchete
          10:00 Cine Manchete
          20:30 Cine Manchete
          00:00 FORA DO AR`
      },
      '11': { // CNT/Gazeta
        SEMANA: `
          07:00 Jornal da Gazeta
          08:00 Reprises
          13:00 Mulheres
          17:00 Hugo Game [1995-1999] | Reprises [1990-1994]
          19:00 Jornal da Gazeta
          20:00 Reprises
          00:00 FORA DO AR`,
        SAB: `
          08:00 Reprises
          16:00 Furacão 2000
          20:00 Reprises
          00:00 FORA DO AR`,
        DOM: `
          08:00 Reprises
          20:00 Mesa Redonda
          22:00 Reprises
          00:00 FORA DO AR`
      },
      '13': { // Band
        SEMANA: `
          06:00 Primeiro Jornal
          07:00 Desenhos da Band
          12:00 Esporte Total
          14:00 Cine Band
          18:00 Jornal da Band
          19:00 Esporte Total
          20:00 Cine Band
          23:00 Jornal da Noite
          00:00 Cine Band`,
        SAB: `
          07:00 Desenhos da Band
          12:00 Cine Band
          16:00 H [1996-1999] | Clube do Bolinha [1990-1995]
          20:00 Cine Band
          00:00 FORA DO AR`,
        DOM: `
          07:00 Desenhos da Band
          11:00 Show do Esporte
          20:00 Cine Band
          00:00 FORA DO AR`
      },
      '32': { // MTV Brasil
        SEMANA: `
          06:00 Clipes
          12:00 Disk MTV
          13:00 Clipes
          17:00 Disk MTV
          18:00 Gás Total [1996-1999] | Clipes [1990-1995]
          19:00 Clipes
          00:00 FORA DO AR`,
        SAB: `
          08:00 Clipes
          00:00 FORA DO AR`,
        DOM: `
          08:00 Clipes
          00:00 FORA DO AR`
      }
    }
  },

  anos2000: {
    anos: [2000, 2010],
    canais: {
      '02': { // TV Cultura
        SEMANA: `
          06:00 Telecurso 2000
          07:00 Cocoricó
          07:30 Rá-Tim-Bum
          08:00 Castelo Rá-Tim-Bum
          08:30 Teletubbies [2000-2004] | Vila Sésamo [2007-2010] | Cocoricó [2005-2006]
          09:00 Desenhos da Cultura
          12:00 Ilha Rá-Tim-Bum [2002-2004] | Castelo Rá-Tim-Bum [2000-2001] | Castelo Rá-Tim-Bum [2005-2010]
          12:30 Cocoricó
          13:00 Desenhos da Cultura
          17:30 Castelo Rá-Tim-Bum
          18:00 Ilha Rá-Tim-Bum [2002-2004] | Desenhos da Cultura [2000-2001] | Desenhos da Cultura [2005-2010]
          19:00 Metrópolis
          20:00 Jornal da Cultura
          21:00 Provocações
          22:00 Cinema na Cultura
          00:00 FORA DO AR`,
        SEG: `22:00 Roda Viva`,
        SAB: `
          07:00 Desenhos da Cultura
          09:00 Castelo Rá-Tim-Bum
          10:00 Cocoricó
          12:00 Viola, Minha Viola
          14:00 Cinema na Cultura
          20:00 Jornal da Cultura
          21:00 Cinema na Cultura
          00:00 FORA DO AR`,
        DOM: `
          07:00 Desenhos da Cultura
          09:00 Viola, Minha Viola
          11:00 Castelo Rá-Tim-Bum
          13:00 Cinema na Cultura
          20:00 Roda Viva
          21:30 Cinema na Cultura
          00:00 FORA DO AR`
      },
      '04': { // SBT
        SEMANA: `
          06:00 Jornal do SBT
          07:00 Bom Dia & Cia
          11:30 Chaves
          12:30 Chapolin
          13:00 Novela Mexicana
          14:00 Casos de Família [2004-2010] | Novela Mexicana [2000-2003]
          15:00 Novela Mexicana
          17:00 Chaves
          18:00 Novela Mexicana
          19:15 SBT Brasil [2005-2010] | Jornal do SBT [2000-2004]
          20:00 Show do Milhão [2000-2003] | Novela Mexicana [2004-2010]
          21:15 Programa do Ratinho [2000-2006] | Supernanny [2007-2010]
          22:30 Casa dos Artistas [2001-2004] | Cine Espetacular [2000] | Cine Espetacular [2005-2010]
          23:45 Jornal do SBT
          00:30 Cine Espetacular`,
        SEG: `22:30 Hebe`,
        QUI: `22:30 A Praça é Nossa`,
        SAB: `
          07:00 Bom Dia & Cia
          11:00 Chaves
          13:00 Cine Espetacular
          17:00 Chaves
          20:00 Cine Espetacular
          00:00 Cine Espetacular`,
        DOM: `
          07:00 Sessão Desenho
          11:00 Domingo Legal
          17:00 Programa Silvio Santos
          22:00 Cine Espetacular`
      },
      '05': { // TV Globo
        SEMANA: `
          06:00 Telecurso 2000
          06:30 Bom Dia São Paulo
          07:15 Bom Dia Brasil
          08:15 Mais Você
          09:30 Bambuluá [2000-2001] | Xuxa no Mundo da Imaginação [2002-2004] | TV Globinho [2005-2010]
          10:30 TV Globinho
          11:30 Sítio do Picapau Amarelo [2001-2007] | TV Globinho [2000] | TV Globinho [2008-2010]
          12:00 SPTV
          12:45 Globo Esporte
          13:15 Jornal Hoje
          13:45 Vídeo Show
          14:15 Vale a Pena Ver de Novo
          15:00 Sessão da Tarde
          17:00 Malhação
          18:00 Novela das Seis
          18:50 SPTV
          19:10 Uga Uga [2000-2001] | Novela das Sete [2002-2010]
          20:00 Jornal Nacional
          20:45 O Clone [2001-2002] | Duas Caras [2007-2008] | Novela das Oito [2000] | Novela das Oito [2003-2006] | Novela das Oito [2009-2010]
          21:45 Tela Quente
          23:00 Big Brother Brasil [2002-2010] | Tela Quente [2000-2001]
          23:45 Jornal da Globo
          00:30 Programa do Jô
          01:30 Corujão`,
        TER: `21:45 A Grande Família [2001-2010] | Tela Quente [2000]`,
        QUA: `21:45 Futebol`,
        QUI: `21:45 Linha Direta [2000-2007] | Tela Quente [2008-2010]`,
        SEX: `21:45 Globo Repórter`,
        SAB: `
          06:00 Telecurso 2000
          07:00 TV Globinho
          12:00 SPTV
          12:45 Globo Esporte
          13:15 Jornal Hoje
          14:00 Estrelas [2006-2010] | Sessão de Sábado [2000-2005]
          15:00 Caldeirão do Huck
          17:00 Sessão de Sábado
          20:00 Jornal Nacional
          20:45 O Clone [2001-2002] | Duas Caras [2007-2008] | Novela das Oito [2000] | Novela das Oito [2003-2006] | Novela das Oito [2009-2010]
          22:00 Zorra Total
          23:00 Supercine
          01:00 Altas Horas`,
        DOM: `
          06:00 Globo Rural
          07:30 Pequenas Empresas & Grandes Negócios
          08:00 Esporte Espetacular
          12:00 Temperatura Máxima
          16:00 Futebol
          18:00 Domingão do Faustão
          20:30 Fantástico
          23:00 Domingo Maior`
      },
      '07': { // Record
        SEMANA: `
          06:00 Fala que Eu Te Escuto
          08:00 Note e Anote [2000-2004] | Hoje em Dia [2005-2010]
          12:00 São Paulo no Ar
          13:00 Desenhos da Record
          15:00 Cine Aventura
          18:00 Cidade Alerta
          19:15 A Escrava Isaura [2004-2005] | Novela da Record [2000-2003] | Novela da Record [2006-2010]
          20:15 Jornal da Record
          21:00 Os Mutantes [2008-2009] | Cine Aventura [2000-2007] | Cine Aventura [2010]
          22:30 Câmera Record
          00:00 Fala que Eu Te Escuto`,
        SAB: `
          08:00 Desenhos da Record
          12:00 Programa Raul Gil [2000-2005] | Cine Aventura [2006-2010]
          18:00 Cine Aventura
          00:00 Fala que Eu Te Escuto`,
        DOM: `
          08:00 Desenhos da Record
          12:00 Tudo é Possível [2005-2010] | Cine Aventura [2000-2004]
          19:00 Domingo Espetacular [2004-2010] | Cine Aventura [2000-2003]
          23:00 Cine Aventura
          01:00 Fala que Eu Te Escuto`
      },
      '09': { // RedeTV!
        SEMANA: `
          06:00 TV Kids
          10:00 Bom Dia Mulher
          12:00 Leitura Dinâmica
          13:00 TV Kids
          15:00 A Tarde é Sua [2006-2010] | TV Kids [2000-2005]
          18:00 Bola na Rede
          19:30 RedeTV! News
          20:30 Te Vi na TV
          22:00 SuperPop
          00:00 Leitura Dinâmica`,
        SAB: `
          08:00 TV Kids
          14:00 Cine RedeTV!
          22:00 SuperPop
          00:00 Cine RedeTV!`,
        DOM: `
          08:00 TV Kids
          14:00 Cine RedeTV!
          18:00 Pânico na TV [2003-2010] | Cine RedeTV! [2000-2002]
          23:00 Cine RedeTV!`
      },
      '11': { // TV Gazeta
        SEMANA: `
          07:00 Manhã Gazeta
          10:00 Você Bonita
          13:00 Mulheres
          18:00 Gazeta Esportiva
          19:00 Jornal da Gazeta
          20:00 Reprises
          22:00 Todo Seu [2004-2010] | Reprises [2000-2003]
          00:00 FORA DO AR`,
        SAB: `
          08:00 Reprises
          20:00 Reprises
          00:00 FORA DO AR`,
        DOM: `
          08:00 Reprises
          20:00 Mesa Redonda
          22:00 Reprises
          00:00 FORA DO AR`
      },
      '13': { // Band
        SEMANA: `
          06:00 Primeiro Jornal
          07:00 Desenhos da Band
          11:00 Jogo Aberto [2007-2010] | Desenhos da Band [2000-2006]
          12:30 Cine Band
          17:00 Brasil Urgente [2001-2010] | Cine Band [2000]
          19:20 Jornal da Band
          20:15 Cine Band
          22:15 Cine Band
          00:00 Jornal da Noite`,
        SEG: `22:15 CQC [2008-2010] | Cine Band [2000-2007]`,
        SAB: `
          07:00 Desenhos da Band
          12:00 Cine Band
          20:00 Cine Band
          00:00 FORA DO AR`,
        DOM: `
          07:00 Desenhos da Band
          11:00 Joga 10 [2005-2006] | Show do Esporte [2000-2004] | Show do Esporte [2007-2010]
          14:00 Futebol
          18:00 Cine Band
          00:00 FORA DO AR`
      },
      '32': { // MTV Brasil
        SEMANA: `
          06:00 Clipes
          12:00 Disk MTV
          13:00 Clipes
          17:00 Disk MTV
          18:00 Clipes
          21:00 Piores Clipes do Mundo [2000-2002] | Clipes [2003-2010]
          22:00 Hermes e Renato
          23:00 Clipes
          00:00 FORA DO AR`,
        SAB: `
          08:00 Clipes
          22:00 Hermes e Renato
          23:00 Clipes
          00:00 FORA DO AR`,
        DOM: `
          08:00 Clipes
          00:00 FORA DO AR`
      }
    }
  }
};
