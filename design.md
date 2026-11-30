# Otibeguni Design Reference

This file is the default visual reference for new mockups, UI explorations, and design-system work in this repo.

## Brand Colors

- `Otibeguni Blue`: `#01abf2`
- `Otibeguni Yellow`: `#ffe306`
- `Otibeguni Magenta`: `#fb2398`
- `Otibeguni Purple`: `#7811a7`

## Dark Theme

- Every site page and shared component uses dark mode by default. The page canvas is black (`#000000`), not charcoal or gray.
- Use near-black purple-tinted surfaces (`#100a15` and `#1b1022`) only to distinguish controls, cards, and elevated content from the black canvas.
- Use light text (`#f7f2fa`) and muted lavender text (`#d0bed7`) for readable hierarchy. Dividers use `#49354f`.
- Purple is the primary action color, blue identifies links and information, magenta highlights secondary emphasis and errors, and yellow marks focus and warnings. Use the exact brand values above for saturated accents.
- Add new colors only when they convey a distinct semantic state that the brand palette cannot express. Do not use arbitrary framework palette colors as decoration.
- Keep the same layout, spacing, typography, and content when applying the dark theme. Recheck contrast for text, controls, images, overlays, hover, and focus states.
- Interactive maps keep their original light map tiles and map controls. Their surrounding page and detail panels use the dark theme.

## Core Guidelines

- Design for dark mode throughout the site.
- Default page background is black. Components may use the near-black surfaces above when separation is needed.
- Do not use gradients on default site surfaces. Image vignettes and user-selected reading paper styles may use them when needed for legibility.
- Prefer flat design over layered, glossy, glassy, or skeuomorphic treatments.
- Stick to the brand colors for accents, emphasis, and interactive states.
- Keep components visually consistent with the rest of the site rather than inventing a separate visual language for one-off mockups.
- Do not add eyebrow, kicker, or overline text by default. Use straightforward headings unless the existing page pattern already requires a small label.

## Practical UI Rules

- Prefer simple fills, borders, and spacing before adding shadows or decorative effects.
- Use the shared dark surface and text tokens for neutral UI. Keep white for text, illustrations, or document pages only when the content itself requires it.
- Use rounded corners intentionally, but avoid overly soft or inflated component shapes unless the existing site already does that.
- Icons should feel optional and additive. Components should still read clearly if icons are removed.
- Avoid decorative section labels that repeat what the heading already says.
- Before handing off any UI work, check the page once for unintended extra spacing or crowding, especially around breadcrumbs, headings, section starts, and card grids.
- If a component places image and text together, check their alignment explicitly and make sure the text block aligns intentionally with the image rather than drifting vertically.
- Mockups should be implementation-oriented: they should resemble something that can plausibly ship in the current site.

## For Future System Work

- When proposing multiple UI options, vary structure and density first, not the entire visual language.
- Reuse this file as the baseline for future tokens, component states, and reusable patterns.
