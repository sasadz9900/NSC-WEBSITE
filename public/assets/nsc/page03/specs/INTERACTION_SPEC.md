# NSC Website — Page 03 “The Sofa”
## Interaction & Navigation Specification v1.0

**Status:** Interaction decisions locked for implementation.  
**Scope:** Page 03 only. Pages 01 (Hero) and 02 (Welcome) must remain unchanged.

---

## 1. Experience summary

“The Sofa” is a small interactive club-room scene in the existing handcrafted scrapbook aesthetic. Visitors can toss two cushions, hear one guitar-string pluck, and toggle the hanging lamp. NSC Girl reacts when the room is messed up, asks the visitor to restore both cushions before navigating away, then offers her red heart and says “Thank you!”.

Do not add unrelated interactions, extra characters, a navbar, duplicate title text, or generic modal dialogs.

## 2. Scene composition and layering

- Keep the approved 16:9 scrapbook artwork as the visual reference.
- Use the approved sofa cutout and the two approved cushion images as independent layers.
- Use the 512×512 character state images and 512×512 WebP animation frames together. Do not mix the separate 270×440 layout-state copies with the 512×512 animation frames; this can cause visible size jumps.
- Keep the hanging lamp and floral guitar baked into the background artwork when using the approved clean-plate version. Add accessible transparent hit areas over them; do not overlay duplicate lamp or guitar images.
- Keep the “The Sofa” paper title and the “Our favorite spot…” note embedded in the background. Do not recreate either as duplicate HTML text.
- The standalone heart file is available, but the character states and Giving Heart frames already contain a heart. Never overlay the standalone heart on top of those frames. Use it only if a future implementation explicitly separates the heart from the character artwork.

## 3. Cushion interaction

### Pointer / touch behavior

- Both cushions are independently draggable and throwable.
- Support mouse, touch, pen, and keyboard operation.
- Use Pointer Events and pointer capture so a cushion remains attached to the active pointer during a drag.
- While dragging, bring the active cushion to the front, apply a small rotation based on pointer velocity, and keep it inside the interactive scene bounds.
- On release, apply a short, restrained momentum/settle effect. Do not add heavy physics, exaggerated bouncing, or a physics-engine dependency.
- Visitors may drop a cushion anywhere inside the scene. A cushion is considered restored only when it is released inside its own home drop zone.
- Each home drop zone should be slightly larger than the original cushion footprint (about 12% tolerance around the home bounds). If released inside it, animate the cushion back to its exact home position and rotation.
- If released outside its home zone, it stays where it landed and remains marked as displaced.
- The two cushions must never be draggable outside the visible scene or become lost behind the page.

### Keyboard accessibility

- Give each cushion a semantic accessible control name, e.g. “Flower-grid cushion” and “Blue-flower cushion”.
- Space/Enter picks up or drops the focused cushion.
- Arrow keys move a picked-up cushion in small increments; Shift+Arrow uses a larger increment.
- Escape cancels the current keyboard drag and returns that cushion to its home position.
- Show a clear visible focus indicator that matches the scrapbook style.

### Mobile scrolling

- Touch dragging must work reliably on the cushions.
- Restrict `touch-action: none` to the draggable cushion surfaces; the rest of the page must retain normal vertical scrolling.
- Do not use a full-screen touch blocker.

## 4. NSC Girl state machine

### States

1. `idle` — default seated pose, holding the heart.
2. `upset_playing` — one-shot 8-frame Upset sequence.
3. `upset_hold` — hold the static Upset state while at least one cushion is displaced.
4. `navigation_blocked` — temporary warning presentation when a visitor requests internal navigation while a cushion is displaced.
5. `giving_heart_playing` — one-shot 6-frame Giving Heart sequence after both cushions are restored.
6. `thank_you_hold` — hold the final offered-heart pose and show the thank-you message.

### Triggers and transitions

