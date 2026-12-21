# Katâlepsāra

Run with Node 24. Install dependencies with `npm ci`, build with `npm run build`, and preview locally with `npm start`. Open http://127.0.0.1:4193/ for the cinematic courtyard, http://127.0.0.1:4193/live/ for the real-time courtyard, or http://127.0.0.1:4193/hybrid/ for the Cycles and WebGL version. The server serves only the generated dist folder. Rebuild after edits.

## Local release candidate

For the proposed deployment, run `npm run release` and `npm run preview:release`. Open http://127.0.0.1:4194/ for the hybrid homepage. Only the generated release folder is a publication candidate. The commands do not publish. Run `npm run check:external` separately after the release build for anonymous public endpoint checks. See [DEPLOYMENT.md](DEPLOYMENT.md) for validation, existing routes and rollback.

All pages use a dark color scheme. The courtyard stays still when the browser reports reduced motion or Data Saver. The first mobile frame uses up to 1.45 million pixels on touch displays in the hybrid scene. Subsequent frames adjust within the budget in response to frame time. Recent writing keeps a still until it enters view. On narrow touch screens the dove uses a 144-pixel pose and the water foreground can use a smaller image.

Illustrations in the reader use responsive WebP previews. Tapping an illustration still opens the source. After replacing book art, regenerate previews with `node render/illustrations.mjs` from the project root with FFmpeg and ffprobe installed. Keep only current sizes under content/book/previews. Commit these previews alongside their originals. The regular build only copies files.

## Writing

Add a Markdown file to content/posts using YYYY-MM-DD-slug.md with YAML front matter for title, date, and author. The author value is a key from content/authors.json. Add a profile there for each new contributor. The filename determines the URL. Setting draft to true excludes a post. Keep the input author-controlled because it supports HTML. The archive, full-text search, reading estimates, timeline, and feed are generated from the same posts. The featured post and the Ko-fi target are in `scripts/site/templates.mjs`. The build and the Now workflow read the same approved data in _data/now.json on main. The Now automation proposal and offline rollback exercise are described in [DEPLOYMENT.md](DEPLOYMENT.md).

## Origins

