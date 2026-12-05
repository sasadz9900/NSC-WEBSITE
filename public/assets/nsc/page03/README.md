# NSC Page 03 — The Sofa | Final Asset Handoff v1.0

This is the consolidated handoff for Antigravity. It contains the approved artwork, transparent interactive assets, character state images and frame sequences, guitar sound, lamp interaction notes, and the locked interaction specification.

## Start here
1. Read `specs/INTERACTION_SPEC.md`.
2. Read `specs/page03_layout_manifest_v1_2.json`.
3. Use `background/the_sofa_background_clean.png` as the page background. The untouched original full-scene source is preserved in `references/`.
4. Keep Page 01 (Hero) and Page 02 (Welcome) unchanged. Implement Page 03 only.

## Important visual rules
- The background already contains the paper title, favorite-spot note, hanging lamp, and floral guitar. Do not overlay duplicate title, lamp, or guitar artwork.
- The lamp and guitar are interactive via transparent, accessible hit areas positioned relative to the background.
- Sofa, both pillows, and NSC Girl are separate layers. The pillows must be independently draggable.
- The standalone heart is a reference/optional asset. The character state images and Giving Heart frames already show a heart; do not double-overlay it.
- Preserve image aspect ratios. Do not stretch character images. Calibrate all character states to the same visible bounding box to prevent jumping.
- Use the 512×512 animation frames for the one-shot animations. Keep animation timing and no-loop behavior from the interaction specification.

## Background repair note
The previous clean plate contained a large dark rectangular patch and wheel remnants. The packaged `the_sofa_background_clean.png` replaces that patch with sampled wallpaper texture and keeps the original composition, title, note, torn edges and surrounding decorations. Inspect at 100% zoom before shipping. The untouched source is available under `references/original_full_scene_reference.png`.

## Interaction summary
- Two draggable pillows, each with its own home drop zone.
- On first displacement: play Upset once, hold upset pose, show “Don't mess up our place!”.
- If Previous/Next is requested while messy: block navigation and show “Wait! Please put the pillows back before you leave!”.
- When both pillows return: play Giving Heart once, hold the final offer pose, show “Thank you!”, then unlock navigation.
- Lamp: toggle warm glow on/off; no movement and no sound.
- Guitar: one single-string pluck per direct click/tap; no melody and no autoplay.
- Reset puzzle state on fresh Page 03 entry.

## Pre-implementation QA
- Verify background at 100% zoom, especially the former rectangle perimeter and bottom edge.
- Confirm the sofa, pillows, and character align with the 16:9 composition.
- Confirm no duplicate baked guitar/lamp/title.
- Test drag/drop on mouse, touch, pen and keyboard. Preserve normal page scrolling outside pillow hit areas.
- Test navigation lock and reward sequence.
- Test desktop and mobile independently.
- Run typecheck, lint, production build, and browser checks.

## Package structure
- `background/` — repaired clean plate
- `furniture/` — sofa base cutout
- `pillows/` — two independent pillow cutouts
- `character/` — state images, upset/giving frame sequences and previews
- `guitar/` — guitar cutout reference and single-string sound
- `lamp/` — lamp interaction requirements
- `specs/` — interaction spec and layout manifest
- `references/` — untouched original full-scene reference
