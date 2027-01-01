# Robucraft

A Roblox-style game universe that runs in the browser. You crash-land in Robucraft Town, meet its people and robots, smash, ride and throw things, and help bring the town's dead Core back to life. Portals all over the island lead to platform worlds, ten worlds you can dig to pieces, a story quest, kart and animal races, a highway ride, a temple raid, and worlds you make yourself with an AI builder.

**Play: https://rishi-g.github.io/Robucraft/** or **[download the Android app](https://rishi-g.github.io/Robucraft/apk/robucraft.apk)**

![Robucraft](assets/cover.jpg)

![The cast](assets/shot-cast.jpg)

| The town at night | Build your own character |
| --- | --- |
| ![Neon portals at night](assets/shot-night.jpg) | ![Dressing room](assets/shot-me.jpg) |
| **Snow settles, then melts** | **Monsoon in Speed City** |
| ![Town under snow](assets/shot-snow.jpg) | ![Rain](assets/shot-rain.jpg) |

| Monsoon Nine: twelve flying suits | Vritra, a serpent as long as the bay |
| --- | --- |
| ![Kingfisher suit](assets/thumb/n0.jpg) | ![The serpent](assets/thumb/g/n5.jpg) |
| **Cars you can get into and crash** | **The Lamp and the Hush: face the Siren** |
| ![Cars](assets/shot-cars.jpg) | ![Villain fight](assets/shot-siren.jpg) |
| ![Weather, skis and snow spray](assets/shot-weather.jpg) | |

| Paatal: dig all the way down | Ten worlds, ten bosses |
| --- | --- |
| ![Khodu the Mole](assets/thumb/p0.jpg) | ![Countess Himani](assets/thumb/p2.jpg) |
| ![Drill Sergeant 9000](assets/thumb/p6.jpg) | ![Heera, the Living Gem](assets/thumb/p7.jpg) |

| Bharat Yatra: Amer, 1600 | Bharat Yatra: Bombay, 1900 |
| --- | --- |
| ![Amer](assets/thumb/y1.jpg) | ![Bombay](assets/thumb/y3.jpg) |
| **Bharat Yatra: Mumbai, 2025** | **Bharat Yatra: Sriharikota, 2026** |
| ![Mumbai](assets/thumb/y9.jpg) | ![Sriharikota](assets/thumb/y10.jpg) |

| Nitro League: Tiger Run | Nitro League: Elephant Durbar |
| --- | --- |
| ![Racing on tigers](assets/thumb/gp1.jpg) | ![Racing on elephants](assets/thumb/gp3.jpg) |
| **The Scrap King arrives** | **Throw his barrels back** |
| ![Cutscene with Kabaad](assets/shot-scene.jpg) | ![Boss fight with a giant crab](assets/shot-boss.jpg) |
| **Be kind, get a clue** | **Pick a game** |
| ![Talking to Golu](assets/shot-talk.jpg) | ![Dashboard](assets/shot-dash.jpg) |

| Candy Coast | Monsoon Bazaar | Dino Dash |
| --- | --- | --- |
| ![Candy Coast](assets/thumb/w0.jpg) | ![Monsoon Bazaar](assets/thumb/w1.jpg) | ![Dino Dash](assets/thumb/w2.jpg) |
| **Neon Orbit** | **Frost Carnival** | **Rudra and the Broken Sun** |
| ![Neon Orbit](assets/thumb/w3.jpg) | ![Frost Carnival](assets/thumb/w4.jpg) | ![Boss fight](assets/thumb/s0.jpg) |
| **Turbo Circuit** | **The Lost Temple** | **Create new world** |
| ![Kart race](assets/thumb/r0.jpg) | ![Temple](assets/thumb/temple.jpg) | ![AI-built castle](assets/thumb/create.jpg) |

## What's inside

