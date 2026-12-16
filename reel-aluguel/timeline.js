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

    // Narração v3 (nome correto): public/narracao-roxxo-aluguel.mp3, começa em 1,0 s (tempos medidos na fala).
    voiceStart: 1.0,

    // Cena 1 — loja acesa ("Você construiu seu negócio no perfil. Postou, respondeu, vendeu.")
    custEnter: [1.0, 3.9],
    windowBoxes: [0.0, 3.63, 4.25, 4.9], // uma caixa por palavra: postou, respondeu, vendeu
    noticeIn: 6.9, // "A regra muda"
    passerIgnore: 8.1, // "o alcance cai"
    lightFlickerStart: 9.4, // "a vitrine apaga"
    title1In: 10.3,
    title1Out: 11.9,

    // Cena 2 — despejo ("e você percebe: oito anos de trabalho e nenhuma chave.")
    doorOpen: 11.0,
    walkOutStart: 11.0,
    walkOutEnd: 13.0,
    title2In: 12.13,
    title2Line2: 13.98,
    passersStart: 12.0,
    passersDur: 2.6,
    title2Out: 15.0,

    // Cena 3 — cliente pergunta ("Porque a rede social é vitrine alugada.")
    rearrangeStart: 15.1,
    sitStart: 15.4,
    askerIn: 15.1,
    askerStop: 16.0,
    bubble3In: 16.0,
    title3In: 16.2,
    bubble3Out: 17.8,
    title3Out: 17.9,

    // Cena 4 — terreno, chave e R ("O terreno é dos outros. A ROXXO constrói o seu endereço na internet.")
    askerLeave: 17.8,
    standUp: 17.8,
    panStart: 18.0,
    panEnd: 19.4,
    keyIn: 19.3,
    keySpinEnd: 19.8,
    keyToSign: 19.8,
    signFlicker: 19.9,
    signOn: 20.35,
    title4In: 19.84,
    title4Line2: 21.1,
    title4Out: 22.6,

    // Cena 5 — fachada ("Um site sob medida, pensado para o celular, com seu nome na placa
    // e o cliente chamando direto no WhatsApp.")
    wallsUp: 21.2,
    ownerToSide: 21.4,
    signMorph: 22.7,
    vitrineUp: 22.9,
    vitrineLight: 23.3,
    proofIn: 23.8,
    boxesIn: [24.2, 24.6, 25.0, 25.4],
    counterUp: 24.9,
    signTextIn: 27.2, // "com seu nome na placa"
    doorUp: 28.0,
    doorTextIn: 29.5, // "WhatsApp"
    ownerWave: 29.6,

    // Cena 6 — clientes ("Encontrado. Entendido. Chamado.")
    clientsIn: 29.2,
    zoomStart: 29.8,
    zoomEnd: 30.7,
    clientsStop: 30.84,
    title6Words: [30.84, 31.94, 33.0],
    lookUp: 31.8,
    bubble6In: 31.3,
    bubble6Out: 32.8,
    clientsEnter: 33.0,
    clientsInside: 33.9,
    title6Out: 33.8,

    // Cena 7 — assinatura ("A rede social é vitrine alugada. Site é endereço seu.
    // Se o alcance cair amanhã, seu cliente te acha onde?") e assinatura completa parada de 43 a 50 s
    worldFade: 33.9,
    key7In: 34.2,
    key7ToR: 35.4,
    wordmark: 36.2,
    phraseIn: [34.19, 36.42],
    phraseOut: 38.4,
    handleIn: 37.5,
    questionIn: [38.69, 40.55],
  };
  TL.beat = 60 / TL.BPM;
  root.TL = TL;
})(typeof window !== 'undefined' ? window : globalThis);
