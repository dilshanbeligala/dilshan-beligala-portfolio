# Personalized 3D character — preview

This additive feature is independent of the existing hologram. No hologram source, assets, styles, settings, or hero content are changed. The miniature does not initialize while the hero is visible, and its canvas is hidden when scrolling back to the hero. It shares no renderer, camera, model, or animation state with the hologram.

## Character asset

`public/models/dilshan-character.glb` is an original stylized approximation based on the owner's existing public front-facing portrait. It contains a textured 3D head, dark swept hair, curved cobalt visor, black leather jacket with piping, white shirt, cargo trousers and blue high-tops; a 16-joint skeletal rig with weighted sleeve/trouser meshes; and seven original in-place clips: Idle, Walk, Wave, Point, Think, Type and Read. The portrait is processed locally; no external avatar services are used.

The source is `tools/digital-twin/build_character.py`. Rebuild with Blender 4.3 from the repository root:
```sh
blender -b -t 4 --python tools/digital-twin/build_character.py
```
Optional environment variables: TWIN_PORTRAIT (local image path) and TWIN_RENDER (local PNG inspection render). The model does not depend on the source photograph at runtime.

## Preview and rollout

Vercel preview deployments enable the character automatically unless DIGITAL_TWIN_ENABLED=false. Production stays off unless DIGITAL_TWIN_ENABLED=true is explicitly set at build time and redeployed. The server checks the GLB exists and is under 5 MiB. No new dependency.

The homepage uses a single separate canvas, section-based scroll poses, rectangular DOM occlusion, and clipped entry/exit. The canvas never receives pointer input. The pause button persists its preference; reduced motion, forced colors, data saver and GPU errors disable it. Narrow screens may hide most of the character when content occupies the viewport. The character does not run on the existing hero.

## Review and limitations

This is a personalized prototype for review, not a final artist-grade facial reconstruction. A single frontal photo does not establish a side or rear likeness. The remaining 27 clips, facial/finger controls, prop meshes, exact foot contacts, authored stairs/portals and dedicated scene transitions are not complete. Current clip gestures and masking are approximations. Do not enable in production until the owner approves the appearance and the preview has been tested on desktop and mobile, including reverse scrolling, keyboard navigation, article expansion, reduced motion and performance alongside the existing hologram.

Run `node --test tools/digital-twin/*.test.mjs` with Node 24 to check the asset and pure choreography logic. The normal repository CI should also pass.

## Scroll and gait revision

Native scrolling controls a continuous route through measured section anchors after the hero. The model travels between the two margins with a damped response. Walk is sampled by horizontal distance (1.12 model units per stride) and blended with idle and one-shot gestures. The Blender walk cycle uses two-link leg geometry to hold ankle height during stance. A soft sprite provides the contact shadow. Fast jumps, turns, and partial blends can still cause foot slip. The silhouette can disappear behind dense content. Review on real screens before release.

The preview adds a dedicated, skippable 380dvh chapter after the hero. Its entrance, horizontal technology names and four ascending platforms are driven by a single normalized scroll position. No wheel or touch events are intercepted. Platform elevation is interpolated at the root, so individual shoe contacts on stairs still need refinement. A visitor can bypass this chapter via Skip to About. Pause, reduced motion and initialization failure collapse the chapter.
