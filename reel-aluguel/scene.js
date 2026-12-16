// ROXXO — "Você mora de aluguel na internet"
// Um canvas, uma função pura de t: window.seek(t). Sem timers, sem estado entre quadros.
(function () {
  const TL = window.TL;
  const { W, H } = TL;
  const C = TL.colors;
  const G = TL.ground;
  const FONT = 'Archivo Variable';

  // ---------- utilidades ----------
  const PI = Math.PI;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const prog = (t, t0, d) => clamp((t - t0) / d);
  const eo = (x) => 1 - Math.pow(1 - x, 3);
  const eio = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const smooth = (x) => x * x * (3 - 2 * x);

  // Mola de forma fechada (subamortecida, rebote mínimo).
  function spring(t, t0, f = 1.6, z = 0.86) {
    const tau = t - t0;
    if (tau <= 0) return 0;
    const w = 2 * PI * f;
    const wd = w * Math.sqrt(1 - z * z);
    return 1 - Math.exp(-z * w * tau) * (Math.cos(wd * tau) + ((z * w) / wd) * Math.sin(wd * tau));
  }

  // Entrada: sobe `dist` px com fade. Saída: sobe 24 px com fade.
  function vis(t, tin, tout = Infinity, dist = 36) {
    const pi = eo(prog(t, tin, 0.55));
    const po = eio(prog(t, tout, 0.35));
    return { a: pi * (1 - po), dy: (1 - pi) * dist - po * 24 };
  }

  // Luz: degraus determinísticos (o único efeito dramático).
  function steps(t, list, before, after) {
    if (t < list[0][0]) return before;
    let v = before;
    for (const [t0, val] of list) if (t >= t0) v = val;
    if (t >= list[list.length - 1][0]) v = after;
    return v;
  }
  function flickerOff(t, t0) {
    return steps(t, [[t0, 1], [t0 + 0.06, 0], [t0 + 0.12, 1], [t0 + 0.2, 0.15], [t0 + 0.26, 0.8], [t0 + 0.33, 0], [t0 + 0.4, 0.35], [t0 + 0.45, 0]], 1, 0);
  }
  function flickerOn(t, t0) {
    return steps(t, [[t0, 0.6], [t0 + 0.06, 0], [t0 + 0.14, 1], [t0 + 0.2, 0], [t0 + 0.3, 0.8], [t0 + 0.36, 0.2], [t0 + 0.45, 1]], 0, 1);
  }

  // ---------- texto ----------
  function setFont(ctx, size, weight = 900, stretch = 'condensed') {
    ctx.font = `${weight} ${size}px "${FONT}"`;
    ctx.fontStretch = stretch;
  }
  function textW(ctx, s) {
    return ctx.measureText(s).width;
  }

  // Título: caixa alta, 96–128 px, até 2 linhas, alinhado à esquerda na área segura.
  // Cada linha é uma string (entra em tin + i*0,1 s) ou uma lista de [texto, tempo] sincronizada com a fala.
  function title(ctx, t, lines, tin, tout, opts = {}) {
    if (t < (Array.isArray(tin) ? tin[0] : tin) - 0.05 || t > tout + 0.5) return;
    const maxW = W - 2 * TL.safe.x;
    const segs = lines.map((l, i) => (typeof l === 'string' ? [[l, Array.isArray(tin) ? tin[i] : tin + i * 0.1]] : l));
    const lineText = (l) => l.map((x) => x[0]).join(' ');
    let size = opts.size || 120;
    let stretch = 'condensed';
    setFont(ctx, size, 900, stretch);
    const widest = () => Math.max(...segs.map((l) => textW(ctx, lineText(l))));
    while (widest() > maxW && size > 96) { size -= 2; setFont(ctx, size, 900, stretch); }
    if (widest() > maxW) { stretch = 'extra-condensed'; setFont(ctx, size, 900, stretch); }
    const lh = size * 0.98;
    const top = opts.top || TL.safe.top + 20;
    segs.forEach((l, i) => {
      let x = TL.safe.x;
      l.forEach(([word, t0]) => {
        setFont(ctx, size, 900, stretch);
        const w = textW(ctx, word + ' ');
        const v = vis(t, t0, tout, 40);
        if (v.a > 0) {
          ctx.save();
          ctx.globalAlpha *= v.a;
          ctx.fillStyle = opts.color || C.white;
          ctx.textBaseline = 'alphabetic';
          ctx.fillText(word, x, top + size * 0.86 + i * lh + v.dy);
          ctx.restore();
        }
        x += w;
      });
    });
  }

  // Balão de fala (sempre em coordenadas de tela para o texto ficar >= 44 px).
  function bubble(ctx, t, text, tipX, tipY, tin, tout, side = 'left') {
    const v = vis(t, tin, tout, 28);
    if (v.a <= 0) return;
    setFont(ctx, 54, 800, 'semi-condensed');
    const tw = textW(ctx, text);
    const pad = 36;
    const bw = tw + pad * 2;
    const bh = 54 + 46;
    let bx = side === 'left' ? tipX - bw + 90 : tipX - 90;
    bx = clamp(bx, TL.safe.x, W - TL.safe.x - bw);
    const by = tipY - 34 - bh + v.dy;
    ctx.save();
    ctx.globalAlpha *= v.a;
    ctx.fillStyle = C.white;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 28);
    ctx.fill();
    ctx.beginPath();
    const tx = clamp(tipX, bx + 40, bx + bw - 40);
    ctx.moveTo(tx - 24, by + bh - 2);
    ctx.lineTo(tx + (side === 'left' ? 6 : -6), tipY + v.dy);
    ctx.lineTo(tx + 22, by + bh - 2);
    ctx.fill();
    ctx.fillStyle = C.bg;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, bx + pad, by + bh / 2 + 3);
    ctx.restore();
  }

  // ---------- personagens ----------
  function limb(ctx, pts, w, mode) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    };
    if (mode === 'solid') {
      path(); ctx.strokeStyle = C.bg; ctx.lineWidth = w + 12; ctx.stroke();
      path(); ctx.strokeStyle = C.white; ctx.lineWidth = w; ctx.stroke();
    } else {
      path(); ctx.strokeStyle = C.white; ctx.lineWidth = w; ctx.stroke();
      path(); ctx.strokeStyle = C.bg; ctx.lineWidth = w - 14; ctx.stroke();
    }
  }
  const pt = (o, a, len) => [o[0] + Math.cos(a) * len, o[1] + Math.sin(a) * len];

  // Esqueleto comum. Origem = ponto no chão sob o quadril; desenhado olhando para a direita.
  function skeleton(p) {
    const sit = p.sit || 0;
    const walk = p.walk || 0;
    const ph = p.phase || 0;
    let hipY = lerp(-144, p.sitHip != null ? p.sitHip : -144, sit);
    hipY -= walk * 6 * Math.abs(Math.cos(ph));
    const legs = [ph + PI, ph].map((lp, k) => {
      const swing = walk * 0.42 * Math.sin(lp);
      const hip = [k ? 14 : -14, hipY];
      const ta = lerp(PI / 2 + swing, 0.1, sit);
      const knee = pt(hip, ta, 72);
      const sa = lerp(PI / 2 + swing * 0.25 + walk * 0.25 * Math.max(0, -Math.cos(lp)), PI / 2 + 0.06, sit);
      const foot = pt(knee, sa, 72);
      return [hip, knee, foot, [foot[0] + 26, foot[1]]];
    });
    return { hipY, legs };
  }

  function arms(p, hipY, side) {
    // side: -1 braço de trás, +1 braço da frente
    const sh = [side * 50, hipY - 150];
    const walkSw = (p.walk || 0) * 0.35 * Math.sin((p.phase || 0) + (side > 0 ? PI : 0));
    let a1 = PI / 2 + 0.16 * side + walkSw;
    let a2 = a1 + 0.08;
    const push = p.push || 0;
    a1 = lerp(a1, 0.12, push);
    a2 = lerp(a2, 0.02, push);
    if (side > 0 && p.wave) {
      const osc = Math.sin(p.wavePh || 0) * 0.45;
      a1 = lerp(a1, -PI / 2 + 0.55, p.wave);
      a2 = lerp(a2, -PI / 2 + osc, p.wave);
    }
    const el = pt(sh, a1, 68);
    const hand = pt(el, a2, 64);
    return [sh, el, hand];
  }

  // Dono da loja: branco sólido, boné, bigode, avental. Idêntico em todas as cenas.
  function drawOwner(ctx, p) {
    if ((p.alpha ?? 1) <= 0) return;
    ctx.save();
    ctx.globalAlpha *= p.alpha ?? 1;
    ctx.translate(p.x, p.y ?? G);
    const s = p.s ?? 1;
    ctx.scale(s * (p.f ?? 1), s);
    const sk = skeleton(p);
    const hipY = sk.hipY;
    const back = arms(p, hipY, -1);
    const front = arms(p, hipY, 1);
    const lean = p.lean || 0;

    sk.legs.forEach((L) => limb(ctx, L, 32, 'solid'));
    ctx.save();
    ctx.translate(0, hipY);
    ctx.rotate(lean);
    ctx.translate(0, -hipY);
    limb(ctx, back, 30, 'solid');
    // tronco
    ctx.beginPath();
    ctx.roundRect(-68, hipY - 172, 136, 182, 46);
    ctx.lineWidth = 12; ctx.strokeStyle = C.bg; ctx.stroke();
    ctx.fillStyle = C.white; ctx.fill();
    // avental
    ctx.strokeStyle = C.bg; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.roundRect(-46, hipY - 112, 92, 112, 18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-36, hipY - 112); ctx.lineTo(-26, hipY - 164);
    ctx.moveTo(36, hipY - 112); ctx.lineTo(26, hipY - 164);
    ctx.moveTo(-22, hipY - 62); ctx.lineTo(22, hipY - 62); ctx.stroke();
    limb(ctx, front, 30, 'solid');
    [back[2], front[2]].forEach((h) => {
      ctx.beginPath(); ctx.arc(h[0], h[1], 15, 0, 2 * PI);
      ctx.lineWidth = 8; ctx.strokeStyle = C.bg; ctx.stroke(); ctx.fillStyle = C.white; ctx.fill();
    });
    // cabeça
    ctx.translate(8, hipY - 172 - 60);
    ctx.rotate(-(p.head || 0));
    ctx.beginPath(); ctx.arc(0, 0, 56, 0, 2 * PI);
    ctx.lineWidth = 12; ctx.strokeStyle = C.bg; ctx.stroke(); ctx.fillStyle = C.white; ctx.fill();
    // orelha
    ctx.beginPath(); ctx.arc(-14, 10, 11, 0, 2 * PI); ctx.lineWidth = 5; ctx.stroke();
    // boné
    ctx.beginPath();
    ctx.moveTo(-58, -10);
    ctx.quadraticCurveTo(-62, -78, 4, -74);
    ctx.quadraticCurveTo(62, -70, 58, -10);
    ctx.closePath();
    ctx.fillStyle = C.white; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = C.bg; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(38, -16); ctx.lineTo(92, -10); ctx.lineTo(90, 0); ctx.lineTo(38, -2); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(2, -74, 6, 0, 2 * PI); ctx.fillStyle = C.bg; ctx.fill();
    // rosto
    ctx.fillStyle = C.bg;
    ctx.beginPath(); ctx.arc(18, 10, 7, 0, 2 * PI); ctx.arc(40, 10, 7, 0, 2 * PI); ctx.fill();
    ctx.beginPath(); ctx.ellipse(32, 30, 20, 8, 0, 0, 2 * PI); ctx.fill();
    const m = p.mood || 0;
    ctx.beginPath(); ctx.moveTo(22, 44); ctx.quadraticCurveTo(32, 44 + m * 14, 42, 44);
    ctx.lineWidth = 5; ctx.strokeStyle = C.bg; ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  // Clientes: só contorno branco (para nunca confundir com o dono).
  function drawCustomer(ctx, p) {
    if ((p.alpha ?? 1) <= 0) return;
    ctx.save();
    ctx.globalAlpha *= p.alpha ?? 1;
    ctx.translate(p.x, p.y ?? G);
    const s = p.s ?? 1;
    ctx.scale(s * (p.f ?? 1), s);
    const sk = skeleton(p);
    const hipY = sk.hipY;
    const back = arms(p, hipY, -1);
    const front = arms(p, hipY, 1);
    sk.legs.forEach((L) => limb(ctx, L.slice(0, 3), 30, 'outline'));
    limb(ctx, back, 28, 'outline');
    ctx.beginPath();
    if (p.variant === 1) ctx.roundRect(-62, hipY - 168, 124, 176, 30);
    else { ctx.moveTo(-50, hipY - 168); ctx.lineTo(50, hipY - 168); ctx.lineTo(74, hipY + 8); ctx.lineTo(-74, hipY + 8); ctx.closePath(); }
    ctx.fillStyle = C.bg; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = C.white; ctx.lineJoin = 'round'; ctx.stroke();
    limb(ctx, front, 28, 'outline');
    ctx.translate(6, hipY - 168 - 58);
    ctx.rotate(-(p.head || 0));
    ctx.lineWidth = 7; ctx.strokeStyle = C.white; ctx.fillStyle = C.bg;
    if (p.variant !== 1) {
      ctx.beginPath(); ctx.arc(-58, -18, 26, 0, 2 * PI); ctx.fill(); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(0, 0, 52, 0, 2 * PI); ctx.fill(); ctx.stroke();
    if (p.variant === 1) {
      ctx.beginPath(); ctx.moveTo(-54, -14); ctx.quadraticCurveTo(-50, -74, 2, -72); ctx.quadraticCurveTo(54, -70, 54, -14); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(2, -84, 14, 0, 2 * PI); ctx.fill(); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(-50, -18); ctx.quadraticCurveTo(-10, -40, 50, -12); ctx.stroke();
    }
    ctx.fillStyle = C.white;
    ctx.beginPath(); ctx.arc(16, 8, 6, 0, 2 * PI); ctx.arc(36, 8, 6, 0, 2 * PI); ctx.fill();
    ctx.beginPath(); ctx.moveTo(22, 30); ctx.lineTo(38, 30); ctx.lineWidth = 5; ctx.stroke();
    ctx.restore();
  }

  // ---------- objetos ----------
  const BOX_W = 360, BOX_H = 104;
  const LABELS = ['seguidores', 'fotos', 'depoimentos', 'catálogo'];

  function drawBox(ctx, cx, top, label, a = 1, labelA = 1) {
    if (a <= 0) return;
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.fillStyle = C.gray;
    ctx.beginPath(); ctx.roundRect(cx - BOX_W / 2, top, BOX_W, BOX_H, 6); ctx.fill();
    ctx.strokeStyle = C.bg; ctx.lineWidth = 6; ctx.stroke();
    ctx.globalAlpha *= labelA;
    ctx.fillStyle = C.bg;
    setFont(ctx, 56, 800, 'condensed');
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, cx, top + BOX_H / 2 + 2);
    ctx.textAlign = 'left';
    ctx.restore();
  }

  function key(ctx, x, y, ang, sc, a) {
    if (a <= 0 || sc <= 0) return;
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.translate(x, y); ctx.rotate(ang); ctx.scale(sc, sc);
    ctx.strokeStyle = C.lime; ctx.fillStyle = C.lime; ctx.lineCap = 'round';
    ctx.lineWidth = 30;
    ctx.beginPath(); ctx.arc(-110, 0, 58, 0, 2 * PI); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-52, 0); ctx.lineTo(160, 0); ctx.stroke();
    ctx.lineWidth = 26;
    ctx.beginPath(); ctx.moveTo(110, 0); ctx.lineTo(110, 52); ctx.moveTo(152, 0); ctx.lineTo(152, 40); ctx.stroke();
    ctx.restore();
  }

  // ---------- cena ----------
  const owner = (t) => {
    const p = { x: 0, s: 1, f: -1, alpha: 0, mood: -0.4, head: 0 };
    if (t < TL.walkOutStart) return p;
    p.alpha = prog(t, TL.walkOutStart, 0.3);
    // 3–6 s: empurra o carrinho saindo pela porta
    const k = prog(t, TL.walkOutStart, TL.walkOutEnd - TL.walkOutStart);
    const xd = lerp(900, 300, smooth(k));
    p.x = xd + 380; p.push = 1;
    p.phase = (900 - xd) / 46;
    p.walk = Math.min(1, k * 8, (1 - k) * 8);
    p.head = -0.1; p.mood = -0.5;
    if (t >= TL.walkOutEnd) { p.mood = -0.8; p.head = -0.22; }
    // 10–11 s: solta o carrinho, vira e senta nas caixas
    if (t >= TL.rearrangeStart) {
      p.push = 1 - eio(prog(t, TL.rearrangeStart, 0.4));
      const turn = eio(prog(t, TL.rearrangeStart + 0.2, 0.35));
      p.f = lerp(-1, 1, turn);
      const ks = eio(prog(t, TL.sitStart, 0.8));
      p.x = lerp(680, 455, ks);
      p.sit = ks; p.sitHip = -(208 + 14);
      p.lean = 0.12 * ks; p.head = lerp(-0.22, -0.32, ks);
    }
    // 12 s: levanta o olhar para o cliente
    if (t >= TL.bubble3In) {
      p.head = lerp(-0.32, 0.08, eio(prog(t, TL.bubble3In - 0.2, 0.5)));
      p.lean = lerp(0.12, 0.04, eio(prog(t, TL.bubble3In - 0.2, 0.5)));
    }
    // 16–18 s: levanta e caminha com a câmera até o terreno
    if (t >= TL.standUp) {
      const up = eio(prog(t, TL.standUp, 0.5));
      p.sit = 1 - up; p.lean = 0.04 * (1 - up);
      const kw = prog(t, TL.standUp + 0.4, 1.6);
      p.x = lerp(455, 1250, smooth(kw));
      p.phase = (p.x - 455) / 40;
      p.walk = Math.min(1, kw * 6, (1 - kw) * 6);
      p.s = lerp(1, 0.8, eio(prog(t, TL.panStart, 1.5)));
      p.head = lerp(0.08, 0, up);
      p.mood = -0.5;
    }
    // 18–21 s: olha a chave, sorri quando o R acende
    if (t >= TL.keyIn) {
      p.head = 0.32 * eio(prog(t, TL.keyIn, 0.5)) - 0.12 * eio(prog(t, TL.keyToSign + 0.8, 0.6));
      p.mood = lerp(-0.5, 0.9, eio(prog(t, TL.signOn, 0.5)));
    }
    // 24,5–26 s: vai para o lado da porta
    if (t >= TL.ownerToSide) {
      const kw = prog(t, TL.ownerToSide, 1.5);
      p.x = lerp(1250, 1965, smooth(kw));
      p.phase = (p.x - 1250) / 40;
      p.walk = Math.min(1, kw * 6, (1 - kw) * 6);
      p.f = lerp(1, -1, eio(prog(t, TL.ownerToSide + 1.5, 0.35)));
      p.head = 0.18 * (1 - eio(prog(t, TL.ownerToSide + 1.5, 0.5)));
    }
    // aceno
    const waveA = Math.max(
      prog(t, TL.ownerWave, 0.3) * (1 - prog(t, TL.ownerWave + 1.3, 0.3)),
      prog(t, TL.clientsEnter - 0.2, 0.3) * (1 - prog(t, TL.clientsInside + 0.2, 0.3))
    );
    p.wave = eio(waveA);
    p.wavePh = t * 2 * PI * 2;
    return p;
  };

  function boxPos(t, i) {
    // pilha no carrinho -> bloco 2x2 -> prateleiras da vitrine nova
    const k = prog(t, TL.walkOutStart, TL.walkOutEnd - TL.walkOutStart);
    const xd = lerp(900, 300, smooth(k));
    let x = xd, y = G - 24 - BOX_H * (4 - i);
    const block = [[280, G - 208], [690, G - 208], [280, G - 104], [690, G - 104]][i];
    const kb = eio(prog(t, TL.rearrangeStart + (3 - i) * 0.1, 0.55));
    x = lerp(x, block[0], kb); y = lerp(y, block[1], kb);
    const slot = [[1430, 680], [1810, 680], [1430, 800], [1810, 800]][i];
    const t0 = TL.boxesIn[i];
    const ks = prog(t, t0, 0.9);
    const e = eio(ks);
    x = lerp(x, slot[0], e);
    y = lerp(y, slot[1], e) - Math.sin(PI * ks) * 140;
    return { x, y };
  }

  function drawStoreA(ctx, t) {
    const light = flickerOff(t, TL.lightFlickerStart);
    ctx.strokeStyle = C.white; ctx.lineWidth = 8; ctx.lineJoin = 'round';
    // toldo listrado
    for (let i = 0; i < 8; i++) {
      const x0 = 96 + i * 111;
      if (i % 2 === 0) { ctx.fillStyle = C.white; ctx.fillRect(x0, 600, 111, 90); }
      ctx.beginPath(); ctx.arc(x0 + 55.5, 690, 55.5, 0, PI); ctx.fillStyle = i % 2 === 0 ? C.white : C.bg; ctx.fill(); ctx.stroke();
    }
    ctx.strokeRect(96, 600, 888, 90);
    // paredes
    ctx.beginPath(); ctx.moveTo(96, 690); ctx.lineTo(96, G); ctx.moveTo(984, 690); ctx.lineTo(984, G); ctx.stroke();
    // vitrine
    if (light > 0) {
      ctx.save(); ctx.globalAlpha = light; ctx.fillStyle = C.white; ctx.fillRect(140, 790, 480, 540);
      const gone = 1 - prog(t, TL.walkOutStart - 0.4, 0.3);
      ctx.fillStyle = C.gray;
      [[170, 1110, 150], [340, 1110, 120], [190, 1250, 130], [360, 1250, 160]].forEach(([x, y, w], i) => {
        const bv = vis(t, TL.windowBoxes[i], Infinity, 30);
        ctx.globalAlpha = light * bv.a * gone;
        if (ctx.globalAlpha > 0) ctx.fillRect(x, y - 70 + bv.dy, w, 70);
      });
      ctx.globalAlpha = light; ctx.fillStyle = C.bg; ctx.fillRect(140, 1110, 480, 8); ctx.fillRect(140, 1250, 480, 8);
      ctx.restore();
    }
    ctx.strokeRect(140, 790, 480, 540);
    // aviso no vidro
    const v = vis(t, TL.noticeIn, Infinity, 40);
    if (v.a > 0) {
      ctx.save(); ctx.globalAlpha *= v.a;
      ctx.translate(300, 905 + v.dy); ctx.rotate(-0.05);
      ctx.fillStyle = C.bg; ctx.fillRect(-160, -92, 320, 184);
      ctx.strokeStyle = C.white; ctx.lineWidth = 6; ctx.strokeRect(-160, -92, 320, 184);
      ctx.fillStyle = C.gray; ctx.fillRect(-150, -106, 60, 26); ctx.fillRect(90, -106, 60, 26);
      ctx.fillStyle = C.white; setFont(ctx, 70, 900, 'condensed'); ctx.textAlign = 'center';
      ctx.fillText('A REGRA', 0, -8); ctx.fillText('MUDOU', 0, 66); ctx.textAlign = 'left';
      ctx.restore();
    }
    // porta
    ctx.strokeStyle = C.white; ctx.lineWidth = 8;
    ctx.strokeRect(680, 850, 260, G - 850);
    const open = prog(t, TL.doorOpen - 0.3, 0.3);
    if (open < 1) {
      ctx.save(); ctx.globalAlpha = 1 - open;
      if (light > 0) { ctx.globalAlpha *= light; ctx.fillStyle = C.white; ctx.fillRect(712, 884, 196, 300); }
      ctx.globalAlpha = 1 - open; ctx.strokeRect(712, 884, 196, 300);
      ctx.beginPath(); ctx.arc(906, 1260, 10, 0, 2 * PI); ctx.fillStyle = C.white; ctx.fill();
      ctx.restore();
    }
  }

  function drawDolly(ctx, t) {
    const k = prog(t, TL.walkOutStart, TL.walkOutEnd - TL.walkOutStart);
    const xd = lerp(900, 300, smooth(k));
    const a = prog(t, TL.walkOutStart, 0.3) * (1 - prog(t, TL.rearrangeStart, 0.35));
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha *= a;
    ctx.fillStyle = C.white;
    ctx.fillRect(xd - 196, G - 26, 408, 14);
    ctx.fillRect(xd + 196, G - 470, 14, 458);
    ctx.beginPath(); ctx.arc(xd + 178, G - 12, 20, 0, 2 * PI); ctx.fill();
    ctx.fillStyle = C.bg; ctx.beginPath(); ctx.arc(xd + 178, G - 12, 6, 0, 2 * PI); ctx.fill();
    ctx.restore();
  }

  // Terreno, placa R e a fachada nova (mundo x 1176–2064).
  const F = { l: 1176, r: 2064, signT: 310, signB: 490, vT: 520, vB: 960, cT: 985, dL: 1236, dR: 1576, dT: 1135 };

  function drawLot(ctx, t) {
    const a = prog(t, TL.panStart, 0.8) * (1 - prog(t, TL.wallsUp, 0.8));
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha *= a * 0.45;
    ctx.setLineDash([26, 22]); ctx.strokeStyle = C.white; ctx.lineWidth = 6;
    ctx.strokeRect(F.l, 560, F.r - F.l, G - 560);
    ctx.setLineDash([]);
    ctx.restore();
    ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = C.white;
    [F.l, F.r].forEach((x) => { ctx.beginPath(); ctx.moveTo(x - 14, G - 2); ctx.lineTo(x + 14, G - 2); ctx.lineTo(x, G - 60); ctx.fill(); });
    ctx.restore();
  }

  function signRect(t) {
    const k = spring(t, TL.signMorph, 1.3, 0.9);
    const from = [1470, 570, 1770, 870];
    const to = [F.l, F.signT, F.r, F.signB];
    return from.map((v, i) => lerp(v, to[i], k));
  }

  function drawSign(ctx, t) {
    const panelV = vis(t, TL.keyToSign, Infinity, 40);
    if (panelV.a <= 0) return;
    const [l, tp, r, b] = signRect(t);
    const dy = panelV.dy;
    ctx.save(); ctx.globalAlpha *= panelV.a;
    // poste
    const postA = 1 - prog(t, TL.signMorph, 0.3);
    if (postA > 0) { ctx.globalAlpha = panelV.a * postA; ctx.fillStyle = C.white; ctx.fillRect(1612, 870 + dy, 16, G - 870); }
    ctx.globalAlpha = panelV.a;
    const fillA = prog(t, TL.signMorph + 0.1, 0.35);
    ctx.fillStyle = C.bg; ctx.fillRect(l, tp + dy, r - l, b - tp);
    if (fillA > 0) { ctx.globalAlpha = panelV.a * fillA; ctx.fillStyle = C.lime; ctx.fillRect(l, tp + dy, r - l, b - tp); ctx.globalAlpha = panelV.a; }
    ctx.strokeStyle = fillA > 0.5 ? C.lime : C.white; ctx.lineWidth = 8; ctx.strokeRect(l, tp + dy, r - l, b - tp);
    // R acende como placa
    const rOn = flickerOn(t, TL.signFlicker) * (1 - prog(t, TL.signMorph, 0.25));
    if (rOn > 0) {
      ctx.globalAlpha = panelV.a * rOn; ctx.fillStyle = C.lime;
      setFont(ctx, 250, 900, 'normal'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('R', (l + r) / 2, (tp + b) / 2 + 12 + dy);
      ctx.textAlign = 'left';
    }
    // nome e promessa (entram depois que a transformação começa)
    ctx.globalAlpha = 1; ctx.fillStyle = C.bg; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    const n = vis(t, TL.signTextIn, Infinity, 30);
    if (n.a > 0) { ctx.globalAlpha = n.a; setFont(ctx, 104, 900, 'condensed'); ctx.fillText('CASA BRITO', 1620, 408 + n.dy); }
    const pr = vis(t, TL.signTextIn + 0.1, Infinity, 30);
    if (pr.a > 0) { ctx.globalAlpha = pr.a; setFont(ctx, 56, 800, 'condensed'); ctx.fillText('Móveis sob medida em 15 dias', 1620, 470 + pr.dy); }
    ctx.textAlign = 'left';
    ctx.restore();
  }

  function star(ctx, x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -PI / 2 + (i * PI) / 5;
      const rr = i % 2 ? r * 0.45 : r;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill();
  }

  function drawFacade(ctx, t) {
    ctx.strokeStyle = C.white; ctx.lineWidth = 8; ctx.lineCap = 'butt';
    // paredes se levantam do chão
    [F.l, F.r].forEach((x, i) => {
      const k = eio(prog(t, TL.wallsUp + i * 0.1, 0.8));
      if (k <= 0) return;
      ctx.beginPath(); ctx.moveTo(x, G); ctx.lineTo(x, lerp(G, F.signB, k)); ctx.stroke();
    });
    // vitrine (hero) com prova de confiança
    const vv = vis(t, TL.vitrineUp, Infinity, 48);
    if (vv.a > 0) {
      ctx.save(); ctx.globalAlpha *= vv.a; ctx.translate(0, vv.dy);
      const light = flickerOn(t, TL.vitrineLight);
      if (light > 0) { ctx.save(); ctx.globalAlpha *= light; ctx.fillStyle = C.white; ctx.fillRect(1216, F.vT, 808, F.vB - F.vT); ctx.restore(); }
      ctx.strokeStyle = C.white; ctx.strokeRect(1216, F.vT, 808, F.vB - F.vT);
      ctx.fillStyle = C.bg;
      const p1 = vis(t, TL.proofIn, Infinity, 30);
      if (p1.a > 0) {
        ctx.save(); ctx.globalAlpha *= p1.a * light;
        for (let i = 0; i < 5; i++) star(ctx, 1408 + i * 62, 584 + p1.dy, 28);
        setFont(ctx, 72, 900, 'condensed'); ctx.fillText('4,9', 1730, 610 + p1.dy);
        ctx.restore();
      }
      const p2 = vis(t, TL.proofIn + 0.1, Infinity, 30);
      if (p2.a > 0) {
        ctx.save(); ctx.globalAlpha *= p2.a * light; setFont(ctx, 56, 800, 'condensed'); ctx.textAlign = 'center';
        ctx.fillText('312 avaliações de clientes', 1620, 668 + p2.dy); ctx.restore();
      }
      // prateleiras
      ctx.save(); ctx.globalAlpha *= light; ctx.fillStyle = C.bg;
      ctx.fillRect(1236, 786, 768, 8); ctx.fillRect(1236, 906, 768, 8); ctx.restore();
      ctx.restore();
    }
    // balcão com três serviços
    const cv = vis(t, TL.counterUp, Infinity, 48);
    if (cv.a > 0) {
      ctx.save(); ctx.globalAlpha *= cv.a; ctx.fillStyle = C.white; ctx.fillRect(1216, F.cT + cv.dy, 808, 16); ctx.restore();
    }
    ['Projeto', 'Entrega', 'Montagem'].forEach((s, i) => {
      const tv = vis(t, TL.counterUp + 0.1 + i * 0.1, Infinity, 40);
      if (tv.a <= 0) return;
      const x = 1216 + i * 276;
      ctx.save(); ctx.globalAlpha *= tv.a;
      ctx.strokeStyle = C.white; ctx.lineWidth = 6; ctx.strokeRect(x, 1013 + tv.dy, 256, 100);
      const txv = vis(t, TL.counterUp + 0.2 + i * 0.1, Infinity, 20);
      ctx.globalAlpha = txv.a; ctx.fillStyle = C.white; setFont(ctx, 56, 800, 'condensed');
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x + 128, 1065 + tv.dy + txv.dy);
      ctx.restore();
    });
    // porta-botão
    const dv = vis(t, TL.doorUp, Infinity, 48);
    if (dv.a > 0) {
      ctx.save(); ctx.globalAlpha *= dv.a; ctx.translate(0, dv.dy);
      ctx.fillStyle = C.lime; ctx.beginPath(); ctx.roundRect(F.dL, F.dT, F.dR - F.dL, G - F.dT, [56, 56, 0, 0]); ctx.fill();
      const tx = vis(t, TL.doorTextIn, Infinity, 24);
      ctx.globalAlpha = dv.a * tx.a; ctx.fillStyle = C.bg; setFont(ctx, 64, 900, 'condensed'); ctx.textAlign = 'center';
      ctx.fillText('Chamar no', (F.dL + F.dR) / 2, 1262 + tx.dy); ctx.fillText('WhatsApp', (F.dL + F.dR) / 2, 1334 + tx.dy);
      ctx.beginPath(); ctx.arc(F.dR - 40, 1410, 13, 0, 2 * PI); ctx.fill();
      ctx.restore();
    }
  }

  function customers(t) {
    const list = [];
    // cena 1: clientes entram na loja acesa ("postou, respondeu, vendeu")
    TL.custEnter.forEach((t0, v) => {
      const k = prog(t, t0, 1.3);
      if (t < t0 || k >= 1) return;
      const x = lerp(1220, 810, smooth(k));
      const a = 1 - prog(k, 0.75, 0.25);
      list.push({ x, s: lerp(0.92, 0.84, prog(k, 0.7, 0.3)), f: -1, variant: v, walk: Math.min(1, (1 - k) * 4), phase: (1220 - x) / 44, alpha: a });
    });
    // cena 1: "o alcance cai" — alguém passa direto
    {
      const k = prog(t, TL.passerIgnore, 3.2);
      if (k > 0 && k < 1) { const x = lerp(1220, -180, k); list.push({ x, s: 0.92, f: -1, variant: 0, walk: 1, phase: (1220 - x) / 44, alpha: 1 }); }
    }
    // cena 2: passam sem ver a loja apagada
    if (t >= TL.passersStart && t < TL.passersStart + TL.passersDur + 0.6) {
      [0, 1].forEach((v) => {
        const k = prog(t, TL.passersStart + v * 0.5, TL.passersDur);
        if (k <= 0 || k >= 1) return;
        const x = lerp(1220, -180, k);
        list.push({ x, s: 0.92, f: -1, variant: v, walk: 1, phase: (1220 - x) / 44 + v, alpha: 1 });
      });
    }
    // cena 3: alguém pergunta "Você tem site?"
    if (t >= TL.askerIn && t < TL.askerLeave + 1.2) {
      const kin = prog(t, TL.askerIn, TL.askerStop - TL.askerIn);
      let x = lerp(1200, 945, smooth(kin));
      let walk = Math.min(1, kin * 6, (1 - kin) * 6);
      let f = -1;
      const kout = prog(t, TL.askerLeave, 1.0);
      if (kout > 0) { x = lerp(945, 1350, kout); walk = 1; f = lerp(-1, 1, eio(prog(t, TL.askerLeave, 0.25))); }
      list.push({ x, s: 0.95, f, variant: 1, walk, phase: Math.abs(x - 1200) / 44, alpha: 1 - prog(t, TL.askerLeave + 0.7, 0.4), head: 0.04 });
    }
    // cena 6: passam pela porta, param ao lado, leem a placa e entram pela porta-botão
    if (t >= TL.clientsIn) {
      [[1000, 1660, 0], [860, 1800, 1]].forEach(([x0, x1, v], j) => {
        const kin = prog(t, TL.clientsIn + j * 0.3, TL.clientsStop - TL.clientsIn - 0.1);
        let x = lerp(x0, x1, smooth(kin));
        let walk = Math.min(1, kin * 6, (1 - kin) * 6);
        let s = 0.8, a = prog(t, TL.clientsIn, 0.3), f = 1;
        const head = 0.38 * eio(prog(t, TL.lookUp + j * 0.15, 0.5)) * (1 - eio(prog(t, TL.clientsEnter - 0.3, 0.3)));
        const ke = prog(t, TL.clientsEnter + j * 0.2, 1.0);
        let y = G;
        if (ke > 0) {
          f = lerp(1, -1, eio(prog(ke, 0, 0.25)));
          x = lerp(x1, 1406, eio(ke)); s = lerp(0.8, 0.64, eio(ke));
          a *= 1 - prog(ke, 0.6, 0.4); walk = Math.sin(PI * ke); y = G - 8 * eio(ke);
        }
        list.push({ x, s, f, variant: v, walk, phase: Math.abs(x - x0) / 40, alpha: a, head, y });
      });
    }
    return list;
  }

  // ---------- quadro ----------
  function camera(t) {
    const cx = 540 + 1080 * eio(prog(t, TL.panStart, TL.panEnd - TL.panStart));
    const s = 1 - 0.15 * eio(prog(t, TL.zoomStart, TL.zoomEnd - TL.zoomStart)) + 0.06 * eio(prog(t, TL.worldFade, 1.2));
    return { cx, s };
  }
  const toScreen = (cam, x, y) => [(x - cam.cx) * cam.s + 540, (y - G) * cam.s + G];

  function draw(ctx, t) {
    ctx.save();
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.setLineDash([]);
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
    const cam = camera(t);
    const worldA = 1 - eio(prog(t, TL.worldFade, 0.8));

    if (worldA > 0) {
      ctx.save();
      ctx.globalAlpha = worldA;
      ctx.translate(540, G); ctx.scale(cam.s, cam.s); ctx.translate(-cam.cx, -G);
      // chão
      ctx.fillStyle = C.white; ctx.globalAlpha = worldA * 0.5; ctx.fillRect(-1200, G, 4800, 6); ctx.globalAlpha = worldA;

      if (cam.cx < 1700) drawStoreA(ctx, t);
      drawLot(ctx, t);
      drawFacade(ctx, t);
      drawSign(ctx, t);

      // chave da cena 4
      if (t >= TL.keyIn && t < TL.signFlicker + 0.6) {
        const sIn = spring(t, TL.keyIn, 1.4, 0.8);
        const ang = 2 * PI * 2.25 * eio(prog(t, TL.keyIn, TL.keySpinEnd - TL.keyIn + 0.3));
        const kk = eio(prog(t, TL.keyToSign, 0.5));
        const x = lerp(1620, 1620, kk), y = lerp(1060, 720, kk) + Math.sin((t - TL.keyIn) * 3) * 10 * (1 - kk);
        key(ctx, x, y, ang, sIn * lerp(1, 0.5, kk), 1 - prog(t, TL.keyToSign + 0.4, 0.25));
      }

      const cs = customers(t);
      cs.filter((c) => t < TL.rearrangeStart).forEach((c) => drawCustomer(ctx, c));
      drawDolly(ctx, t);
      if (t >= TL.walkOutStart) {
        const order = [3, 2, 1, 0];
        order.forEach((i) => {
          const b = boxPos(t, i);
          drawBox(ctx, b.x, b.y, LABELS[i], prog(t, TL.walkOutStart, 0.3));
        });
      }
      drawOwner(ctx, owner(t));
      cs.filter((c) => t >= TL.rearrangeStart).forEach((c) => drawCustomer(ctx, c));
      ctx.restore();
    }

    // ---------- camada de texto (tela) ----------
    title(ctx, t, ['E AGORA?'], TL.title1In, TL.title1Out, { size: 128 });
    title(ctx, t, ['OITO ANOS DE PERFIL.', 'NENHUMA CHAVE.'], [TL.title2In, TL.title2Line2], TL.title2Out);
    title(ctx, t, ['VOCÊ MORA DE', 'ALUGUEL NA INTERNET.'], TL.title3In, TL.title3Out);
    title(ctx, t, ['A ROXXO CONSTRÓI', 'SEU ENDEREÇO.'], [TL.title4In, TL.title4Line2], TL.title4Out);
    const w6 = TL.title6Words;
    title(ctx, t, [[['ENCONTRADO.', w6[0]]], [['ENTENDIDO.', w6[1]], ['CHAMADO.', w6[2]]]], w6[0], TL.title6Out, { size: 104, top: 262 });

    if (t >= TL.bubble3In && t < TL.bubble3Out + 0.4) {
      bubble(ctx, t, 'Você tem site?', 880, 1010, TL.bubble3In, TL.bubble3Out, 'left');
    }
    if (t >= TL.bubble6In && t < TL.bubble6Out + 0.4) {
      const c = customers(t)[0];
      const [sx, sy] = toScreen(cam, c.x, G - 0.8 * 440);
      bubble(ctx, t, 'Achei vocês no Google.', sx + 20, sy - 6, TL.bubble6In, TL.bubble6Out, 'right');
    }

    drawEnding(ctx, t);
    ctx.restore();
  }

  function drawEnding(ctx, t) {
    if (t < TL.key7In) return;
    const cxw = 540;
    setFont(ctx, 230, 900, 'normal');
    const full = textW(ctx, 'ROXXO');
    const rW = textW(ctx, 'R');
    const yW = 640;
    // chave gira e vira o R
    const kIn = spring(t, TL.key7In, 1.3, 0.8);
    const kAng = 2 * PI * 1.75 * eio(prog(t, TL.key7In, TL.key7ToR - TL.key7In + 0.2));
    const toR = eio(prog(t, TL.key7ToR, 0.45));
    key(ctx, 540, 820 - 120 * toR, kAng, kIn * lerp(1.2, 0.6, toR), 1 - toR);
    if (toR > 0) {
      const sl = spring(t, TL.wordmark, 1.4, 0.9);
      const rx = lerp(cxw - rW / 2, cxw - full / 2, sl);
      ctx.save();
      ctx.globalAlpha = toR; ctx.fillStyle = C.lime;
      const sc = lerp(1.4, 1, toR);
      ctx.translate(rx + rW / 2, yW); ctx.scale(sc, sc); ctx.translate(-(rx + rW / 2), -yW);
      setFont(ctx, 230, 900, 'normal'); ctx.textBaseline = 'middle';
      ctx.fillText('R', rx, yW);
      ctx.restore();
      // OXXO revela por máscara depois que o R começa a andar
      const rev = eio(prog(t, TL.wordmark + 0.15, 0.6));
      if (rev > 0) {
        ctx.save();
        ctx.beginPath(); ctx.rect(rx + rW, yW - 200, (full - rW) * rev + 4, 400); ctx.clip();
        ctx.fillStyle = C.lime; setFont(ctx, 230, 900, 'normal'); ctx.textBaseline = 'middle';
        ctx.fillText('OXXO', rx + rW - 24 * (1 - rev), yW);
        ctx.restore();
      }
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    const h = vis(t, TL.handleIn, Infinity, 40);
    if (h.a > 0) {
      ctx.save(); ctx.globalAlpha = h.a; ctx.fillStyle = C.white; setFont(ctx, 120, 900, 'condensed');
      ctx.fillText('@agenciaroxxo', 540, 900 + h.dy); ctx.restore();
    }
    const slot = (txts, times, out, colors) => txts.forEach((s, i) => {
      const v = vis(t, times[i], out, 32);
      if (v.a <= 0) return;
      ctx.save(); ctx.globalAlpha = v.a; ctx.fillStyle = colors[i]; setFont(ctx, 56, 800, 'condensed');
      ctx.fillText(s, 540, 1090 + i * 70 + v.dy); ctx.restore();
    });
    slot(['Rede social é vitrine alugada.', 'Site é endereço seu.'], TL.phraseIn, TL.phraseOut, [C.white, C.white]);
    slot(['Se o alcance cair amanhã,', 'seu cliente te acha onde?'], TL.questionIn, Infinity, [C.white, C.lime]);
    ctx.textAlign = 'left';
  }

  // ---------- API ----------
  const canvas = document.getElementById('c');
  const out = canvas.getContext('2d');
  const work = document.createElement('canvas');
  work.width = W; work.height = H;
  const wctx = work.getContext('2d');

  // Desfoque de movimento: 4 subquadros misturados (obturador de 180°).
  window.seek = (t, sub = 4) => {
    if (sub <= 1) { draw(out, t); return; }
    for (let k = 0; k < sub; k++) {
      draw(wctx, t + (k / sub) * (0.5 / TL.FPS));
      out.globalAlpha = 1 / (k + 1);
      out.drawImage(work, 0, 0);
    }
    out.globalAlpha = 1;
  };
  window.ready = document.fonts.load(`900 100px "${FONT}"`).then(() => document.fonts.ready).then(() => { window.seek(0, 1); return true; });
})();