- On initial page entry, both cushions start at their home positions; the character starts in `idle`.
- As soon as either cushion leaves its home zone, set the scene to messy. Play the Upset animation once, then hold the Upset pose.
- Show the scrapbook-style message: **“Don’t mess up our place!”**
- Do not use a speech-balloon comic bubble. Use a small paper-note/message treatment that belongs to the existing scrapbook design.
- When the visitor attempts internal Previous/Next navigation while either cushion is displaced, block that navigation request and replace/show the clearer message: **“Wait! Please put the pillows back before you leave!”**
- Briefly highlight both cushion home zones so the visitor understands what to do. Do not move the actual cushions automatically.
- When both cushions are returned to their own home zones, snap both exactly into place. If the reward has not yet been claimed during this page visit, play the Giving Heart sequence once, then hold its final frame and show **“Thank you!”**.
- Keep the navigation guard active until the Giving Heart sequence has finished and the thank-you moment has been presented. Then unlock internal Previous/Next navigation.
- The heart is visually offered toward the visitor by the Giving Heart frames. Do not add a second floating heart over the heart already shown in the character frames.
- The reward is one-time per page visit. If the visitor makes a mess again after receiving it, NSC Girl may react with the Upset state again; restoring the cushions must not replay or duplicate the reward.
- Reset the mini-game to the initial clean state on a fresh entry to Page 03. Do not persist displaced cushion positions across page visits.

## 5. Exact visitor-facing copy

| Situation | Copy |
|---|---|
| First cushion is displaced | “Don’t mess up our place!” |
| Visitor requests Previous/Next while messy | “Wait! Please put the pillows back before you leave!” |
| Both cushions restored and reward is presented | “Thank you!” |

Use English exactly as above. No voice-over is required for NSC Girl. The only audio interaction on this page is the guitar string.

## 6. Navigation guard

- Intercept all in-app navigation controls that move to the previous or next page/section while either cushion is displaced.
- This includes visible Previous/Next controls and any same-site page/section controls wired to the same navigation system.
- If the scene is clean, navigation works normally.
- If the scene is messy, prevent the requested in-app navigation, keep the visitor on Page 03, show the warning copy, and preserve the displaced cushion positions.
- Do not trap browser history or attempt to override browser security behavior. A native before-unload confirmation may be considered for refresh/closing the tab, but do not depend on it for the in-app Previous/Next rule.
- Do not change Page 01 or Page 02 navigation logic except for the minimum shared hook needed to protect Page 03's own Previous/Next requests.

## 7. Guitar interaction

- The floral guitar remains part of the approved background composition; use a transparent semantic hit area anchored to the background image/container.
- On direct click/tap/keyboard activation, play `nsc_guitar_single_string_pluck.mp3` once.
- No autoplay, no chord, no melody, and no repeated looping.
- Use a short 180–250ms debounce/cooldown to prevent accidental rapid retriggers.
- Add a subtle pressed-state tilt (about 1–2 degrees) and return to its original visual position. Do not move the guitar in the layout.
- Accessible label: `Play one guitar string`.

## 8. Lamp interaction

- The pendant lamp remains baked into the approved background artwork.
- Default visual state is ON because the background artwork already shows the warm bulb lit.
- Add an invisible accessible hit area anchored to the background container.
- ON: preserve the warm bulb and show a restrained amber radial glow.
- OFF: fade the glow out and dim only the bulb glass region with a translucent warm-dark overlay. Keep the metal shade and surrounding artwork unchanged.
- Transition duration: approximately 220ms ease.
- No sound and no movement of the lamp.
- Accessible label: `Toggle the hanging lamp`.

## 9. Responsive layout

