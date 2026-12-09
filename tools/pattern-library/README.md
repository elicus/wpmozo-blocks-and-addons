# Pattern Library authoring tools

Development tools for authoring Pattern Library patterns. They are not part of the plugin: release zips contain only `build/`, `includes/`, the main plugin file and the readme.

| Tool | What it does |
|---|---|
| `new-pattern.cjs` | The whole workflow in one command: export, build content, write `pattern.xml`, compile, gate and previews, final compile and check (see "Quick workflow" below) |
| `scaffold-pattern.php` | Writes a new `pattern.xml` from the content file (blocks, revision, access, file names, defaults); `--bump` starts a new revision; `--refresh-blocks` updates the declared blocks |
| `add-media.php` | Copies a content image into the CDN's `media/` folder and writes its `data/media.json` entry (checksum, size, dimensions, alt) |
| `export.cjs` | Exports a designed page from a development site as pattern markup (blocks rebuilt, editor IDs removed) |
| `build-content.php` | Turns exported markup into the pattern's content file, replacing site URLs and demo values with library tokens (from the `data/*.json` maps): `patterns/<slug>/content.json`, plain JSON, for every source (PL-D38). Takes the revision from the pattern's `pattern.xml` and prints the blocks to declare there |
| `compile.php` | Checks every `patterns/<slug>/pattern.xml` of a source (schema, folder, access, categories and tags, images, content file form, id and revision, declared blocks, no old PHP data files) and writes the source's `catalog.json` and `data/strings.php`. `--check` writes nothing and fails when they are out of date: run it before every commit and release. `--bootstrap` lets a new pattern compile before its previews exist |
| `schema/pattern.xsd` | The XML schema of `pattern.xml` (schema 1) |
| `lib/` | Shared rules for the tools: `library-files.php` (file names, the old PHP data files to refuse, JSON reading and writing) and `compile-catalog.php` (the compiler) |
| `gate.cjs` | Runs the quality gate on a development site and captures the thumbnail and preview images |
| `render-art.cjs` | Renders an SVG illustration in `art/` to a WebP content image |
| `art/` | Sources of the original illustrations used in Lite patterns |
| `.env.example` | Template for the one local settings file, `.env` (Git-ignored): the Playground CLI, the test site URL and other machine-specific values for these tools and the suites |

Pattern data is JSON and XML (decisions PL-D37 and PL-D38, 2026-11-26): authors edit `pattern.xml`; the library reads only the compiled `catalog.json`, the content files and the JSON maps. `build-content.php` and `compile.php` need PHP CLI; `compile.php` also needs its DOM extension. The suites don't need PHP CLI.

The full procedure, file layout and replacement instructions are in [`docs/pattern-library/pattern-authoring.md`](../../docs/pattern-library/pattern-authoring.md). The step-by-step production workflow with exact commands (Lite and Pro) is in [`docs/pattern-library/production-pattern-authoring.md`](../../docs/pattern-library/production-pattern-authoring.md). Setting up a machine (test site, builds, `.env`, suites) is in [`docs/pattern-library/testing-environment-setup.md`](../../docs/pattern-library/testing-environment-setup.md).

## Quick workflow

Settings once, in `tools/pattern-library/.env` (copy `.env.example`): `WPMOZO_SITE_URL`, `WPMOZO_AUTH_STATE` (a Playwright login state), `WPMOZO_CDN_DIR` (the CDN `patterns` folder that holds `lite/` and `pro/`).

1. Images, if the pattern has its own: `php tools/pattern-library/add-media.php --source=lite --library=<CDN>/lite --key=<key> --file=<image.webp> --alt="…"`. In the design, insert the image by its CDN URL (`<cdn url>/media/<key>.1.webp`).
2. Design the page (one top-level block; links `#wpmozo-link-demo-primary`, `-demo-secondary`, `-demo-contact`; icons and demo text from Lite's maps) and note its post id.
3. Run:
   ```bash
   node tools/pattern-library/new-pattern.cjs --source=lite --slug=<slug> --post=<post-id> --title="…" --category=hero --description="…" --keywords=a,b
   ```
   Add `--no-gate` to stop after the catalog (no browser needed), or `--html=<file>` to use markup you already exported. To change a released pattern, run it with `--update` (no title or category): it raises the revision first.
4. Look at the two previews and the pattern in the library. Never edit `content.json`, `catalog.json` or `strings.php` by hand.

The gate asks the site to fetch the CDN data again (`/wpmozo/v1/library/catalog?refresh=1`, administrators only), so a freshly compiled pattern is not hidden by the site's one-hour cache.
