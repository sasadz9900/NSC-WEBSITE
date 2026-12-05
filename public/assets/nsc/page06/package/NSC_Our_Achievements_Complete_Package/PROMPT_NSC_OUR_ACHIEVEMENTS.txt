# Antigravity Prompt — Build the Final NSC “Our Achievements” Section

Implement the final **Our Achievements** section at the bottom of the existing NSC website using the assets in this package.

## 1. Inspect before changing anything
- Inspect the existing project structure, framework, components, styling conventions, and current page section order.
- Append this as the final website section, after the existing NSC sections.
- Reuse the existing stack and dependencies. Do not introduce unnecessary libraries.
- Do not redesign or modify any existing section, mascot, floating navigation, NSC logo, Join Us element, or page interactions.

## 2. Use the supplied assets — do not recreate them
The package includes:
- `assets/certificates/` — exactly 10 original certificate PNGs.
- `assets/awards/` — exactly 11 individual award/trophy PNGs, including the corrected purple Arabic recognition plaque and the corrected University Trail trophy.
- `assets/medals/single_gold_medal_green_white_red_ribbon.png` — the reusable medal cutout. Use this same asset five times so all five medals are identical.
- `preview/NSC_Our_Achievements_Final_Trophies_Replaced.png` — the final visual reference.
- `source_photos/` — original user-supplied photos for the two updated trophies and medal.

Use the PNG assets directly. Do not use image generation, redraw certificates, rewrite any text, recreate logos, or substitute generic trophy graphics. Preserve all Arabic, French, and English wording, seals, dates, logos, and signatures.

## 3. Section identity and copy
Main heading: **OUR ACHIEVEMENTS**
Subtitle: **Every achievement tells a story.**

Show three clear count labels:
- **10 CERTIFICATES**
- **5 MEDALS**
- **11 AWARDS**

Keep these counts exact. The 11 awards are the 11 distinct trophy/award assets; the five medals are counted separately.

## 4. Required layout
Follow the visual structure of the supplied final preview:

### Certificates — centered area
- Place the 10 certificates in the middle of the section.
- Use exactly two rows, five certificates per row on desktop.
- Keep each certificate landscape and preserve its aspect ratio.
- Place each in a refined vintage frame with subtle paper or pin details.
- Keep consistent gutters and visual sizing.
- Do not crop certificate content or apply filters that reduce legibility.
- Clicking a certificate opens a larger view/lightbox of that exact original image.

### Awards — one continuous shelf
- Place all 11 trophy/award objects on **one single long wooden shelf** across the lower part of the section.
- Arrange them in one horizontal display row on desktop.
- Make every trophy visibly rest on the shelf surface: align its base to one shared shelf baseline, add a subtle contact shadow directly beneath each base, and never let an item appear to float.
- Preserve each item's proportions with `object-fit: contain`; do not stretch or crop.
- Use the supplied purple Arabic plaque as award 03.
- Use the supplied University Trail trophy as award 11 at the far right.
- Keep all 11 items visible without overlap on wide screens. On narrow screens, allow the shelf row to scroll horizontally rather than wrapping into multiple shelves.

### Medals — five identical pieces
- Display exactly five copies of the supplied medal asset in a small central medal rack/holder integrated with the long shelf display.
- Use evenly spaced medals and matching sizes.
- Keep the red-white-green ribbon visible.
- Make the medal rack feel physically attached to the shelf or its display support; avoid floating ribbons or medals.

## 5. Visual direction
Match the current NSC scrapbook identity:
- Deep forest-green textured background.
- Torn parchment title panel and small paper labels.
- Warm wooden shelf with visible wood grain.
- Soft amber lighting and gentle warm shadows.
- Botanical leaves and small pink hibiscus accents in the corners.
- Handcrafted scrapbook details, but keep certificates and awards as the visual focus.

Use the supplied preview as a composition and styling reference only. Do not place the complete preview image as a flattened background or use it instead of the individual assets; the page must be built from the actual individual PNG files.

## 6. Interaction and accessibility
- Certificate and award items should be keyboard-accessible and have descriptive alt text.
- Add a restrained hover lift or highlight, not a large animation.
- Provide an accessible lightbox/modal for enlarged certificates and, optionally, trophies.
- Close the lightbox with Escape and provide a visible close control.
- Respect `prefers-reduced-motion`.
- Hide purely decorative items from screen readers when appropriate.

## 7. Responsive behavior
- Desktop: centered 5-by-2 certificate grid; all awards on a single full-width shelf.
- Tablet: reduce certificate columns if necessary while keeping the 10 originals in two logical rows where space allows.
- Mobile: certificates become a compact grid; awards and medal display remain one horizontal shelf row with controlled horizontal scrolling.
- Prevent horizontal overflow on the overall page.
- Keep headings and count labels readable.

## 8. Performance and quality checks
- Use local asset paths from this package.
- Lazy-load below-the-fold images where appropriate.
- Avoid layout shift by reserving image dimensions/aspect ratios.
- Verify all 10 certificates, all 11 awards, and exactly five medals load.
- Verify the third award is the purple Arabic recognition plaque and the final award is the University Trail trophy.
- Verify every award base touches the shelf baseline.
- Test the section on desktop and mobile.
- Run the project's existing type-check, lint, and build commands if available.

## Final requirement
The result should look like the supplied NSC scrapbook achievement-wall reference, while remaining a real, responsive, interactive website section built from the individual original assets. Only add this final section and the minimal code required for it; preserve the rest of the website exactly as it is.
