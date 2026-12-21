# Digital twin — development foundation

The existing site already uses Three.js 0.187, React Three Fiber 9.8, Motion, Next.js and React. No new dependencies are introduced. Existing portrait, article filtering, testimonials, projects, theme, accessibility and navigation remain untouched.

The homepage gate is intentionally closed until an approved rigged model is available and DIGITAL_TWIN_ENABLED=true is set for the deployment build. The model must be self-contained at public/models/dilshan-character.glb, with skinned geometry and in-place Idle and Walk animations (exact clip names). Optional clips Wave, Point, Think, Type and Read are recognized. The rig, textures, clips and character likeness must be verified before this can be enabled. Do not substitute a generic avatar. The existing 400×400 single-view facial portrait reconstruction is a limited 2.5D relief and cannot establish a full 3D likeness alone.

The initial runtime measures the real homepage sections and protected elements, resolves scroll position in pure functions, reverses deterministically, and uses a viewport scissor mask for entry and exit. It keeps one character renderer mounted during the journey. It will hide the character when no safe lane exists; it does not block links or clicks. Reduced motion, forced colors, data saver, renderer failure and a persisted pause preference disable the effect. The foundation does not implement actual card depth masking, bespoke portal/staircase scenes, the education/skills About route, advanced hand/facial motion, contact response choreography, or the remaining animation clips. These are follow-on tasks once the approved character and rig arrive.

## Before enabling

- Obtain clear front, three-quarter, side and full-body reference photographs. Keep them local unless the owner explicitly authorizes an external service.
- Artist-author the character, rig and animations in Blender; verify source likeness, mesh deformation, materials, scale, contacts and licensing. Export a self-contained GLB under 5 MiB. Do not add unsupported compression extensions without a loader decoder.
- Inspect the model in the actual site across desktop/mobile, direct anchor navigation, reverse scrolling, viewport changes, article expansion, keyboard interactions, reduced motion, context loss and background tabs.
- Add the missing choreography and test animations against the measured travel distance. Validate every interaction, including occlusion and portal effects, against page content.
- Run repository CI: npm ci, npm run typecheck, npm run lint, npm test, npm run build. Test production preview and measure performance with and without the feature. Enable only after acceptance.

Run the pure choreography tests using Node 24: `node --test tools/digital-twin/choreography.test.mjs`.
