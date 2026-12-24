# emberfall-vale-open-world

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/tululo12/emberfall-vale-open-world/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/tululo12/emberfall-vale-open-world/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**Emberfall Vale** — a bright open world in one valley. Cross five districts (Sunharbor, Emberwood, Goldmarket, Frostpeak and Crystal Lake) on foot or aboard the Ember Skiff, choose your route along the coast road, the ridge road or over Lantern Bridge, gather sun shards, meet the valley folk, and light all five district beacons. The map matches the world: every landmark on it — the lighthouse, the Emberwood Giant, the windmill, Frostpeak Keep, Crystal Falls, Mount Emberfall — stands where the map says it stands.

## Play it

Open `game/index.html` in a desktop browser. No build step, no network.

- **WASD / arrows** — walk the valley
- **E** — board or leave the Ember Skiff (crosses the world fast)
- **Click** — set a waypoint; the hero follows your route
- **M** — open the full valley map with districts, landmarks and your route
- **Shift** — hurry on foot · **R** — wander again after victory

## Run the hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's `buildDossier`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
