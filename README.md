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
    node tools/skills.mjs # the same bots with no, half and all permanent skills
    node tools/sim.mjs    # thousands of simulated runs with simple betting strategies

## Where things are

| File | What it does |
|---|---|
| js/config.js | Every balance number: quotas, seconds per level, limits, house credit |
| js/rules.js | Pure game maths, no graphics |
| js/state.js | The run: money, quota, clock, bonuses, saving, records |
| js/upgrades.js | Upgrades as data. `fx` keys are read through `mod(key)` |
| js/skills.js | The permanent skill tree as data: branches, costs, prerequisites, effects |
| js/tree.js | The skill tree screen |
| js/events.js | Level events |
| js/world.js | Rooms, furniture, lights, doors, guests, decor by level |
| js/decor.js | Neon, light beams, mirror ball, the band and the mafia figures |
| js/theme.js | Each game's colours and win lettering, and the tint of each room |
| js/fx.js | Marquee lights, coins, confetti, flares, smoke, dust |
| img/title.webp | The title lettering on the main menu |
| js/people.js | Characters and their animation |
| js/arms.js | Jointed arms and hands for table characters |
| js/art.js | Painted textures, posters, slot symbols, cards, icons |
| js/build.js | Geometry builder, cel material, animation helpers |
| js/render.js | Renderer and the ink outline pass |
| js/player.js | First-person controller and camera |
| js/audio.js | The generated 1970s jazz piano trio, its mix per room, one instrument per game, room noise and effects |
| js/ui.js, style.css, index.html | HUD, control strip, menus |
| js/games/ | One file per game, all extending `Game` in base.js |
| js/main.js | Places games on the floor (`furnish`), input, main loop |

## Add a game

1. Put its odds and scoring in js/rules.js.
2. Make js/games/yourgame.js with a class extending `Game`. Provide `view()`, `desc()`, `rules()` and the play action. In the action, call `take(bet)`, then `lock(staked, gross)` as soon as the result is known, animate, then `pay(result, lines)`.
3. Add its id to `GAMES` and `GAME_NAMES` in js/events.js.
4. Place it in `furnish()` in js/main.js, with a `block(...)` so players cannot walk through it.
5. Give it colours in js/theme.js, and a `VOICE` and `PHRASE` in js/audio.js.
6. Add upgrades for it in js/upgrades.js if wanted.

## Done

- All nine areas, touch and keyboard controls, menus, settings, saving, records, BANKRUPT screen
- Slots (four machines), Roulette, Blackjack, Baccarat, High or Low, Wheel of Fortune
- Permanent skill tree: 24 skills in four branches, one point per quota, kept across runs
- Every room and game open from level 1
- Endless quotas, 29 upgrades, shop, all seven events, decor that grows with level

## Not done

- Craps, Video Poker, Keno, Sic Bo, Mechanical Horse Racing, Pachinko
- The style reference image was never received, so the look follows the written brief
- Sound and speed have not been checked on a real device, only in a simulated browser
- Storyline, characters and official title (left out by request)

## Design decisions worth knowing

- **Five minutes a level** (`levelSeconds`) replaces the brief's limited actions. The clock runs while walking and playing and stops while a menu is open. A round started in time is played out. With the quota in hand at zero, you can still walk to the cashier, but not bet.
- **Slot machines fill the screen.** A painted front closes in around the reels, then the camera draws only that machine (three.js layer 1).
- **Celebrations follow real profit.** A returned bet is never dressed up as a win, and reels stop at a fixed pace: no slow last reel, no near-miss hints.
- **Baccarat** uses the standard third-card table with eight decks. Tie pays 9 to 1. Banker pays a true 0.95: payouts are whole dollars, and leftover cents (`S.cents`) go to the next Banker win. The round has no choices after the deal, so it is settled and saved before the cards are shown.
- **Sounds of winning** (count-up, streak bells, fanfare, vibration) play only on a real profit. Returned bets and losses stay quiet.
- **Picture quality**: the ink pass is followed by a smoothing pass at the screen's own resolution. Auto quality lowers the resolution on slow devices, and goes back if that did not help.
- **Table characters** have jointed arms (`js/arms.js`). Their hands rest on the table edge and follow the real cards, chips and wheel. This never changes the timing of a game.
- **The camera holds still at a table.** It leaves room for the result lines when you sit down, so the panel can grow and fold without moving the picture.
- **Occupied machines** play themselves with the real reels and rules. It is only for show.
- **Flashing lights** off in Settings keeps every bulb steady and turns off the impact effect.
- **Skills add to upgrades** through the same `mod(key)`, so a game never needs to know which one gave a bonus. They are small on purpose: the full tree costs 40 points.
- **Private Table** is open every level, once per level, at 4 to 1 back. On Private Table nights it pays 5.
- **Inspections** are the only thing that closes a room.
- **House credit** (65% of the next quota, paid after each quota) is an addition to the brief. Without it, most simulated runs ended at level 2.
- **Level 1 can be paid at once**, since the $500 start equals the $500 quota.
- Past level 8, table limits and house credit shrink slightly each level, so strong upgrade sets do not run away.
- Results are saved before the animation plays, so reloading cannot undo a loss. Reloading in the middle of a blackjack or High or Low round returns the stake but not the time.
- Saves and skills live in the browser's local storage, on one device.
