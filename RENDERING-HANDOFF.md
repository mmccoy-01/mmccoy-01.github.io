# Katâlepsāra · scenery and wildlife pass

Work in this independent repository. Use the latest local `main` as the baseline. The rendering pass in `008d522` was followed by navigation, reading and book improvements. Leave the separate published site in `mmccoy-01.github.io` untouched. No publishing or remote pushes. Make local commits. The author prefers autonomous decisions and low token usage.

## Next session

Begin the dedicated photorealism overhaul of the hybrid homepage scenery and wildlife. The last site change was `ffe7bac`. Start from the current working tree and preserve subsequent work. The four product ideas in [LATER.md](LATER.md) are parked until after this pass.

Capture a baseline before editing. Compare the same phone and desktop views under the same conditions, including a close crop of the waterline and a short motion sequence of the bird. Use the existing models and camera anchors where possible. Prioritize convincing materials, lighting and physical contact over adding more objects. Retain the subtle motion, subdued dust, lazy fabric and leaf movements, and reflected light from the pool. Preserve the full-canvas zoom fix.

Use concise checkpoints, small visual samples and targeted test output. Work autonomously and avoid duplicate reviews. If a heavier reasoning setting seems warranted, identify the specific unresolved problem and the evidence for it first. Leave the comparison pages working and report visual gains, performance tradeoffs, the local preview URL and any unverified phone behavior.

## Direction

This is Michael McCoy’s writing site. Keep the existing composition, golden-hour Greco-Roman light, small lotus, Marcus Aurelius, aqueduct, Roman standard and legible essay-first layout. The goal is quiet photographic realism on a phone. Motion should feel almost incidental. Keep the current wordmark, real writing, dark reading mode, Giscus, protected contact form, Ko-fi, book scene with supplied cover, eight-wind Compass, unified Writing views, original invitation, author pages, Now study and opt-in acoustic harp that carries into articles while the water fades.

Use `/hybrid/` as the primary view. Preserve `/` and `/live/` for comparison. See README for build and bake instructions. Run `npm run build`, then `npm start` if the preview on 127.0.0.1 port 4193 is down. Rebuild after edits. Tailscale access was temporary. Check the active network and Serve status before relying on a phone URL. Keep access private and temporary.

## Start here

1. Inspect a small portrait crop at normal size and at 3× pinch zoom. The underlying portrait is 864 × 1821. The mountains, backlit foliage edges, bust, steps, foreground plants and much of the pool remain image-based. Improve the weakest visible areas first. Preserve the camera registration, wet contact edges and size of the flower. Avoid doubling the old silhouettes under new geometry.
2. Review the dove at actual display size, including transitions into flight, landing, and both passes around the pillar. `render/wildlife.py` builds 64 Cycles poses packed into `public/columba.webp`. `public/dove.js` controls pose, scale, feet, shadow and occlusion. Inspect the switch from the grounded to airborne registration point for a jump. Prioritize grounded feet, wing mechanics, natural plumage, warm reflected light, layered depth and irregular behavior. Keep wildlife understated.
3. `render/portico.py` and `render/grove.py` bake geometry into transparent layers. `public/light.js` composites those and reflects them into the pool. `public/foliage.js`, `water.js` and `petals.js` handle wind, water and floating objects. Preserve the common slow swell. Avoid exaggerated swaying, bright particles, obvious rings, or repeated animation cycles.
4. Keep the full canvas aligned with its section. `public/viewport.js` raises resolution after a pinch settles. A previous cropped viewport caused a visible rectangular lens on real phones. Do not bring it back. Favor offline lighting, bounded texture memory and minimal per-frame work.

## Verification

Run `node --test "tests/*.test.mjs"`. Check portrait and desktop, pinch and pan at 2× and 3×, reduced motion, tap ripples, pause and resume, and essay navigation. Compare matched before and after crops. Report emulation separately from real-device measurements. Keep logs and screenshots small. The previous pass verified emulated Chrome and same-tab audio continuity. Actual phone frame time remains unmeasured.

## Local resources on the current Windows laptop

The existing render workspace is under `$HOME/.codex/visualizations/2026/12/17/`. Look for the child folder containing `review/bakes/dove.blend`. Its `review` directory contains portable Blender 4.5.3, the editable wide, portrait, grove, grove-tall and dove scenes, and Playwright scripts. Use `features.mjs` for Compass, authors, Now, wedding and search checks. The scripts `baked.mjs`, `zoom.mjs`, `pond.mjs`, `coverflow.mjs` and `sound.mjs` accept a preview origin as the first argument. Pass http://127.0.0.1:4193 explicitly. Treat the old staging copy beside review as a snapshot. Make changes in the independent repository opened for this conversation. Keep large scratch files and tool installations outside Git.