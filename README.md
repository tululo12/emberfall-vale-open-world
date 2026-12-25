# Emberfall Vale

[![make.fun competition](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/tululo12/emberfall-vale-open-world/rank.svg)](https://make.fun)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/tululo12/emberfall-vale-open-world/reward.svg)](https://make.fun)

A painted open-world valley you cross on foot and by sail skiff. Light the
five district beacons of Emberfall Vale — Sunharbor, Emberwood, Goldmarket,
Frostpeak and Crystal Lake — gather sun shards along the golden road, and
raise the dawn beams over the lake.

## How to play

- **WASD / arrow keys** — walk the valley (the world parallaxes around you)
- **E** — board or leave the Ember Skiff; sailing is far faster than walking
- **Click** — set a waypoint and travel toward it
- **M** — open the full painted map of the vale
- **Shift** — hurry
- **R** — restart the journey

Quest: light all five beacons in order. Each beacon you kindle sends a beam
into the sky; light the last one at Crystal Lake to finish the dawn rite.

## Tech

Pure HTML canvas, no dependencies. `game/src/world.js` holds the seeded
world data (districts, beacons, shards, terrain), `game/src/render.js` is
the painterly renderer (layered gradients, atmospheric perspective, seeded
texture), and `game/src/game.js` runs input, quests and the HUD.
Screenshot scenes are deterministic via `game/index.html?shot=cover|route|map|victory`.

MIT licensed. Built for the make.fun best open world game competition.