- Desktop: preserve the approved 16:9 stage composition and use normalized/background-relative placement for hit areas.
- Mobile: create a dedicated responsive composition. Do not simply shrink the full desktop canvas to phone width.
- Keep sofa, character, and pillows legible and large enough to manipulate with a thumb.
- Re-map the lamp and guitar hit areas to their actual visual positions in the mobile composition.
- Preserve the title and description-note legibility; reflow/reposition them only as needed without duplicating their artwork.
- Minimum touch target for lamp/guitar hotspots: 44×44 CSS px, while keeping their active hit area aligned to the illustrated object.
- Test at 390×844 and a desktop viewport of 1440×900 or larger.

## 10. Motion, audio, and performance

- Preload and decode the 8 Upset and 6 Giving Heart WebP frames before they are needed.
- Use `requestAnimationFrame` with accumulated frame durations; do not use a tight `setInterval` loop.
- Upset sequence: 8 frames × 140ms (one-shot; about 1.12s).
- Giving Heart sequence: 6 frames × 120ms (one-shot; about 0.72s), then hold the final offered-heart pose.
- The available frame sequences are authored keyframes, not native 30/60fps rig animation. Do not claim a higher source FPS or invent interpolated frames that create ghosting.
- Idle can use a very subtle CSS breathing motion only; keep it restrained and disable it for `prefers-reduced-motion`.
- Respect `prefers-reduced-motion`: use immediate state changes or very short fades instead of throw momentum and long character sequences.
- Play guitar audio only after a direct user gesture. Preload the audio asset once; handle rejected playback gracefully.
- Avoid repeated image decoding during interaction and avoid unnecessary heavy physics dependencies.

## 11. Acceptance checklist

- [ ] Page 03 matches the approved scrapbook look and contains no duplicated title/note/lamp/guitar artwork.
- [ ] The sofa is a single independent layer; no duplicate static sofa remains baked behind it.
- [ ] Both cushions can be moved with mouse, touch, pen, and keyboard.
- [ ] A cushion dropped away from its own home zone remains displaced.
- [ ] The first displacement triggers the Upset sequence once and displays “Don’t mess up our place!”.
- [ ] Previous/Next in-app navigation is blocked whenever one or both cushions are displaced.
- [ ] The blocked-navigation message is shown exactly and the home zones are highlighted.
- [ ] Returning each cushion to its own home zone snaps it back accurately.
- [ ] After both return, Giving Heart plays once, the character offers the heart, and “Thank you!” appears.
- [ ] The heart is not duplicated by overlaying the standalone heart asset.
- [ ] The reward is not repeated during the same page visit.
- [ ] Guitar click plays one string pluck only after user activation.
- [ ] Lamp toggles ON/OFF glow without moving or duplicating the lamp.
- [ ] Mobile scrolling remains normal outside the cushion drag surfaces.
- [ ] Focus, keyboard operation, reduced-motion behavior, and touch targets are verified.
- [ ] No changes or regressions occur on Page 01 (Hero) or Page 02 (Welcome).

## 12. Integration preflight issues to resolve before final implementation prompt

1. The current `page03_layout_manifest.json` in the Background & Layout ZIP refers to character-state paths under `nsc_page03_final_character_states/`, but the actual files in that ZIP are under `background-layout/character-states/`. The consolidated handoff manifest must use the actual packaged paths.
2. There are two sets of static character states: 270×440 in the Background & Layout ZIP and 512×512 in the Character Animation ZIP. For smooth state changes, use the 512×512 states from the Character Animation pack together with its 512×512 WebP frames and one fixed square wrapper/anchor. Do not switch between the 270×440 copies and 512×512 frames at runtime.
3. The current clean-plate background image visibly contains a large dark retouch rectangle in the center where the sofa/character were removed. It must be repaired or proven fully hidden in the actual layered composition, including through gaps in the pallet sofa, before the background is considered production-ready. The current flattened preview alone does not verify the clean-plate layering.
4. The Background & Layout preview is a placement reference, not the runtime scene. The app must compose the independent layers rather than use the preview as the flattened page image.
5. The standalone heart is already visible within the character state/animation images; do not overlay it on those states.

---

**Implementation should begin only after the integration preflight items above are resolved in the consolidated asset package.**
