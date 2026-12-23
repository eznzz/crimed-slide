# NIHONGO RUSH

Night driving simulator on wet asphalt after rain. Independent implementation using Three.js and TypeScript.

## Run

Node.js 22.12+ recommended.

```sh
npm install
npm run dev
npm test
npm run build
```

Playable alpha: 8 custom and 13 stock player catalog entries; Expressway Run, Arena Playground and Mountain Pass, plus a locked future route. WASD/arrows to drive, Space handbrake, R reset, C camera, M mute, F2 setup. Experimental audio: `?audioEngine=v8`. [Play alpha](https://eznzz.github.io/nihongo-rush/). Asset attribution and license verification remain release gates.

## Architecture

Fixed 120 Hz simulation clock, separate physics and presentation. Surface parameters are provisional tuning values, not measured tire data. See [current implementation and validation status](docs/current.md) for the current status and historical V14.4 baseline. Older subsystem notes are historical unless explicitly reconciled there.

## Development roadmap

[Living roadmap — outstanding tasks, priorities and verification gates](ROADMAP.md). Update it alongside every development task.

## Current interface
V17.0.5 is merged; V17.0.6 (PR #75) is pending CI and visual acceptance. Cinematic mission selector, asphalt UI, shared loading identity, animated dialogs and controls. See [interface documentation](docs/nihongo-rush-ui.md). QA-07 remains open.
