# Endless Casino (working title)

First-person, single-player, endless gambling roguelike in a 1970s mafia casino. Hand-inked, cel-shaded 3D in the browser. Fictional money only. The official title is still undecided, and there is no storyline yet, on purpose.

Playable version: https://claude.ai/artifact/FqQN2MoebcPnVbqTiKEn4D (private to its owner)

## Run it

The code uses JavaScript modules, so it needs a small local server. Opening index.html directly will not work.

    cd endless-casino
    python3 -m http.server 8000

Then open http://localhost:8000. There is no build step and nothing to install. Three.js 0.170.0 and the fonts load from the internet.

## Check the balance

    node tools/math.mjs   # exact slot returns, blackjack and High or Low odds, wheel average
    node tools/sim.mjs    # thousands of simulated runs with simple betting strategies

## Where things are

| File | What it does |
|---|---|
| js/config.js | Every balance number: quotas, actions, limits, house credit, unlock levels |
| js/rules.js | Pure game maths, no graphics |
| js/state.js | The run: money, quota, actions, bonuses, saving, records |
| js/upgrades.js | Upgrades as data. `fx` keys are read through `mod(key)` |
| js/events.js | Level events |
| js/world.js | Rooms, furniture, lights, doors, guests, decor by level |
| js/people.js | Characters and their animation |
| js/art.js | Painted textures, posters, slot symbols, cards, icons |
| js/build.js | Geometry builder, cel material, animation helpers |
| js/render.js | Renderer and the ink outline pass |
| js/player.js | First-person controller and camera |
| js/audio.js | Generated music, room noise and effects |
| js/ui.js, style.css, index.html | HUD, control strip, menus |
| js/games/ | One file per game, all extending `Game` in base.js |
| js/main.js | Places games on the floor (`furnish`), input, main loop |

## Add a game

1. Put its odds and scoring in js/rules.js.
2. Make js/games/yourgame.js with a class extending `Game`. Provide `view()`, `desc()`, `rules()` and the play action. In the action, call `take(bet)`, then `lock(staked, gross)` as soon as the result is known, animate, then `pay(result, lines)`.
3. Add its id to `GAMES` and `GAME_NAMES` in js/events.js, and its opening level to `unlocks` in js/config.js.
4. Place it in `furnish()` in js/main.js, with a `block(...)` so players cannot walk through it.
5. Add upgrades for it in js/upgrades.js if wanted.

## Done

- All nine areas, touch and keyboard controls, menus, settings, saving, records, BANKRUPT screen
- Slots (four machines), Roulette, Blackjack, High or Low, Wheel of Fortune
- Endless quotas, 29 upgrades, shop, all seven events, decor that grows with level

## Not done

- Craps, Video Poker, Baccarat, Keno, Sic Bo, Mechanical Horse Racing, Pachinko
- The style reference image was never received, so the look follows the written brief
- Sound and speed have not been checked on a real device, only in a simulated browser
- Storyline, characters and official title (left out by request)

## Design decisions worth knowing

- **House credit** (65% of the next quota, paid after each quota) is an addition to the brief. Without it, most simulated runs ended at level 2.
- **Level 1 can be paid at once**, since the $500 start equals the $500 quota.
- Past level 8, table limits and house credit shrink slightly each level, so strong upgrade sets do not run away.
- Results are saved before the animation plays, so reloading cannot undo a loss. Reloading in the middle of a blackjack or High or Low round returns the stake but not the action.
- Saves live in the browser's local storage, on one device.
