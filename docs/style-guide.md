# Beemo Frontend Style Guide

Status: draft for human review, frontend design step F1.

## Product and visual direction

Beemo is a Chrome-based AI IDE with a built-in review crew. The interface should feel like a focused coding workspace: clear editor surfaces, a compact navigation rail, and a persistent crew activity area. Use bee references sparingly through a small hex mark or a handoff motif. Avoid mascot-like bots, generic gradients, and decorative elements without a product meaning.

Phase 1 screens use the same visual language while keeping their purposes distinct:

- **Landing:** explain Beemo in one sentence, show the checks it covers, state the local-only limits, and make the report viewer the primary action.
- **Viewer:** show run summary, Checked, Not checked, then findings. Keep evidence and repro commands easy to scan.
- **Demo:** keep a permanent "Demo with sample data" banner and visible playback controls.
- **Crew:** explain each active agent's role and show later agents as coming.
- **Install:** give only steps supported by the actual Phase 1 setup and connector configuration.

## Color tokens

Use navy for structure and primary text. Keep status meaning in both a label and a glyph. Agent identity colors describe roles; finding severity colors describe findings. Do not use a green completion mark or a score.

| Token | Light value | Dark value | Use |
| --- | --- | --- | --- |
| Canvas | `#F5F7FA` | `#0B1F3A` | Page background |
| Surface | `#FFFFFF` | `#122B4B` | Panels, inputs, and cards |
| Primary text | `#0B1F3A` | `#F5F7FA` | Headings and body copy |
| Secondary text | `#475569` | `#C2CBD8` | Supporting labels and metadata |
| Link / low severity | `#2563EB` | `#8FB1FF` | Links, focus accents, low-severity label |
| Teal accent | `#0F9D8A` | `#56D9C6` | Crew mark, handoff lines, small icons |
| Teal text | `#08796E` | `#56D9C6` | Teal labels |
| Purple | `#7C3AED` | `#C2A2FF` | API agent identity and labels |
| Amber / high | `#9A4C00` | `#FFC36B` | High-severity label and caution accents |
| Medium severity | `#705700` | `#FFE066` | Medium-severity label |
| Critical severity | `#B42318` | `#FF928A` | Critical-severity label |
| Divider | `#D7DEE8` | `#344B67` | Panel edges and separators |

The starting amber `#D97706` measures 2.97:1 against the light canvas, so use `#9A4C00` for meaningful light-theme marks and text. The starting teal `#0F9D8A` measures 3.15:1 against the light canvas, so keep it to non-text icons and strokes there. Use the dedicated teal text token for labels. Text must meet 4.5:1 contrast; meaningful non-text marks must meet 3:1.

### Contrast check

Ratios below were calculated locally with the WCAG relative-luminance formula. Each foreground token is checked against both backgrounds available in its theme. Text pairs meet the 4.5:1 AA target. Focus rings meet the 3:1 non-text target.

| Light foreground | On canvas `#F5F7FA` | On surface `#FFFFFF` |
| --- | ---: | ---: |
| Primary `#0B1F3A` | 15.39:1 | 16.52:1 |
| Secondary `#475569` | 7.06:1 | 7.58:1 |
| Link / low `#2563EB` | 4.82:1 | 5.17:1 |
| Teal `#08796E` | 4.93:1 | 5.29:1 |
| Purple `#7C3AED` | 5.31:1 | 5.70:1 |
| Amber / high `#9A4C00` | 5.74:1 | 6.16:1 |
| Medium `#705700` | 6.41:1 | 6.88:1 |
| Critical `#B42318` | 6.13:1 | 6.57:1 |

