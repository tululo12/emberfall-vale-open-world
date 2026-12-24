# emberfall-vale-open-world

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/tululo12/emberfall-vale-open-world/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/tululo12/emberfall-vale-open-world/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**Emberfall Vale** — an open world in one valley, seen from behind the hero. A turquoise sunrise over layered snow peaks and Mount Emberfall, a reflective lake, a textured meadow, and a golden route curving into the distance toward the Crystal Lake beacon. Cross five districts (Sunharbor, Emberwood, Goldmarket, Frostpeak and Crystal Lake) on foot or aboard the Ember Skiff, follow the route past the Harbor Lighthouse, the Emberwood Giant, the Goldmarket Windmill, Frostpeak Keep and Crystal Falls, gather sun shards, and light all five district beacons. The isometric valley map is a carved diorama of the same world: every landmark stands where the map says it stands.

## Play it

Open `game/index.html` in a desktop browser. No build step, no network.

- **WASD / arrows** — walk the valley on foot (the vista parallaxes with you)
- **E** — board or leave the Ember Skiff (the vehicle crossing, much faster)
- **Click** — set a waypoint; the hero follows your route
- **M** — open the isometric valley map with districts, landmarks and your route
- **Shift** — hurry · **Space** — light the beacon in reach · **R** — wander again after victory

## Run the hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's `buildDossier`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