- **Weather and time of day**: a small simulation (`src/core/weather.js`) of clouds, temperature, wind, rain and fog. Rain fills puddles that mirror the street, below freezing it turns to snow that settles on every surface, hot wind lifts dust, storms bring lightning, and the sun rises and sets. Eight presets, or mix your own with sliders.
- **Ground that weathers**: every ground texture has colour, normal, roughness and displacement maps (`tools/bake_textures.py`). Stones stand up through parallax displacement. Rain darkens hard ground and fills the joints and hollows first, and only standing water mirrors. Below freezing, puddles and the sea turn to cracked ice, and bare soil splits into permafrost plates.
- **Live HDR sky**: the sky is drawn with lit clouds, a sun and a moon that follow their own paths, then caught in high dynamic range to light and mirror the whole world. Water uses a true planar mirror.
- **The player feels it** (`src/core/comfort.js`): sweat, brow wiping and a water bottle in the heat, an umbrella when standing in rain, a beanie, mittens and breath in the cold, skis on deep snow and skates on a frozen sea. Cars throw up snow or spray and leave tracks (`src/core/spray.js`).
- **Portals**: each gate is cut from its own stone. Inside is a funnel of scattered, bump-mapped texture lit by its own core, with a shaft of light, drifting dust and a glow on the ground (`src/core/portal.js`). Neon signs mark the gates and the roads.
- **Menu**: Home, Moments, Charts, Chat, Me and More, plus a page for every game. All numbers are counted on your own device. Take photos in any world, ask Bit for a game or for rain (Hindi works too), and dress up in a live 3D dressing room.
- **Paatal**: ten platform worlds where the ground itself breaks. Punch tunnels, slam straight down, climb any wall, tear out boulders, ride a drill, outrun rising lava, and drop through five or six layers to a boss. The terrain is a density field meshed live with surface nets (`src/core/dig.js`), so every hole is smooth and stays where you dug it.
- **Robucraft Town**: an open island with eight districts, a main story, side quests, 24 hidden stars, cars, hoverboards, launch pads, and crates you can carry and throw. Portals are spread across the island, each in a place that suits it.
- **The Scrap King**: a story chapter with directed cutscenes and a flashback. Kabaad steals Bit, a torn map is hidden in four places, and the trail ends on Turtle Rock with a giant mechanical crab.
- **Physics you can use**: crates stack and topple, barrels roll and float, balls bounce, and red barrels set each other off. Lift anything, throw anything, weigh down a plate, or blow a rock open.
- **Emotions**: twelve painted expressions with matching body language. Townsfolk have moods. Answer them with the emote wheel and friendships grow.
- **Buried treasure**: dig up twelve relics for the treasure shelf. When the last chest is found, new ones are buried.
- **Walls that really break**: walls are made of separate bricks. A hit knocks out the bricks near it with the force and direction of the blow, unsupported bricks above fall, and the pieces tumble, bounce and raise dust.
- **Dashboard**: every game on one screen, with progress, daily quests, badges, levels and avatars.
- **Warp Run**: five platform worlds with rails to grind, cannons, walls to smash, combos and four bosses. Smash every crate for the gem, beat the clock for the ribbon, and rescue lost bots. One world is a chase you run toward the screen.
- **The Lamp and the Hush** (Bharat Yatra): eleven cities of India, one story. A copper lamp passes from keeper to keeper, from the age of legends to a rocket in 2026, while a silence called the Hush eats whatever nobody remembers. Directed scenes, battles with shadows, car and horse chases, escapes down the street, landmarks you win back wave by wave, and four villains (the Clerk, the Siren, the Echo and the Hush), each with moves and a reason of their own. Five postcards of real history in every city.
- **Monsoon Nine**: a flying game. Tara's grandmother hid nine rescue suits in a lighthouse, each shaped after an animal of India. Twelve suits with their own guns and powers, six missions, falling people to catch, a duel, and a serpent made of swallowed rain.
- **Cars**: hatchbacks, saloons, an SUV, a sports car, vans, buses and auto-rickshaws with curved bodywork, real wheel arches, glass cabins and seats (`src/core/cars.js`). Get into any of them in town or in the India worlds. They grip, drift, lean over the ground, dent the mood of anything they hit, and push parked cars aside (`src/core/drive.js`).
- **Play with friends**: make a room, send the code, and up to eight players share the town, the history levels, the races and the building worlds. Tasks count for everyone, friends take real places on the grid, and blocks appear for everybody at once.
- **Nitro League**: ten long races, about six minutes each, on karts, monster buggies, hover cars, jet skis, sleds, tigers, elephants, polar bears and raptors. Seven rivals, items to throw, ramps with trick boosts, hurdles, and a track that changes every lap: traffic, falling rocks, nightfall.
- **Rudra and the Broken Sun**: three chapters of third-person combat with combos, a returning trident, dodge rolls, rage mode, checkpoints and three multi-phase bosses.
- **Turbo Circuit**: two tracks, five rivals, drifting and boost pads.
- **Neon Monsoon**: a night courier run through a rain-soaked city. Twelve jobs (deliveries, light gates, a scrap van chase), drifting, nitro and near misses. The city is about 13,000 instanced copies in a few dozen draw calls, on streets that are a true planar mirror.
- **Highway Rider**: an endless motorbike run through four regions with traffic, ramps and near-miss combos.
- **The Lost Temple**: climbing, a colour puzzle, crumbling tiles, a boulder chase and a timed escape.
- **Sky Obby**: ten checkpoints of moving, vanishing and spinning platforms.
- **Create new world**: a block sandbox with seven terrains, 32 blocks, flying, undo, saving and share links.
- **Bit, the AI agent**: type what you want and Bit flies over and builds it block by block.

Bits earned in any game unlock avatars.

## Playing together

Tap **Invite friends** at the top of the screen, then **Make a room**, and send the 12-character code. Typing or pasting it joins at once and takes you to your friend: beside them in the town, history levels, platform worlds and building worlds, or into the same game everywhere else. **Share** sends the code with a link. On Android the link opens the installed app, and offers the download if there is none.

People you have shared a room with appear under **Invite friends**. An invitation pops up on their screen while they have Robucraft open. The strip at the top lists who is in the room.

There is no game server:

