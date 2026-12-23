# NIHONGO RUSH — V17.0
Approved mission titles and descriptions, four-entry cyclic selector, locked route, preserved vehicle choice and query routing. Menu uses DOM only. Loading retains existing milestone progress and automatic first-frame transition. Temporary CSS film strips are not gameplay screenshots; replace with actual captured WebP. Gamepad and full slide animation pending. Verify responsive layout, direct benchmark URLs, settings and all three routes before acceptance.

## V17.0.1 approved background
Black matte asphalt replaces olive throughout menu/loading UI. Existing asphalt albedo WebP is reused with a static dark gradient, 640px tiling and neutral controls. No extra texture file, renderer or gameplay material change. Verify texture visibility, contrast and absence of distracting repetition in browser. Actual screenshots and remaining selector motion/gamepad work remain pending.

## V17.0.3 artwork
User-provided artistic previews in public/images/missions, mapped by mission ID and shared between menu/loading. Relative Vite base supports renamed Pages path. Locked route retains placeholder. No capture feature. Browser visual acceptance pending.

## V17.0.4 control refinement
Vehicle selector uses graphite surface, square border, custom chevron and dark native options. PLAY uses solid warm-white fill, black heading-family typography scaled to the detail column, hover inversion and distinct disabled LOCKED. Native picker rendering varies by OS. No routing or gameplay changes; visual verification pending.

V17.0.4 refinement: heading font stack, weight 900 and uppercase for vehicle label, selected value and native options; OS picker may override styling. Reconciled with main c92b1b4 including artwork. CI not yet reported for inspected main.

## V17.0.2 carousel
Five slots, three visible, 280ms translation with reduced-motion bypass. Standard gamepad D-pad or left stick selects, A launches unlocked mission, B closes dialog. Edge-triggered input, no gameplay loop changes. Actual gameplay preview files remain pending capture.

PR71 reconciliation: merged main c92b1b4 artwork mapping into five-slot carousel, retained artwork loading identity and both test sets. Main CI success; combined CI and browser/gamepad acceptance pending. PR73 remains separate.

PR71 second reconciliation: main cc22688 includes V17.0.4 controls; retain all control CSS and carousel additions. Main CI success, combined CI pending.

## V17.0.5 dialog and motion
Dialogs retain native modal focus behavior, use shared heading metrics and asphalt surface, animate opening 280ms and closing 200ms (including Escape and gamepad B). Quality uses details/summary and buttons, opening 220ms; audio remains a native checkbox with custom visual. Mission text animates alongside carousel, reduced motion disables animations. Loading entrance 300ms without delaying navigation; no cross-document animation or vehicle picker replacement yet. Browser acceptance pending.

## V17.0.6 interface finalization
Vehicle picker shares quality disclosure styling and 220ms opening, scrollable options, native buttons, arrow/Escape keyboard navigation, selected ID preserved. Same-origin cross-document View Transition uses shared mission artwork and 300ms duration where supported; normal reload fallback otherwise. No changes to engine initialization or query routing. Visual and accessibility verification pending.

Artwork fix: absolute document-relative URLs avoid resolving runtime CSS variables under Vite's assets directory. All three source WebP files verified present; deployed rendering not yet verified.

Navigation INFO/SETTINGS/CREDITS now use solid PLAY colors and heading font, retaining original padding and font size. Artwork URL resolution is document-relative rather than stylesheet-relative; verify all three cards and loading previews after deployment.

## V17.0.7 approved visual baseline
User approved V17 interface and locked artwork. Continuous 1px graphite frames, warm-white active frame, no perforation. Locked preview uses locked.webp; route remains disabled. Asset upload and deployment verification pending. Preserve approved visual identity in subsequent work.

## V17.0.8
Single-line wordmark uses mission heading typography: filled NIHONGO and outlined RUSH. City-specific credit removed from menu; obsolete city attribution removed on owner's authorization. Other approved interface elements unchanged.

The visible arrow controls and SELECT MISSION label are removed; existing carousel input methods remain.
