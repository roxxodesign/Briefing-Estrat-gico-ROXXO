# Reel ROXXO — "Você mora de aluguel na internet"

1080x1920 · 30 fps · 50 s (1500 quadros) · trilha original em código a 120 BPM, -14 LUFS.

Método: um HTML, um canvas, `window.seek(t)` puro (sem timers nem estado entre quadros),
molas em forma fechada, ruído com seed (mulberry32), 4 subquadros por quadro para desfoque de movimento,
render no Chromium headless e encode H.264 yuv420p CRF 16.

| Arquivo | Função |
|---|---|
| `timeline.js` | todos os tempos das 7 cenas (fonte única para imagem e som) |
| `scene.js` | desenho completo da cena contínua |
| `audio.mjs` | trilha + efeitos -> `resultados/trilha.wav`, `beats.json` |
| `render.mjs` | `frames <nome>=<seg> ...` para quadros de aprovação; `video` para o MP4 |

```bash
node audio.mjs
node render.mjs frames 01-gancho=2.4 02-despejo=6.7 03-fachada-pronta=35 04-encerramento=49.6
node render.mjs video
ffmpeg -i resultados/roxxo-aluguel-sem-audio.mp4 -i resultados/mix-narracao.wav -c:v copy -c:a aac -b:a 192k -t 50 resultados/roxxo-aluguel-reel-narracao.mp4
```

Narração: `public/narracao-roxxo-aluguel.mp3` (41,5 s), entra em 1,0 s sem cortes nem mudança de velocidade.
Os tempos das cenas em `timeline.js` foram medidos na fala; a música abaixa sob a voz (sidechain).

Fonte: Archivo (variável, eixo de largura), licença OFL em `assets/`.
Logo: sem arquivo fornecido, o "ROXXO" é composto em Archivo Black verde-lima #C6FF1A.
Troque pelo arquivo oficial quando houver.
