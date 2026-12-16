// Linha do tempo única do reel: usada pelo desenho (scene.js) e pela trilha (audio.mjs).
// 120 BPM -> 1 batida = 0,5 s. Toda chave cai numa batida ou meia batida.
(function (root) {
  const TL = {
    W: 1080,
    H: 1920,
    FPS: 30,
    BPM: 120,
    DURATION: 50, // 25 compassos de 4 tempos
    colors: {
      bg: '#0A0A0A',
      lime: '#C6FF1A',
      white: '#FFFFFF',
      gray: '#A9A196', // cinza quente das caixas
    },
    safe: { x: 96, top: 260, bottom: 1920 - 420 },
    ground: 1480,

    // Narração: public/narracao-roxxo-aluguel.mp3, começa em 1,0 s (tempos medidos na fala).
    voiceStart: 1.0,

    // Cena 1 — loja acesa ("Você construiu seu negócio no perfil. Postou, respondeu, vendeu.")
    custEnter: [1.0, 3.9],
    windowBoxes: [0.0, 3.26, 4.0, 4.7], // uma caixa por palavra: postou, respondeu, vendeu
    noticeIn: 6.9, // "A regra muda"
    passerIgnore: 8.0, // "o alcance cai"
    lightFlickerStart: 9.36, // "a vitrine apaga"
    title1In: 10.3,
    title1Out: 12.0,

    // Cena 2 — despejo ("e você percebe: oito anos de trabalho e nenhuma chave.")
    doorOpen: 11.0,
    walkOutStart: 11.0,
    walkOutEnd: 13.0,
    title2In: 12.27,
    title2Line2: 13.99,
    passersStart: 12.0,
    passersDur: 2.6,
    title2Out: 15.0,

    // Cena 3 — cliente pergunta ("Porque a rede social é vitrine alugada.")
    rearrangeStart: 15.1,
    sitStart: 15.4,
    askerIn: 15.1,
    askerStop: 16.2,
    bubble3In: 16.2,
    title3In: 16.5,
    bubble3Out: 18.2,
    title3Out: 18.4,

    // Cena 4 — terreno, chave e R ("O terreno é dos outros. A ROXXO constrói o seu endereço na internet.")
    askerLeave: 18.2,
    standUp: 18.2,
    panStart: 18.4,
    panEnd: 19.9,
    keyIn: 19.9,
    keySpinEnd: 20.5,
    keyToSign: 20.5,
    signFlicker: 20.6,
    signOn: 21.05,
    title4In: 20.5,
    title4Line2: 21.7,
    title4Out: 23.3,

    // Cena 5 — fachada ("Um site sob medida, pensado para o celular, com seu nome na placa
    // e o cliente chamando direto no WhatsApp.")
    wallsUp: 21.9,
    ownerToSide: 22.2,
    signMorph: 23.4,
    vitrineUp: 23.8,
    vitrineLight: 24.3,
    proofIn: 24.8,
    boxesIn: [25.3, 25.7, 26.1, 26.5],
    counterUp: 26.1,
    signTextIn: 27.0, // "com seu nome na placa"
    doorUp: 28.7,
    doorTextIn: 29.9, // "WhatsApp"
    ownerWave: 30.0,

    // Cena 6 — clientes ("Encontrado. Entendido. Chamado.")
    clientsIn: 29.9,
    zoomStart: 30.5,
    zoomEnd: 31.4,
    clientsStop: 31.45,
    title6Words: [31.45, 32.51, 33.54],
    lookUp: 32.4,
    bubble6In: 31.9,
    bubble6Out: 33.3,
    clientsEnter: 33.5,
    clientsInside: 34.4,
    title6Out: 34.3,

    // Cena 7 — assinatura ("A rede social é vitrine alugada. Site é endereço seu.
    // Se o alcance cair amanhã, seu cliente te acha onde?") e assinatura completa parada de 43 a 50 s
    worldFade: 34.4,
    key7In: 34.8,
    key7ToR: 36.0,
    wordmark: 36.8,
    phraseIn: [34.81, 37.21],
    phraseOut: 39.0,
    handleIn: 38.2,
    questionIn: [39.35, 41.03],
  };
  TL.beat = 60 / TL.BPM;
  root.TL = TL;
})(typeof window !== 'undefined' ? window : globalThis);
