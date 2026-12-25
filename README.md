# CRIMED SLIDE

Night driving simulator on wet asphalt after rain. Independent implementation using Three.js and TypeScript.

## Run

Node.js 22.12+ recommended.

```sh
npm install
npm run dev
npm test
npm run build
```

Playable alpha: eight player vehicles, Industrial Arena, Mountain Pass and Expressway Run. WASD/arrows to drive, Space handbrake, R reset, C camera, M mute, F2 setup. Approved audio baseline: Audio Performance V6 (`?audioPerf=1` for diagnostics). [Play alpha](https://eznzz.github.io/crimed-slide/). Asset attribution and license verification remain release gates.

## Architecture

Fixed 120 Hz simulation clock, separate physics and presentation. Surface parameters are provisional tuning values, not measured tire data. See [current implementation and validation status](docs/current.md) for the V14.4 baseline. Older subsystem notes are historical unless explicitly reconciled there.

## Development roadmap

[Living roadmap — outstanding tasks, priorities and verification gates](ROADMAP.md). Update it alongside every development task.
