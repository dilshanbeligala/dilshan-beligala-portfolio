# Alpine Porcelain

The portfolio uses one light theme, independent of device theme preference. Engineering uses ocean blue, hiking uses forest green, and both use the same porcelain canvas and navy typography.

| Role | Token | Value |
| --- | --- | --- |
| Canvas | `--palette-porcelain` | #F8F7F4 |
| Cards | `--palette-white` | #FFFFFF |
| Text | `--palette-navy` | #162632 |
| Engineering | `--palette-ocean` | #197992 |
| Hiking | `--palette-forest` | #41634F |
| Decoration | `--palette-sage` | #A9B6A0 |
| Dividers | `--palette-stone` | #D9D2C5 |
| Muted text on canvas | `--palette-muted` | #64716F |

## Usage

Use semantic color tokens in component CSS rather than literal palette values. For example, use `--foreground-accent` for links, `--primary` / `--primary-ink` for filled buttons, `--border-control` for control boundaries, and `--focus-ring` for keyboard focus. Darker companion inks support contrast on tinted surfaces. Sage and stone are intentionally limited to decoration and dividers.

When hiking content is ready, apply `data-journey="hiking"` to that section or page wrapper. It switches accents, actions, selection, and focus to forest green without changing the neutral surfaces. The current navigation remains intact until actual hiking content is published.

The hologram is an independent dark visual with its original colors. Do not replace the scoped `.hologram-visual` variables or the dark renderer palette. The photographic character, signature assets, loader timing, and motion behavior are likewise unchanged. The walking chapter and loader inherit the shared canvas.

## Verification

Run `npm test` for the contrast and theme contract tests, plus the existing application tests. Before merging, verify the Vercel preview on desktop and mobile: check the home and About pages, signature loader, character transition, hologram, active navigation, article filters, focus visibility, and reduced-motion behavior.
