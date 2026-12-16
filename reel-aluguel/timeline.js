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

    // Cena 1 — gancho
    noticeIn: 0.0,
    lightFlickerStart: 1.0,
    lightOffAt: 1.5,
    title1In: 1.5,
    title1Out: 2.75,

    // Cena 2 — despejo
    doorOpen: 3.0,
    walkOutStart: 3.0,
    walkOutEnd: 6.0,
    title2In: 3.5,
    passersStart: 6.0,
    passersEnd: 9.5,
    title2Out: 9.5,

    // Cena 3 — sentado nas caixas
    rearrangeStart: 10.0,
    sitStart: 10.5,
    askerIn: 10.5,
    askerStop: 12.0,
    bubble3In: 12.0,
    title3In: 13.0,
    bubble3Out: 15.5,
    title3Out: 15.5,

    // Cena 4 — chave e R
    askerLeave: 16.0,
    standUp: 16.0,
    panStart: 16.5,
    panEnd: 18.0,
    keyIn: 18.0,
    keySpinEnd: 19.5,
    keyToSign: 19.5,
    signFlicker: 20.0,
    signOn: 20.5,
    title4In: 21.0,
    title4Out: 23.75,

    // Cena 5 — fachada
    signMorph: 24.0,
    signTextIn: 24.5,
    ownerToSide: 24.5,
    wallsUp: 25.5,
    vitrineUp: 26.5,
    vitrineLight: 27.0,
    proofIn: 27.5,
    counterUp: 28.5,
    doorUp: 29.5,
    boxesIn: [31.0, 31.5, 32.0, 32.5],
    ownerWave: 34.5,

    // Cena 6 — clientes
    zoomStart: 36.0,
    zoomEnd: 37.0,
    title6In: 36.5,
    clientsIn: 36.0,
    clientsStop: 38.0,
    lookUp: 38.0,
    bubble6In: 39.0,
    bubble6Out: 41.0,
    clientsEnter: 41.0,
    clientsInside: 42.0,
    title6Out: 42.5,

    // Cena 7 — assinatura
    worldFade: 42.5,
    key7In: 43.0,
    key7ToR: 44.5,
    wordmark: 45.5,
    phraseIn: 46.0,
    handleIn: 46.5,
    questionIn: 48.0,
  };
  TL.beat = 60 / TL.BPM;
  root.TL = TL;
})(typeof window !== 'undefined' ? window : globalThis);
