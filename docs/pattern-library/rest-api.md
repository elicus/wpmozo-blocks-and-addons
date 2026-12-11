# Pattern Library REST API

Namespace `wpmozo/v1`. Both routes are read-only, implemented in `includes/library/class-mozo-bna-library-rest.php` (Stage C, LPL-2).

The pattern data format changed to JSON and XML on 2026-11-26 (PL-D37): the metadata now comes from each source's `catalog.json`. Both routes and their responses are unchanged; the content route returns the same markup string.

## Authentication and permission (both routes)
| Request | Result |
|---|---|
| Not logged in (cookie requests without a valid `X-WP-Nonce` count as not logged in) | `401 rest_forbidden` |
| Logged in without the library capability (default `edit_posts`, filter `wpmozo_bna_library_capability`) | `403 rest_forbidden` |
| Library switched off by an administrator (option `wpmozo_pattern_library` = `off` in the plugin options) | `404 wpmozo_library_disabled` |

The editor calls these routes through `apiFetch`, which sends the REST nonce.

## GET `/wpmozo/v1/library/catalog`

Metadata for every active pattern, with availability for the **current user**. Never contains pattern content or licence data.

```json
{
  "schema": 1,
  "context": {
    "lite": "1.9.0", "contract": 1, "newer_schema": 0, "can_unfiltered_html": true,
    "pro": { "active": false, "version": null, "source": false, "installed": false },
    "links": { "pro_upgrade": "", "updates": "", "plugins": "", "settings": "" }
  },
  "sources": [ { "id": "lite", "label": "Free", "access": "free" },
               { "id": "pro", "label": "Pro", "access": "pro", "state": "entitled", "links": {}, "teaser": false } ],
  "categories": [ { "id": "hero", "label": "Hero", "count": 3 } ],
  "tags": [ { "id": "light", "label": "Light" } ],
  "patterns": [ {
    "id": "lite/hero-split", "source": "lite", "slug": "hero-split", "type": "section",
    "title": "…", "description": "…", "category": "hero", "tags": [], "keywords": [],
    "access": "free", "revision": 1, "since": "1.10.0", "layout": "", "order": 10,
    "thumbnail": { "url": "…/previews/hero-split.1.webp", "width": 640, "height": 480 },
    "preview": null,
    "blocks": [ "core/group", "wpmozo/fancy-heading" ],
    "availability": { "state": "available", "reasons": [] }
  } ],
  "issues": [ { "item": "lite/broken-one", "code": "missing_title" } ]
}
```

**Fields worth knowing:**
- **`context.pro`** is for messages only and never decides access.
  - `installed` is reported only to users who can activate plugins; otherwise it is `null`.
- **`sources[].state`** is the premium source's entitlement state.
  - `links` (for example the licence page) are included only for users the source says can manage it.
  - `teaser` is `true` when the `pro` source is Lite's teaser (PL-D40): Pro registered no source, so Lite lists the Pro catalog itself, with the state `pro_missing`, `pro_inactive` or `pro_outdated`. The teaser never fetches pattern content.
- **`context.links.updates`** (Dashboard › Updates), **`context.links.plugins`** (Plugins screen) and **`context.links.settings`** (the WPMozo settings page, where blocks are turned on and off) are set only for users who can update plugins, activate plugins or `manage_options`; otherwise they are empty and the messages say to ask an administrator.
- **`thumbnail.url`** is empty when the file is missing; the UI then shows a placeholder.
- **`issues`** is present only for users with `manage_options`. It lists metadata problems and content that failed validation. Since PL-D37 it also lists catalog, content-file and map problems, for example `catalog_missing` (item `catalog:<source>`), `content_checksum` or `map_invalid_json`.
- **`context.newer_schema`** counts patterns hidden because they need a newer plugin version.

**Caching:** `Cache-Control: private, no-cache` plus an `ETag`. A request with a matching `If-None-Match` gets `304` and no body.

**Availability:**

| State | Meaning | Reason codes |
|---|---|---|
| `available` | Can be inserted by this user | — |
| `locked` | Premium source not entitled | `pro_missing`, `pro_inactive`, `pro_outdated` (teaser source, PL-D40), `license_inactive`, `license_expired`, `license_revoked`, `entitlement_unavailable` |
| `unavailable` | Can't be used here | `invalid_content`, `block_missing:<name>`, `block_disabled:<name>`, `plugin_missing:<key>`, `lite_outdated[:<version>]`, `pro_outdated:<version>`, `wp_outdated`, `role_unfiltered_html` |

- **`lite_outdated:<version>`** comes from a pattern's `requires.lite`. Without a version it comes from a pattern of another source that uses a Lite map key the installed Lite doesn't have (PL-D25), or from a `requires` key this Lite doesn't know (a later release added it; PL-D40). A missing key in one of Lite's own patterns is `invalid_content`.
- **`pro_outdated:<version>`** comes from a pattern's `requires.pro` while Pro is active. Without a version, `pro_outdated` is the teaser's state: Pro is active but registered no library source.
- **On the teaser source** neither `pro_outdated:<version>` nor `block_missing` is reported: Pro's blocks are missing because Pro is, which the state already says.

A pattern can carry several reasons; `locked` wins over `unavailable`. Reasons are sorted, most actionable first (`Mozo_Bna_Library::REASON_ORDER`): Pro missing, inactive or without the library; licence states; `pro_outdated:<version>`; `lite_outdated`; `block_disabled`; `block_missing`; `plugin_missing`; `wp_outdated`; `role_unfiltered_html`; `invalid_content`. The editor shows the first reason on a card, every reason in the preview, and the action for the first reason (Get WPMozo Pro, Go to Plugins, Go to Updates, Open WPMozo settings or Manage licence) when the user can take it. In the preview's details, the words that name an action link to the same place as that reason's button, for every reason that has one (also when it isn't the first reason): "Get WPMozo Pro" (`pro_missing`), "Activate it" (`pro_inactive`), "Update it" (`pro_outdated`, `lite_outdated`), "WPMozo settings" (`block_disabled`), and "Activate your WPMozo Pro licence", "Renew it" or "WPMozo Pro licence" (licence states). Get WPMozo Pro and the settings open in a new tab, so the user can come back to the editor; the others open in the same tab, like their buttons. Users who can't take the action see plain text.

## GET `/wpmozo/v1/library/patterns/<source>/<slug>`

`<source>` and `<slug>` are lowercase letters, digits and hyphens. Every check from the catalog is repeated on the server, on a fresh analysis that ignores the cache; the fresh result also updates the cache, so the next catalog gives the same answer (PL-D26). The content that is sent is validated again, including the `unfiltered_html` rule.

| Outcome | Status | Code |
|---|---|---|
| Unknown pattern, or `hidden` | 404 | `wpmozo_library_not_found` |
| Premium source not entitled | 403 | `wpmozo_library_locked` (with `reasons`) |
| User lacks `unfiltered_html` and the pattern needs it | 403 | `wpmozo_library_role` |
| Content failed validation | 422 | `wpmozo_library_invalid` |
| Any other availability reason | 409 | `wpmozo_library_unavailable` (with `reasons`) |
| Success | 200 | — |

Success body: `{ "id", "revision", "blocks": [ … ], "content": "<!-- wp:… -->" }`. Tokens are already resolved. Header: `Cache-Control: no-store`.

`deprecated` patterns are not listed in the catalog but can still be fetched by id.
