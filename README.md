# LIFE.EXE v0.4

**Play it in your browser: https://life-exe-mindware.pages.dev**

Made by MINDWARE. TikTok: https://www.tiktok.com/@mindwarelab0

A MINDWARE Project. An evolution game: glowing creatures modelled on 49 real microbes and micro-animals carry tiny neural-network brains, eat, have babies and evolve in an infinite black world. Nothing intelligent is programmed; behaviour has to evolve.

## Files

| Path | What it is |
|---|---|
| `src/engine.cjs` | The simulation. One file, no dependencies; runs in Node and in the browser. |
| `test/engine.test.cjs` | 22 automated tests. Run: `node --test test/engine.test.cjs` |
| `web/art.js` | Creature drawing: 47 body families built from glowing beads, after the reference photo. Sprite cache per species and animation frame. |
| `web/render.js` | The world renderer: infinite (torus) camera, parallax dust, sunbeams, food, auras, birth and death particles, bloom, radar. |
| `web/app.js` | The game: title, worlds, create, loading, ribbon, card, log, picker, pause, options, saving, the Guide. |
| `web/guide.js` | The Guide: Play, How life works, Study (the digital creature), Study (real biology), Creature Book, experiments, limits. |
| `web/labs.js` | Live labs inside the Guide: brain lab, the maths of one decision, energy calculator, mutation lab, evolution results chart. |
| `web/bio.js` | The real organism behind every species: scientific name, group, a fact, and why its game body is built that way. |
| `web/sfx.js` | Synthesised 8-bit sounds. |
| `web/demo-genome.js` | A real evolved brain used by the labs (Paramecium Slipper #5798, seed 404, Day 30, generation 18). |
| `web/ui.css`, `web/ui.html`, `web/game.template.html` | Styles, markup and the page template. |
| `tools/build-web.cjs` | Builds `dist/index.html`, one self-contained page. Run: `node tools/build-web.cjs` |
| `tools/build-site.cjs` | Builds `site/`, the minified multi-file version that is live on Cloudflare Pages. Run: `npm install` then `npm run build:site` |
| `site/` | The files deployed at https://life-exe-mindware.pages.dev |
| `tools/evolution-check.cjs` | Day 0 against Day 30 creatures, each alone in identical arenas, with and without mutation. |
| `tools/turn-probe.cjs` | Do brains turn toward food? Food left against food right, everything else equal. |
| `tools/demo-genome.cjs` | Extracts the evolved brain used in the Guide. |
| `evolution-latest.txt`, `steering-latest.txt` | The last results of the two checks. |

## The rules

- **World:** 2400 by 1500 units on a torus: leave one edge and you return on the opposite edge. 600 ticks make a day.
- **Senses (9):** food near, food angle, other near, other angle, other size, own energy, crowding (how many others are in range), light where it is, its own last turn.
- **Actions (3):** turn, thrust, reproduce. **Brain:** 9 inputs, 6 hidden tanh neurons, 3 tanh outputs: 81 inherited numbers. The first generation is random.
- **Diets:** grazers eat food particles; sun eaters live on sunlight (5 drifting sunbeams, a day and night cycle, shading when crowded); mixed feeders do both at 60%; hunters swallow clearly smaller creatures on contact (80% of the prey's energy) and can scavenge food at 55%.
- **Energy:** living costs a base rate plus size, sensors, brain and movement (speed squared). An exact energy ledger is checked by the tests.
- **Babies:** when the brain says so and the creature has 170 energy, is 120 ticks old and has not had a baby for 90 ticks. The parent gives 70 and loses 25. Each brain number mutates with probability 6%; size, speed and sensors with 12%.
- **Family lines:** a baby that drifts more than 0.3 in genetic distance from its line's founder starts a new line.
- **Determinism:** one seeded generator, a fixed tick and update order, a state hash. Speed changes only how many ticks run per second; tests check that results do not depend on speed.

## Results (measured with the current rules)

Five worlds (seeds 101 to 505), three grazer species, 30 days. 60 creatures from Day 0 and 60 from Day 30 of each world, each tested alone in the same four arenas for 1,800 ticks.

| Seed | Day 0 food eaten | Day 30 with mutation | Day 30 without mutation | Steering toward food, Day 0 to Day 30 |
|---|---|---|---|---|
| 101 | 1.5 | 47.3 | 19.3 | 21% to 98% |
| 202 | 1.6 | 34.3 | 5.2 | 24% to 98% |
| 303 | 1.7 | 13.5 | 6.8 | 24% to 96% |
| 404 | 1.1 | 17.9 | 4.5 | 25% to 97% |
| 505 | 3.2 | 34.4 | 27.1 | 29% to 94% |

Day 30 creatures also lived longer in the arena (about 900 ticks on Day 0, 1,450 to 1,670 on Day 30). With mutation switched off, selection alone helped much less. Limits: one rule set, grazers only, five seeds, one kind of test.

## Build and test

```
node --test test/engine.test.cjs
node tools/build-web.cjs
node tools/evolution-check.cjs 30     # about 5 minutes
node tools/turn-probe.cjs
```

## Copyright

© 2026 MINDWARE. All rights reserved. See `LICENSE`.
