# NSC Page 03 — Character Animation Pack v1.0

Prepared assets for the `The Sofa` interaction. All character states and animation frames use a fixed **512×512 transparent canvas** so the page can switch states without changing the layout.

## Character states
- `states/nsc_girl_sofa_idle.png` — calm seated state, holding the heart.
- `states/nsc_girl_sofa_upset.png` — direct-to-viewer upset key pose.
- `states/nsc_girl_sofa_giving_heart.png` — happy reward key pose.
- `states/nsc_heart_reward.png` — standalone heart asset.

## One-shot animation sequences
- `animations/upset/frame_000.webp` … `frame_007.webp` — 8 frames, source timing 140 ms per frame (~1.12 s).
- `animations/giving_heart/frame_000.webp` … `frame_005.webp` — 6 frames, source timing 120 ms per frame (~0.72 s). The sequence ends at the offered-heart pose; hold frame 005 after completion.
- `previews/*_contact.jpg` — frame contact sheets for review.
- `previews/*_preview.gif` — review-only GIF previews on a neutral background.

## Suggested interaction mapping
1. Start with the idle key pose.
2. When the first pillow is displaced, play the upset frames once, then hold the upset key pose and show the external line `Don't mess up our place!`.
3. When both pillows are returned to their original drop zones, play the giving-heart frames once, then hold `frame_005` and show `Thank you!`.
4. Use the app state machine to trigger these sequences. Do not loop either reaction.

## Important heart-layer rule
The heart is already visible in the character key poses and in the generated giving-heart frames. **Do not overlay `nsc_heart_reward.png` on top of those frames**, or the visitor will see a duplicate heart. Keep the standalone heart available only for a later hand-off effect if the app switches to a character pose where the baked-in heart is not visible.

## Playback guidance
Preload and decode the WebP frames once, then schedule them with `requestAnimationFrame` using the durations in `asset-manifest.json`. The source sequences contain 8 and 6 authored keyframes; they are **not** native 30/60 fps rigged animation. Keep the authored timing honest and use only subtle CSS easing on the whole character if needed—avoid frame blending that creates ghosting.

## Transparency and alignment
- Character states: PNG RGBA.
- Animation frames: lossless WebP RGBA.
- Every runtime image is 512×512 and bottom-anchored.
- Use one fixed wrapper size and `object-fit: contain` for all states.
- `asset-manifest.json` contains frame count, timing, paths, sizes, and SHA-256 checksums.
