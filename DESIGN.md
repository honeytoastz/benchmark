---
version: alpha
name: NotebookSPEC Laptop Benchmark
description: English laptop benchmark exploration with neutral dark surfaces and restrained data motion.
colors:
  background: "#080808"
  surface: "#141414"
  text: "#F0F0F0"
  muted: "#A3A7AD"
  border: "#303234"
  accent: "#9AD4E0"
  baseline: "#18313D"
typography:
  sans:
    fontFamily: "Segoe UI Variable Display, Segoe UI, sans-serif"
  mono:
    fontFamily: "Consolas, monospace"
rounded:
  DEFAULT: "15px"
  control: "7px"
  showcase: "20px"
spacing:
  desktop-page-padding: "36px"
  phone-page-padding: "12px"
  sidebar-gap: "38px"
components:
  sidebar:
    width: "160px"
  mobile-sidebar:
    width: "104px"
  mobile-table-label:
    width: "110px"
  touch-control:
    minHeight: "44px"
---

# NotebookSPEC Dark Studio Demo

## Overview

This contract applies only to `benchmark-agentvet-demo.html`. The original
`index.html`, earlier demos, unrelated projects and data exports retain their
existing contracts. This is a reviewable standalone demo, not a production deploy.

Reference: AgentVet by Taras Migulko on Dribbble, shot 27424053. Adopt the neutral
surfaces and typographic hierarchy; preserve NotebookSPEC's benchmark workflows.
The audience is the Thai laptop market, with English-only interface text as
requested. Desktop screen recording and phone viewing both matter.

The page's inline CSS is the canonical runtime token owner. The
`.app[data-theme]` block following the Study 02 comment maps the colors above to
`--bg`, `--surface`, `--text`, `--muted`, `--line`, `--accent`, and `--radius`.
The interaction block owns the baseline and mobile table-label variants.
This file documents those tokens; it does not generate another token system.

## Colors

Keep the backdrop neutral. Use cyan for data emphasis, focus and baseline
selection. Distinguish selection with explicit text and pressed state as well
as color. Four quiet stat-panel tints identify the four existing metric roles.

## Typography

Use installed system fonts and Consolas for numbers. Show measured scores
immediately; do not count through invented intermediate numerical results.
No emoji, Thai UI strings, promotional slogans or external font dependency.

## Layout

Use the same left sidebar in every section. At 650px and below it remains
104px wide. Content retains its own scrollable table regions. A table's sizing
must not clip the other sections. On phones sticky model columns are 110px so
they leave space for scores. Large comparison tables use the modal's independent
horizontal and vertical scrolling surface.

## Elevation & Depth

Use subdued surfaces and borders; reserve prominent shadow and backdrop blur
for the comparison modal. Avoid hover-dependent access to data.

## Shapes

Use the existing 7px controls, 15px panels, and 20px showcase. Preserve stable
control dimensions and visible focus outlines.

## Components

- Brand and search filters remain outside regenerated result panels.
- Database selects use native platform popups. Native popup geometry is accepted.
- Preserve focus and internal table scroll when repainting results.
- Database baseline is chosen explicitly, never assigned from ranking. A new
  baseline requires a positive score for the active test. Keep it across brand,
  search, component, power, test and page changes, even outside filtered results.
  Clicking its Baseline button again clears it; unavailable relative scores use —.
- Render the baseline once at the top of each paginated database table. Pin its
  cells beneath the measured sticky header; recalculate after header resizing.
- The Landing carousel shuffles all embedded configurations without repeats
  within a round. Keep bounded navigation history and preserve Pause controls.
- Production uses index.html with 72 configurations from benchmark-source.csv.
  Missing scores display empty cells, not zero or a dash. Preserve dual thermal
  readings as text and exclude them from numeric ranking. All source metrics,
  including four Cinebench R26 columns, remain available.
- Embedded photos cover 60 configurations; 12 new model/year pairs from the
  supplied CSV have explicit unavailable-photo states. Keep source credits.
- Photos represent product families; regional colors and specifications can vary.
- Compare selection is restricted to Compare, with 2–6 configurations per popup.
- Native `<dialog>.showModal()` owns modal focus containment, background inertness
  and Escape handling; application code owns animation and trigger restoration.
- Jump controls navigate the grouped comparison table; they do not hide metrics.
- Missing values remain `—`; units and result direction remain explicit.

## Motion

Section entrance: 200ms, 8px vertical travel, only when the route changes.
Score bar transition: 300ms; skip it during search typing. Database baseline
feedback: 420ms background fade. Selection feedback: 150ms.
Existing carousel and modal controls remain. Respect Reduced Motion in CSS
and JavaScript. Keep data and controls usable without animation.

## Verification

Run `benchmark-interactive-demo.test.cjs` with `BENCHMARK_DEMO_FILE` set to
`benchmark-agentvet-demo.html`, then rerun without the variable for the sibling.
Browser testing is separate evidence. Do not claim that DOM-stub checks prove
layout, native keyboard behavior, physical touch or cross-browser compliance.
