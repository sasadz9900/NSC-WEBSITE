# NSC Page 03 — Lamp Interaction Pack v1.0

## Decision
The pendant lamp is already part of the approved `Logo-Free Cozy Sofa Scrapbook(1).png` background. Keep it baked into that artwork. Do not add a second lamp PNG and do not redraw or crop the lamp.

## Interaction
- One click/tap toggles the lamp between ON and OFF.
- The lamp itself does not move, swing, or change position.
- ON: retain the warm illuminated bulb and add a restrained amber radial glow.
- OFF: fade the glow out and dim only the bulb-glass area with a translucent warm-dark overlay. Preserve the metal shade and all surrounding artwork.
- Transition: 220ms ease.
- No sound.
- Add an accessible button/hotspot with `aria-label="Toggle the hanging lamp"` and visible keyboard focus.

## Desktop reference geometry
Source image: 1671 × 941.
Approximate interactive hotspot relative to the full background:
- left: 52.5%
- top: 2%
- width: 12.5%
- height: 31%

The hotspot must be anchored to the background image element/container, not the viewport. Tune against the actual rendered background and mobile composition; do not blindly reuse desktop pixels.

## Important implementation notes
- The background artwork already contains the lamp in its ON state. Do not place another lamp over it.
- Use a small overlay confined to the bulb and light spill to simulate OFF; never darken the whole scene.
- Respect `prefers-reduced-motion`.
- Keep the lamp interaction independent from the sofa, pillows, guitar, and NSC Girl state machine.