- Public MQTT relays (EMQX, HiveMQ, shiftr.io and Eclipse) introduce the players. Everything sent through them is encrypted with a key made from the room code.
- After that, browsers talk directly over WebRTC. If a network blocks this, the encrypted relays carry a slower version of the game.
- Invitations travel the same way, encrypted, to a private address each player gives only to people they have shared a room with.
- Players connected directly can see each other's IP address, as in any peer-to-peer game. Share room codes only with people you know. There is no open text chat, only ready-made phrases and emotes.
- The Scrap King story, Rudra, the temple, the obby and the bike ride are still one-player. In the town, each player has their own quests and crates.

`tools/nettest.html` checks whether two devices can reach each other.

## The AI agent

Bit works in two ways:

1. **Built in, no key.** It understands requests in English, Hindi and Hinglish, such as `Build a big castle and 3 houses` or `एक मंदिर और फव्वारा बनाओ`. It knows 29 structures plus sky, weather, gravity, animals and coins.
2. **With an AI model.** Tap **Model** in the chat and use your own Claude, Gemini, OpenAI or OpenRouter key. The model can then design anything from boxes, spheres, cylinders and lines. The key stays in the open tab's memory, goes only to the provider you picked, and is never saved or put in share links.

Every answer from a model is checked and size-limited before it can touch the world.

## Controls

| | Touch | Keyboard and mouse |
| --- | --- | --- |
| Move / look | Left thumb / drag on the right | WASD / mouse |
| Jump, double jump | Tap, then tap again in the air | Space, then Space again in the air |
| Spin | Button | J or click |
| Emote wheel | Button | Q, then 1 to 8 |
| Use, talk, ride, pick up | Button | E |
| Dodge (story), sprint | Button | Shift |
| Strike, heavy, throw, rage | Buttons | Click or J, right-click or K, Q, R |
| Build, break | Tap (switch with the Build button) | Right-click, left-click |
| Fly, camera, chat | Buttons | F, C, Enter |
| Menu | Orange button | P or Esc |

Gamepads work too.

## Run it locally

There is no build step. Serve the folder with any static server:

```sh
npm start        # http://localhost:8080
npm test         # agent, structures and physics tests (Node 22.15+)
```

## Android app

`android/` packs the whole game into a small full-screen app, so it opens without a connection (rooms still need one). `android/build.sh` builds and signs the APK; its first lines list the tools it needs, and `android/release.sh 0.4` makes a numbered release. Every release is kept in [`apk/`](apk), with the newest also saved as `apk/robucraft.apk`. Installed apps read `apk/latest.json` and offer the update. Android 7 or newer, with an up-to-date Android System WebView.

## How it's made

- **Characters and animals** are sculpted in code as blended volumes (`src/core/sculpt.js`, `body.js`, `fauna.js`), turned into one smooth skin each, and bound to a skeleton. Clothes are shells grown from the body, so belts and coats fit every figure. `tools/bake.py` simplifies them with [meshoptimizer](https://github.com/zeux/meshoptimizer) (MIT) and packs them into `assets/bodies.bin`. Run it after changing a character.
- **Everything else** is built from soft boxes, tapered cylinders, cones and weathered rock (`src/core/shapes.js`).
- **Surfaces** use 28 original textures with relief, painted by `tools/bake_textures.py` and projected in the shader.
- **Foliage** is thousands of small leaf sprays, lit as round crowns and moved by the wind.
- **Instancing**: grass, flowers, pebbles and scenery are drawn as thousands of copies per call, and `src/core/herd.js` gathers crates, coins and other repeated props into shared draw calls by itself.
- **Light** combines a sun with soft shadows, ambient occlusion and a focus blur in cutscenes, plus:
  - reflections: screen-space rays on water, ice and wet roads everywhere, planar mirrors for open water and for the streets of Neon Monsoon, and a sky map with real clouds for metal and car paint
  - volumetric light: a short march through the shadow map, so shafts fall between trees and buildings. In Neon Monsoon the fog takes its colour from the signs and lamps around it
  - bloom from anything that glows, and a separate colour grade (shadows, middle tones, highlights) for every sky
  - a colour desk in Settings: wheels for shadows, middle tones and highlights, plus saturation, contrast and brightness
  - each of these can be switched off in Settings, and quality drops by itself on slower devices
- **Physics** runs on [cannon-es](https://github.com/pmndrs/cannon-es) (MIT). Rendering uses [three.js](https://threejs.org) (MIT). Sound and music are synthesised.

```
src/core     engine, net, friends, shapes, textures, terrain, physics, characters, faces, input, audio, UI
src/dash.js  dashboard
src/worlds   hub, tale (story chapter), relics, kit, warp, story, racing, grandprix, beasts, yatra, eras, indiakit, bike, temple, obby, creator
src/ai       agent (language to actions) and structures (actions to blocks)
```

## Good to know

- The first stop of Bharat Yatra retells scenes from the Ramayana and the Mahabharata. The other ten use real dates and places, in simplified toy-sized cities.
- Progress and worlds are saved in your browser. Use **Share world** to keep a copy or move to another device.

Robucraft is an independent project. It is not affiliated with, endorsed by or connected to Roblox Corporation, Mojang or Microsoft. All characters, art, music and code are original. Fonts: Lilita One and Nunito (SIL Open Font License).

## License

MIT
