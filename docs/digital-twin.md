# Alpine Explorer character

The opening pose uses explorer-lean.webp. The scroll chapter uses explorer-turn.webp for the front, pivot and planted profile, and explorer-walk.webp for eight walking poses. The transparent WebP assets live in public/character and decode directly into the canvas. The hero hologram is independent.

The frame table in src/lib/digital-twin/choreography.ts records each crop, hip anchor and sole. The walk atlas has two rows of four 360 × 600 cells. The renderer mirrors the gait after braking and rotating through the front. The spring follows native scroll and caps cadence at 90 steps per minute. The planted sole stays on a level baseline as the body rises slightly during passing. This is a photographic 2D sequence with approximate foot contact.

Set DIGITAL_TWIN_ENABLED=false at build time to omit the character. Reduced motion, forced colors, data saver and atlas load errors skip the walking chapter. Test with Node 24 using node --test tools/digital-twin/*.test.mjs. Review the opening pose, reverse scroll, idle, exit and anchor navigation on desktop and touch screens.
