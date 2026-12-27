# Robucraft

A Roblox-style game universe that runs in the browser. You crash-land in Robucraft Town, meet its people and robots, smash, ride and throw things, and help bring the town's dead Core back to life. Portals all over the island lead to platform worlds, a story quest, kart and animal races, a highway ride, a temple raid, and worlds you make yourself with an AI builder.

**Play: https://rishi-g.github.io/Robucraft/**

![Robucraft](assets/cover.jpg)

![The cast](assets/shot-cast.jpg)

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

- **Robucraft Town**: an open island with eight districts, a main story, side quests, 24 hidden stars, hoverboards, launch pads, and crates you can carry and throw. Portals are spread across the island, each in a place that suits it.
- **The Scrap King**: a story chapter with directed cutscenes and a flashback. Kabaad steals Bit, a torn map is hidden in four places, and the trail ends on Turtle Rock with a giant mechanical crab.
- **Physics you can use**: crates stack and topple, barrels roll and float, balls bounce, and red barrels set each other off. Lift anything, throw anything, weigh down a plate, or blow a rock open.
- **Emotions**: twelve painted expressions with matching body language. Townsfolk have moods. Answer them with the emote wheel and friendships grow.
- **Buried treasure**: dig up twelve relics for the treasure shelf. When the last chest is found, new ones are buried.
- **Walls that really break**: walls are made of separate bricks. A hit knocks out the bricks near it with the force and direction of the blow, unsupported bricks above fall, and the pieces tumble, bounce and raise dust.
- **Dashboard**: every game on one screen, with progress, daily quests, badges, levels and avatars.
- **Warp Run**: five platform worlds with rails to grind, cannons, walls to smash, combos and four bosses. Smash every crate for the gem, beat the clock for the ribbon, and rescue lost bots. One world is a chase you run toward the screen.
- **Nitro League**: ten long races, about six minutes each, on karts, monster buggies, hover cars, jet skis, sleds, tigers, elephants, polar bears and raptors. Seven rivals, items to throw, ramps with trick boosts, hurdles, and a track that changes every lap: traffic, falling rocks, nightfall.
- **Rudra and the Broken Sun**: three chapters of third-person combat with combos, a returning trident, dodge rolls, rage mode, checkpoints and three multi-phase bosses.
- **Turbo Circuit**: two tracks, five rivals, drifting and boost pads.
- **Highway Rider**: an endless motorbike run through four regions with traffic, ramps and near-miss combos.
- **The Lost Temple**: climbing, a colour puzzle, crumbling tiles, a boulder chase and a timed escape.
- **Sky Obby**: ten checkpoints of moving, vanishing and spinning platforms.
- **Create new world**: a block sandbox with seven terrains, 32 blocks, flying, undo, saving and share links.
- **Bit, the AI agent**: type what you want and Bit flies over and builds it block by block.

Bits earned in any game unlock avatars.

## The AI agent

Bit works in two ways:

1. **Built in, no key.** It understands requests in English, Hindi and Hinglish, such as `Build a big castle and 3 houses` or `एक मंदिर और फव्वारा बनाओ`. It knows 29 structures plus sky, weather, gravity, animals and coins.
2. **With an AI model.** Tap **Model** in the chat and use your own Claude, Gemini, OpenAI or OpenRouter key. The model can then design anything from boxes, spheres, cylinders and lines. The key stays in the open tab's memory, goes only to the provider you picked, and is never saved or put in share links.

Every answer from a model is checked and size-limited before it can touch the world.

## Controls

| | Touch | Keyboard and mouse |
| --- | --- | --- |
| Move / look | Left thumb / drag on the right | WASD / mouse |
| Jump, hover | Tap, then hold in the air | Space, then hold in the air |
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

## How it's made

- **Characters and animals** are sculpted in code as blended volumes (`src/core/sculpt.js`, `body.js`, `fauna.js`), turned into one smooth skin each, and bound to a skeleton. Clothes are shells grown from the body, so belts and coats fit every figure. `tools/bake.py` simplifies them with [meshoptimizer](https://github.com/zeux/meshoptimizer) (MIT) and packs them into `assets/bodies.bin`. Run it after changing a character.
- **Everything else** is built from soft boxes, tapered cylinders, cones and weathered rock (`src/core/shapes.js`).
- **Surfaces** use 28 original textures with relief, painted by `tools/bake_textures.py` and projected in the shader.
- **Foliage** is thousands of small leaf sprays, lit as round crowns and moved by the wind.
- **Light** combines a sun with soft shadows, sky reflections, ambient occlusion, bloom, colour grading and a focus blur in cutscenes. Quality drops by itself on slower devices.
- **Physics** runs on [cannon-es](https://github.com/pmndrs/cannon-es) (MIT). Rendering uses [three.js](https://threejs.org) (MIT). Sound and music are synthesised.

```
src/core     engine, shapes, textures, terrain, physics, characters, faces, input, audio, UI
src/dash.js  dashboard
src/worlds   hub, tale (story chapter), relics, kit, warp, story, racing, grandprix, beasts, bike, temple, obby, creator
src/ai       agent (language to actions) and structures (actions to blocks)
```

## Good to know

- Single player for now. The characters in the town are computer-controlled.
- Progress and worlds are saved in your browser. Use **Share world** to keep a copy or move to another device.

Robucraft is an independent project. It is not affiliated with, endorsed by or connected to Roblox Corporation, Mojang or Microsoft. All characters, art, music and code are original. Fonts: Lilita One and Nunito (SIL Open Font License).

## License

MIT
