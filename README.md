# Robucraft

A bright, toy-like game universe that runs in the browser. Bounce around a plaza of eleven swirling portals, step into one, and you're in a colour-soaked platform run, a story quest, a kart race, a highway ride, a temple raid, or a world you made yourself with an AI builder.

**Play: https://rishi-g.github.io/Robucraft/**

![Robucraft](assets/cover.jpg)

| Candy Coast | Monsoon Bazaar |
| --- | --- |
| ![Candy Coast](assets/shot-coast.jpg) | ![Monsoon Bazaar](assets/shot-bazaar.jpg) |
| **Dino Dash** | **Neon Orbit** |
| ![Dino Dash](assets/shot-dino.jpg) | ![Neon Orbit](assets/shot-orbit.jpg) |
| **Frost Carnival** | **The Warp Plaza** |
| ![Frost Carnival](assets/shot-frost.jpg) | ![Warp Plaza](assets/shot-plaza.jpg) |

| Story: Rudra and the Broken Sun | Turbo Circuit |
| --- | --- |
| ![Boss fight](assets/shot-story.jpg) | ![Kart race](assets/shot-race.jpg) |
| **The Lost Temple** | **Create new world** |
| ![Temple puzzle](assets/shot-temple.jpg) | ![AI-built castle](assets/shot-create.jpg) |

## What's inside

- **Warp Run**: five platform worlds with a double-jump hover and a spin. Smash every crate for the gem, beat the clock for the ribbon, and rescue lost bots, who then move into the plaza. One world is a chase you run toward the screen.
- **The Warp Plaza**: portals that wake as you approach, a musical floor, a cannon, bouncing jellies, balloons, balls and drums. Nearly everything reacts when you touch it or spin into it.
- **Rudra and the Broken Sun**: three chapters of third-person combat with combos, a returning trident, dodge rolls, rage mode, checkpoints and three multi-phase bosses.
- **Turbo Circuit**: two tracks, five rivals, drifting and boost pads.
- **Highway Rider**: an endless motorbike run through four regions with traffic, ramps and near-miss combos.
- **The Lost Temple**: climbing, a colour puzzle, crumbling tiles, a boulder chase and a timed escape.
- **Sky Obby**: ten checkpoints of moving, vanishing and spinning platforms.
- **Create new world**: a block sandbox with seven terrains, 32 blocks, flying, undo, saving and share links.
- **Bit, the AI agent**: type what you want and Bit flies over and builds it block by block.

Bits earned in any game unlock outfits in the wardrobe.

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
| Dodge (story) | Button | Shift |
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

## How it stays light

Blocks are flat-coloured with ambient occlusion baked into vertex colours, so there are no textures. Shapes are rounded in code, one small shadow map follows the player and switches itself off on slow devices. Characters are merged boxes animated in code, sound effects and music are synthesised, and the resolution adjusts itself to the device. The only library is [three.js](https://threejs.org).

```
src/core     engine, input, voxels, avatars, audio, UI
src/worlds   hub, warp, story, racing, bike, temple, obby, creator
src/ai       agent (language to actions) and structures (actions to blocks)
```

## Good to know

- Single player for now. The characters walking around the hub are bots.
- Progress and worlds are saved in your browser. Use **Share world** to keep a copy or move to another device.

Robucraft is an independent project. It is not affiliated with, endorsed by or connected to Roblox Corporation, Mojang or Microsoft. All characters, art, music and code are original. Fonts: Lilita One and Nunito (SIL Open Font License).

## License

MIT
