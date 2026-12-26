# RobuxCraft

A low-poly game universe that runs in the browser. Walk through a hub island, step into a portal, and you're in a story quest, a kart race, a highway ride, a temple raid, an obstacle course, or a world you made yourself with an AI builder.

**Play: https://rishi-g.github.io/RobuxCraft/**

![RobuxCraft](assets/cover.jpg)

| Story: Rudra and the Broken Sun | Turbo Circuit |
| --- | --- |
| ![Boss fight](assets/shot-story.jpg) | ![Kart race](assets/shot-race.jpg) |
| **The Lost Temple** | **Create new world** |
| ![Temple puzzle](assets/shot-temple.jpg) | ![AI-built castle](assets/shot-create.jpg) |

## What's inside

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

1. **Built in, no key.** It understands requests in English, Hindi and Hinglish, such as `Build a big castle and 3 houses` or `एक मंदिर और फव्वारा बनाओ`. It knows 26 structures plus sky, weather, gravity, animals and coins.
2. **With an AI model.** Tap **Model** in the chat and use your own Claude, Gemini, OpenAI or OpenRouter key. The model can then design anything from boxes, spheres, cylinders and lines. The key stays in the open tab's memory, goes only to the provider you picked, and is never saved or put in share links.

Every answer from a model is checked and size-limited before it can touch the world.

## Controls

| | Touch | Keyboard and mouse |
| --- | --- | --- |
| Move / look | Left thumb / drag on the right | WASD / mouse |
| Jump, dodge | Buttons | Space, Shift |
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

Blocks are flat-coloured with ambient occlusion baked into vertex colours, so there are no textures and no shadow maps. Characters are merged boxes animated in code, sound effects and music are synthesised, and the resolution adjusts itself to the device. The only library is [three.js](https://threejs.org).

```
src/core     engine, input, voxels, avatars, audio, UI
src/worlds   hub, story, racing, bike, temple, obby, creator
src/ai       agent (language to actions) and structures (actions to blocks)
```

## Good to know

- Single player for now. The characters walking around the hub are bots.
- Progress and worlds are saved in your browser. Use **Share world** to keep a copy or move to another device.

RobuxCraft is an independent project. It is not affiliated with, endorsed by or connected to Roblox Corporation, Mojang or Microsoft. All characters, art, music and code are original. Fonts: Lilita One and Nunito (SIL Open Font License).

## License

MIT
