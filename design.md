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
- Purple is the primary action color, blue identifies links and information, magenta highlights secondary emphasis and errors, and yellow supports focus and warnings. Brand colors can also distinguish adjacent actions. Use the exact brand values above for saturated accents.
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
- Never use eyebrow, kicker, or overline text above headings. Lead with a clear heading; place necessary context in the heading or supporting text.
- Do not display breadcrumbs in the site interface.

## Practical UI Rules

- Align page-level headings and content to the shared left edge. Keep reading widths comfortable and retain the page gutter on mobile.
- Prefer simple fills, borders, and spacing before adding shadows or decorative effects.
- Use the shared dark surface and text tokens for neutral UI. Keep white for text, illustrations, or document pages only when the content itself requires it.
- Use rounded corners intentionally, but avoid overly soft or inflated component shapes unless the existing site already does that.
- Use buttons for operations that change state or submit data, and links for navigation. Purple marks a primary operation; blue identifies links. Keep visual button examples separate from navigation examples.
- When multiple actions appear together, use brand colors to distinguish them while keeping their labels, contrast, and interaction states clear.
- Within a badge family, keep shape, height, type, and border weight consistent. Distinguish read-only metadata, fixed navigation links, content-driven links, and selectable filters through semantics, fill, outline, and interaction states.
- For content-driven links such as related topics and resources, use light ink (`#f7f2fa`) on the dark panel with a blue outline. On hover and keyboard focus, tint the panel blue and keep the text light; use the yellow focus ring for keyboard focus.
- Never use characters, symbols, emoji, or CSS-drawn glyphs in place of icons, including arrows. Choose a proper icon from [Iconify](https://icon-sets.iconify.design/) and keep its set, size, and stroke weight consistent with nearby icons.
- Do not hand-write, paste, or AI-generate SVG files or markup for icons. SVG output rendered by Iconify is allowed; use the Iconify MCP server to find and inspect icons before implementation.
- Icons should feel optional and additive. Place an icon to the left of a button or link label, and choose an icon that describes the action or destination. Keep visible text labels where they help people understand an action, and give icon-only controls an accessible name.
- Avoid decorative section labels that repeat what the heading already says.
- Omit labels when the content already makes its meaning clear; for example, show a book title and author without a “Source book” label.
- Keep story heroes compact: place the cover beside the title, group source and reading actions nearby, and leave room for the story text near the top of the viewport. Put read aloud in a labeled button with play, pause, and resume states.
- Before handing off any UI work, check the page once for unintended extra spacing or crowding, especially around headings, section starts, and card grids.
- If a component places image and text together, check their alignment explicitly and make sure the text block aligns intentionally with the image rather than drifting vertically.
- Mockups should be implementation-oriented: they should resemble something that can plausibly ship in the current site.

## For Future System Work

- When proposing multiple UI options, vary structure and density first, not the entire visual language.
- Reuse this file as the baseline for future tokens, component states, and reusable patterns.