- Michael McCoy’s posts, About text, RSS list download, Now data, and standalone wedding invitation were imported from his existing publication. Local links and markup were adapted, including text versions of flow diagrams. Cloudinary covers, inline images and embedded videos retain their original hosts. The dashboard at /PhD_Dashboard/ includes both research tabs, the existing public readers and the four saved Chemosciences editions. Its scripts and styles load only on that route. The CV remains a separate project at https://katalepsara.com/cv/cv-mfm.pdf. The original pink lotus is used for the phone icon and default shared image. The invitation uses the original standalone content and assets at /wedding/ with its own sound. Now reads a local snapshot. The monthly reminder and issue-based updates remain in the publication repository. Push a new post to main to publish. GitHub Actions installs dependencies, runs npm run release, and publishes the generated release folder. The Now form opens a draft PR directly against main. Review it and merge it to publish the update. Its source counterparts in automation/ share this renderer and prepare draft publishing PRs for codex/pages.
- This project has its own Git history, templates, generator, visual design, scripts, and assets. Only the manuscript body, headings, front matter and referenced images from the existing Quarto book are used in the new book reader. The desktop and phone courtyard stills, pool foreground, marble bust, hanging cloth, dove pose sheet and book artwork were generated with OpenAI ImageGen and compressed as WebP. Both courtyards use projected ripples, drifting mist, light scattering and a wind-blown Roman standard. The cinematic courtyard uses the generated still as its environment. Its branch mesh, shifting sunlight, floating petals and animated rock dove use one animation clock. The dove uses 16 registered poses and a randomized schedule, with a separate column outline for each camera. Both scenes simulate a suspended cloth strip and superimpose dispersive surface ripples at the locations of taps and droplets. The foreground pool beneath Recent writing respects those same preferences. The WebGL version uses procedural geometry, materials and reflections. The header sound button starts an original Web Audio composition for acoustic harp with evolving phrases and a separate water layer. Following internal links in the same tab keeps the audio context alive and fades out water away from the courtyard. Reloads and new tabs start silent. The book uses the author’s supplied cover on the original terrace scene. The projected cover takes its grain and dappled light from the cloth underneath. A single WebGL canvas covers the right half of the terrace. It limits motion to the olive sprig, the loose end of the silk ribbon and the light falling on the cover and stone. Reduced motion renders one frame. Data Saver and browsers without WebGL 2 use the same cover projection in CSS. The wordmark is outlined from Dancing Script at weight 600.
- Motion reference only, from [Atardecer mzt, Williams Osuna](https://commons.wikimedia.org/wiki/File:Atardecer_mzt.webm). No footage is bundled.
- The archived Jekflix changelog includes its original MIT notice in public/licenses. The Consciousness essay credits the Creative Commons image where it appears. Fontsource supplies Dancing Script, Cormorant Garamond, EB Garamond and DM Sans under the SIL Open Font License. The build copies their licenses and the Three.js MIT notice to dist/licenses. The package lock records exact dependency versions.
- Posts use the original GitHub Discussions repository and pathname mapping through Giscus. The contact form uses the existing Formspree form ID. Submitting a comment or message from this preview reaches the real service.
- The local preview has no publishing credentials or deployment pipeline. RSS item links use the publication domain.

## Hybrid rendering

The colonnade, reliefs, shadows and articulated rock dove in /hybrid/ are original Blender geometry rendered offline with Cycles. The aqueduct, hillsides, olive sprays, roofs and cypresses are also rendered in Cycles, then layered into the cinematic backdrop. The original image supplies the sky, distant backdrop, some foreground foliage and the still fallback. Registered Cycles layers add mountain ridges, travertine steps, planted urns and trailing olive branches. The bust uses the larger marble cutout from the live courtyard, lit for the portico. The banner hangs from two bronze fittings inside the opening. WebGL adds reflected light, cloth, wind and local ripple packets.

In the animated hybrid pool, Cycles renders the arcade a second time with the eye below the water plane. The two mirror textures are upside down relative to the pool. Keep the lens bounds in `render/portico.py` and `public/reflection.js` in sync. The basin layer holds the pads and two viewing angles of the lotus, including the underside between the near leaves. WebGL uses wave normals to sample the reflected view, refracted light and the visible garden. A 128 × 128 texture holds slopes and the concentration of light after refraction. The phone shader skips detailed optics beneath the essay. The cinematic path remains available while the hybrid textures load or if they fail to decode.

Two butterflies and three hoverflies share a 40-pose Cycles sheet, a single instanced draw and the scene clock. The dove uses 81 orthographic exposures with randomized behavior and column occlusion. Its pose drives the tread shadow and a small reflected image in the pool. Only a 288-pixel copy of the pose sheet is uploaded to WebGL for the reflection. The high-resolution stone layer loads on pinch zoom. The browser pans the full scene during pinch zoom. After the gesture settles, the renderer increases the resolution of the whole canvas within its pixel budget. Both previews share the zoom code and tap response.

The compressed assets are checked in. A regular site build needs neither Blender nor FFmpeg. To regenerate the assets from the project root, use Blender 4.5 and FFmpeg. Choose a scratch directory outside the website. Replace BAKES in the commands with that directory.

```
blender -b --factory-startup -t 6 --python-exit-code 1 -P render/bake.py -- wide BAKES
blender -b --factory-startup -t 6 --python-exit-code 1 -P render/bake.py -- portrait BAKES
blender -b --factory-startup -t 6 --python-exit-code 1 -P render/bake.py -- mirror BAKES
blender -b --factory-startup -t 6 --python-exit-code 1 -P render/bake.py -- mirror-tall BAKES
blender -b --factory-startup -t 6 --python-exit-code 1 -P render/bake.py -- dove BAKES
blender -b --factory-startup -t 6 --python-exit-code 1 -P render/bake.py -- pollinators BAKES
ffmpeg -i BAKES/pollinators.png -c:v libwebp -quality 94 public/pollinators.webp
ffmpeg -i BAKES/wide.png -vf scale=2800:884 -c:v libwebp -quality 94 public/portico.webp
ffmpeg -i BAKES/wide.png -vf scale=4060:-2 -c:v libwebp -quality 96 public/portico-hd.webp
ffmpeg -i BAKES/portrait.png -vf scale=1200:940 -c:v libwebp -quality 94 public/portico-tall.webp
ffmpeg -i BAKES/portrait.png -vf scale=2160:1692 -c:v libwebp -quality 96 public/portico-tall-hd.webp
ffmpeg -i BAKES/mirror.png -c:v libwebp -quality 89 public/mirror.webp
ffmpeg -i BAKES/mirror-tall.png -vf scale=840:-2 -c:v libwebp -quality 89 public/mirror-tall.webp
ffmpeg -i BAKES/dove.png -c:v libwebp -quality 95 public/columba.webp
ffmpeg -i public/columba.webp -vf scale=1296:1296:flags=lanczos -c:v libwebp -quality 94 -compression_level 5 public/columba-small.webp
ffmpeg -i public/shallows.webp -vf scale=1080:720:flags=lanczos -c:v libwebp -quality 90 -compression_level 5 public/shallows-small.webp
```

The main Blender jobs write editable .blend files on a full bake. The two mirror jobs reuse the portico source and output only a PNG. Append cpu for CPU rendering or draft for a lower resolution trial. Use study in place of dove for a four-pose inspection. Run `node --test tests/motion.test.mjs tests/sound.test.mjs` to check projection, motion, sound transitions and input.

## Grove and music sources

For the valley and pool layers, run the same Blender command with each of `grove`, `grove-tall`, `basin` and `basin-tall`. The portrait layers are downsized to match the phone canvas budget.

```
ffmpeg -i BAKES/grove.png -c:v libwebp -quality 92 public/grove.webp
ffmpeg -i BAKES/grove-tall.png -vf scale=1920:1440 -c:v libwebp -quality 90 public/grove-tall.webp
ffmpeg -i BAKES/basin.png -c:v libwebp -quality 94 public/basin.webp
ffmpeg -i BAKES/basin-tall.png -vf scale=1728:592 -c:v libwebp -quality 95 public/basin-tall.webp
```

The recording bank in public/lyre.mp3 contains 11 single harp notes from [Versilian Studios VSCO 2 CE](https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e/Strings/Harp), recorded by Sam Gossner and Simon Dalzell, sample cutting by Elan Hickler/Soundemote. [CC0 1.0](https://github.com/sgossner/VSCO-2-CE/blob/440300901dfe9275fd84e0b7763af1f8443ae62e/LICENSE). The KSHarp mf samples from D2 through C5 are trimmed, leveled, faded and packed at six-second offsets as 32 kHz mono audio. No music track is sampled. The browser composes phrases and renders the room and water after the listener opts in.

## Navigation and reading

Compass uses the [eight winds in Vitruvius, Book I, chapter 6](https://lexundria.com/vitr/1.6/gw). Its eight destinations are defined by winds in `scripts/site/templates.mjs`. The /map/ page is the direct fallback. Writing has two views sharing one index, year filter and search. /timeline/ redirects to /archive/?view=timeline. Authors are generated under /authors/. The essay subtitle and original post path are preserved. Giscus is requested near the discussion or on sign-in return. Player embeds on Now load after a click and mute the site soundtrack. The hourglass artwork was created with OpenAI ImageGen.

Run `npm run check` after a build for the site, motion, audio and Now checks.
