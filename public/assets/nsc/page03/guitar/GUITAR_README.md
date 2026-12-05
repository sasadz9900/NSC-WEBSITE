# NSC Page 03 — Guitar Interaction Assets (v1.0)

## Files
- `nsc_guitar_floral_cutout.png` — isolated transparent cutout of the floral guitar from the approved The Sofa reference. The attached flowers and vines are intentionally retained as part of this decorative guitar object.
- `nsc_guitar_single_string_pluck.wav` — 1.55-second stereo 44.1 kHz / 16-bit audio asset. It is a single high-E string pluck with a light acoustic-body resonance and a short room tail.
- `nsc_guitar_single_string_pluck.mp3` — 192 kbps web-friendly copy.
- `nsc_guitar_floral_preview.jpg` — checkerboard preview of the transparent cutout.
- `asset-manifest.json` — dimensions, alpha audit, audio metadata and SHA-256 checksums.

## Interaction guidance
- Make the guitar illustration a semantic button with an accessible label such as `Play one guitar string`.
- Play the sound only after a real click/tap. Do not autoplay.
- Preload the audio once; reuse the decoded audio buffer or HTMLAudioElement.
- A short 180–250 ms cooldown may prevent accidental rapid repeat playback.
- Use a subtle 1–2 degree CSS tilt on press, then return to rest. Keep its layout position fixed.
- On mobile, preserve normal page scrolling when the visitor is not tapping the guitar.

## Important
The sound is a generated single-string pluck, not a recording of a specific physical guitar. It is designed to feel like one clean plucked string rather than a chord or melody.
