# CRIMED SLIDE

Summer driving simulator on wet asphalt after rain. Independent implementation using Three.js and TypeScript.

## Run

Node.js 22.12+ recommended.

```sh
npm install
npm run dev
npm test
npm run build
```

Place the supplied vehicle at `public/models/nissan-240sx.glb`. The preview uses a wireframe placeholder if the asset is absent. Orbit with mouse or touch. This milestone is a static model preview, not driving physics. Asset attribution and license must be verified before publication.

## Architecture

Fixed 120 Hz simulation clock, separate physics and presentation. Surface parameters are provisional tuning values, not measured tire data. Wet asphalt rendering currently uses a basic material; reflections and spray are deferred. Next milestone: vehicle orientation and wheel rig, then four-wheel dynamics.
