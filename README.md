# Katâlepsāra

Run with Node 24. Install dependencies with `npm ci`, build with `npm run build`, and preview locally with `npm start`. Open http://127.0.0.1:4193/ for the cinematic courtyard or http://127.0.0.1:4193/live/ for the real-time courtyard. The server serves only the generated dist folder. Rebuild after edits.

## Writing

Add a Markdown file to content/posts using YYYY-MM-DD-slug.md with YAML front matter for title, date, and category. The filename determines the URL. Setting draft to true excludes a post. Keep the input author-controlled because it supports HTML. The archive, full-text search, reading estimates, timeline, and feed are generated from the same posts. The featured post and the Ko-fi target are in templates.mjs. Edit content/now.json for the Now page.

## Origins

- Michael McCoy’s posts, About text, RSS list download, Now data, and wedding story were imported from his existing publication. Local links and markup were adapted, including text versions of flow diagrams. Inline images and embedded videos retain their original hosts. The PhD dashboard, CV and full wedding invitation link to the existing resources. This preview uses a local snapshot for Now.
- This project has its own Git history, templates, generator, visual design, scripts, and assets. Only the manuscript body, headings, front matter and referenced images from the existing Quarto book are used in the new book reader. The desktop and phone courtyard stills and the book artwork were generated with OpenAI ImageGen and compressed as WebP. The cinematic composition adds code-generated glints and motes. The WebGL version uses procedural geometry, materials and reflections. Sound is synthesized locally in Web Audio.
- Motion reference only, from [Atardecer mzt, Williams Osuna](https://commons.wikimedia.org/wiki/File:Atardecer_mzt.webm). No footage is bundled.
- Fontsource supplies Dancing Script, Cormorant Garamond, EB Garamond and DM Sans under the SIL Open Font License. The build copies their licenses and the Three.js MIT notice to dist/licenses. The package lock records exact dependency versions.
- The local preview has no publishing credentials or deployment pipeline. RSS item links use the publication domain.
