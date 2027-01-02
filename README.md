# Anki Exporter for Naver Dictionary

An unofficial browser extension for studying Korean, built with [WXT](https://wxt.dev) and React.

It adds an **Export** button next to the headword on [Naver Korean Dictionary](https://korean.dict.naver.com) pages, which creates an Anki note for the word:

- Fills each field of your note type from the entry: the Korean word, English, origin, link, homonym index, or audio from a URL you provide.
- Lets you choose the deck and note type, and edit the other fields before saving. The Korean word itself can't be changed.
- Shows notes you already have for the word, warns about duplicates, and numbers homonyms.
- Can show the new note in Anki's Browse window afterwards.

## Setup

Requires Node.js and [pnpm](https://pnpm.io).

1. Install dependencies:

   ```sh
   pnpm install
   ```

2. Install the [AnkiConnect](https://ankiweb.net/shared/info/2055492159) add-on in Anki, and keep Anki running while you export. It needs a version with the `/api/v1` endpoint. Its default settings work: `webCorsOriginList` must include `http://localhost`, which also allows browser extensions.

3. Start the extension (see below), then open its popup to choose a default deck and note type, and what fills each Anki field. Only note types set up this way can be used for export. If you change a note type's fields in Anki, click **Reload fields from Anki**.

4. Optional: to add audio to notes, set an **Audio base URL** in the popup and map a field to **Audio**. The word is added to the end of the URL, which must return an MP3. No audio service is included; use one whose terms allow it.

## Running

```sh
pnpm dev          # Chrome, with hot reload
pnpm dev:firefox  # Firefox
```

This opens a browser with the extension loaded. Then visit a word's page on Naver Korean Dictionary.

In Chrome, turn on **Developer mode** at `chrome://extensions` in that browser. Without it, Chrome disables the extension whenever it reloads, which breaks hot reload.

The browser starts with a new profile each time. To keep Developer mode and your popup settings between runs, create a `web-ext.config.ts` file in the project root (ignored by git):

```ts
import { rmSync } from "node:fs";
import { resolve } from "node:path";
import { defineWebExtConfig } from "wxt";

const chromiumProfile = resolve(".wxt/chrome-data");

// Chrome keeps running the cached background script if it changed while the browser was closed.
// Only for `wxt` (dev), as this file is also loaded by commands like `wxt build`.
if (!process.argv[2] || process.argv[2].startsWith("-")) {
  rmSync(resolve(chromiumProfile, "Default/Service Worker"), { recursive: true, force: true });
}

export default defineWebExtConfig({
  chromiumProfile,
  keepProfileChanges: true,
});
```

If you changed code while the browser was closed, restart `pnpm dev` instead of pressing `o` to reopen it.

For a production build, run `pnpm build` and load `.output/chrome-mv3` as an unpacked extension from `chrome://extensions` (with Developer mode on).

Other scripts: `pnpm compile` type-checks, and `pnpm zip` packages the extension. `build` and `zip` also have `:firefox` variants.

## Privacy

See the [privacy policy](PRIVACY.md). This extension is not affiliated with Naver or Anki.