| Dark foreground | On canvas `#0B1F3A` | On surface `#122B4B` |
| --- | ---: | ---: |
| Primary `#F5F7FA` | 15.39:1 | 13.29:1 |
| Secondary `#C2CBD8` | 10.09:1 | 8.71:1 |
| Link / low `#8FB1FF` | 7.79:1 | 6.72:1 |
| Teal `#56D9C6` | 9.55:1 | 8.24:1 |
| Purple `#C2A2FF` | 7.79:1 | 6.73:1 |
| Amber / high `#FFC36B` | 10.44:1 | 9.01:1 |
| Medium `#FFE066` | 12.67:1 | 10.94:1 |
| Critical `#FF928A` | 7.65:1 | 6.61:1 |

Focus ring: light `#2563EB` on `#FFFFFF`, 5.17:1; dark `#8FB1FF` on `#122B4B`, 6.72:1. Teal icon/stroke: `#0F9D8A` on light canvas, 3.15:1.

## Typography

Use local fonts only. UI stack: `Inter, "Segoe UI", system-ui, sans-serif`. Code, file paths, and repro commands use `"Cascadia Code", Consolas, monospace`. Keep the same scale on every route.

| Token | Size | Line height | Use |
| --- | ---: | ---: | --- |
| `xs` | 12px | 16px | Compact metadata |
| `sm` | 14px | 20px | Supporting text and controls |
| `base` | 16px | 24px | Body copy |
| `lg` | 20px | 28px | Panel headings |
| `xl` | 24px | 32px | Section headings |
| `2xl` | 32px | 40px | Page title |
| `3xl` | 40px | 48px | Landing headline |
| `4xl` | 48px | 56px | Wide-screen landing headline only |

Use regular weight for body text, medium for labels, and semibold for headings. Keep evidence excerpts at 14px or larger and allow long paths and commands to wrap or scroll within their own region.

## Spacing, shape, and layout

Use a 4px spacing base: `4, 8, 12, 16, 24, 32, 48, 64px`. Use 6px for compact controls, 10px for cards and inputs, 14px for larger panels, and pill radius only for short status labels. Prefer thin borders and restrained shadows over stacked card grids.

Build mobile-first. On narrow screens, stack the workspace and crew activity vertically, keep controls reachable, and let report evidence wrap. At wider sizes, reserve a narrow left navigation rail and a right activity rail around the main editor or report content. Keep one clear primary action per screen.

## Crew visuals and status

Use small hand-written line SVGs with distinct role shapes:

- **super-bot:** a central node with two short orbit points, representing coordination.
- **security:** a magnifying lens over a code bracket, representing inspection.
- **api:** a branching route with three labeled endpoints, representing route review.

Give super-bot teal, security blue, and api purple role accents. Keep these accents separate from severity colors. Connect the coordinator to each specialist with labeled handoffs. The labels remain visible when the canvas is printed or color is unavailable.

Map contract states to plain labels and a glyph: `idle` = "Idle"; `working` = "Working"; `done` = "Finished"; `failed` = "Failed"; `not_checked` = "Not checked". "Finished" means the assigned work ended; it does not mean every check ran or that no findings exist. Pair every state color with text and an icon.

## Motion and themes

Use brief 120-180ms transitions for focus, selection, and panel changes. Agent state changes may use one short highlight. Avoid continuous pulsing, parallax, and motion that draws attention away from findings. Under `prefers-reduced-motion: reduce`, remove animation and show state changes immediately.

Default to the operating system color preference and provide a visible theme control. Keep all tokens local to the app; use no remote fonts, scripts, or images.

## Accessibility and anti-slop checklist

- Use semantic headings, labeled controls, keyboard access, and a visible focus ring.
- Pair every state or severity color with a text label and a distinct glyph.
- Announce demo feed updates through a polite live region; include pause controls.
- Keep reduced-motion behavior equivalent in information and controls.
- Use the checked/unchecked language from the report contract, and place both sections before findings.
- Keep sample data visibly labeled wherever it appears.
- Set a deliberate local font stack, type scale, spacing scale, and shape system.
- Use no generic gradients, repeated identical card grids, or decoration without a product meaning.
- Give each screen one clear primary action and include empty, loading, and error states.
- Keep report text plain and readable, including paths, excerpts, and repro commands.
