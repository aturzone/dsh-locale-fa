# dsh-locale-fa — Persian (فارسی) for DeepSeek Harness

A language pack for the [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) web GUI.
It adds **فارسی** to the Language selector and registers Persian dictionaries for the
highest-visibility interface namespaces. Missing keys fall back to English.

- Package: `@aturzone/dsh-locale-fa` (bundle + client plugin)
- Runtime: DSH `>=0.2.2-0 <0.3.0` (developed and tested against `0.2.2-rc.5`)
- License: MIT

![Language selector listing فارسی](docs/language-menu.png)

## Install

```sh
dsh plugin --profile web add github:aturzone/dsh-locale-fa
```

Then restart the profile (`dsh web`) and open **Settings → General → Language**, where
**فارسی** appears at the end of the list. The choice is stored by the Host settings
service, so it survives restarts and applies to every browser using that DSH home.

A local checkout installs the same way:

```sh
dsh plugin --profile web add file:/absolute/path/to/dsh-locale-fa
```

Uninstall with `dsh plugin --profile web remove @aturzone/dsh-locale-fa`.

## Coverage

Keys are validated against the English key set of the targeted DSH release; placeholders,
slash commands, identifiers, and paths are preserved verbatim. Missing keys fall back to
English through the locale fallback chain.

| Namespace | Where it appears | Keys |
|---|---|---|
| `common` | standard actions (OK, cancel, copy, retry, …) | 41 / 41 |
| `settings.locale` | the Language row | 1 / 1 |
| `chat` | chat target, step process, statistics, usage | 207 / 207 |
| `conversation` | composer, attachments, queue, tool rows, details | 392 / 392 |
| `settings` | General settings section | 65 / 65 |
| `settings.shell` | Shell settings card | 14 / 14 |
| `model` | model selection | 23 / 23 |
| `sidebar` | navigation and session actions | 10 / 10 |
| `command` | slash-command menu | 28 / 28 |
| `approval` | approval cards | 7 / 7 |
| **total** | | **788 / 788** |

`settings.general` and `model-selection` are package names; the namespaces they register
in `0.2.2-rc.5` are `settings` and `model`.

Not covered yet, so these fall back to English: `settings.models`, `settings.permission`,
`settings.plugins`, `settings.agentPreset`, `settings.account`, `shortcuts`, `ui-theme`,
plugin marketplace/inventory copy, and experimental feature namespaces. Their keys can be
added without touching the plugin code: drop a JSON file under `locales/`, run the build,
and open a pull request.

## Direction and layout (important)

DSH `0.2.2-rc.5` accepts only `{ id, label, fallback }` in `locale.addLanguage`; it ignores
`direction`, and its stylesheets are authored for LTR. The pack therefore registers
`direction: 'rtl'` for forward compatibility but **does not** flip `<html dir>`. Persian
copy renders in an LTR layout, and mixed bidi content (code, paths, Latin identifiers)
follows the browser's bidi algorithm inside LTR containers. This is intentional: forcing
`document.documentElement.dir = 'rtl'` on this release produces a broken layout because the
CSS is not RTL-converted.

Content-level writing-direction support is being developed in the unmerged
`feat/locale-writing-direction` branch at commit `82df092947`; once a release ships
`direction`, this pack needs no change to activate it.

## How it loads

The package is a normal DSH bundle:

- `cordis.patch.yml` inserts one Loader row (`locale-fa`) for `@aturzone/dsh-locale-fa`.
- `index.js` is the host half: a no-op plugin whose only job is to make the package a row.
- `package.json` declares `dsh.client` (`platform: "web"`, `immediately: true`) and
  `exports["./client"]`, so the browser graph discovers the client half.
- `client.js` is the browser half. DSH serves client entries as classic scripts that must
  register a closure factory on `window.__ModuleLoader__`; a plain ES module with `export`
  fails to parse there. The factory exports the usual plugin face
  (`inject = ['locale']`, `apply(ctx)`), which calls
  `ctx.locale.addLanguage(...)` and `ctx.locale.register(ns, 'fa', dict)` inside
  `ctx.effect(...)` so uninstalling the pack unregisters everything.

`client.js` is generated from `locales/*.json` by `scripts/build-client.mjs`; the committed
artifact means a GitHub install needs no build script or `allowBuilds` permission.

## Development

```sh
node scripts/build-client.mjs   # regenerate client.js from locales/*.json
node scripts/check.mjs          # keys, placeholders, forbidden characters, artifact freshness
node scripts/check.mjs --verbose  # also list missing keys per namespace
```

`schema/keys.json` records the English key set and placeholder names of DSH `0.2.2-rc.5`,
generated from the installed `@deepseek-ai/dsh-client-*` locale sources. Regenerate it when
targeting a new DSH release, then add translations.

Rules enforced by `scripts/check.mjs`:

- every Persian key exists in the target namespace (no dead keys),
- placeholder sets match the English value exactly,
- no U+200B zero-width space, U+FEFF BOM, null, or bidi control characters,
- `client.js` is exactly what the current dictionaries produce.

## Limitations

- **No RTL shell on rc.5** — see [Direction and layout](#direction-and-layout-important).
- **Partial coverage** — untranslated namespaces render English.
- **Registry-held copy** — text captured at registration time outside the slot render path
  (for example the `/model` command description) keeps the language it was registered
  under until re-registration; this is a documented DSH locale limitation.
- **First-party copy only** — plugin titles and descriptions from other packages use their
  own localized metadata, which this pack does not translate.
- **No `forceRtl` switch** — deliberately omitted; forcing document direction on this
  release is a layout-only preview with a broken LTR CSS base.

## License

MIT — see [LICENSE](LICENSE). The English key/placeholder schema is derived from
DeepSeek Harness (MIT) locale sources.
