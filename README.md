# Brock Tools

A personal browser extension for studying Korean, built with [WXT](https://wxt.dev) and React.

It adds buttons next to the headword on [Naver Korean Dictionary](https://korean.dict.naver.com) pages:

- **Download**: saves the word's pronunciation as an MP3.
- **Export**: creates an Anki note for the word. This is a work in progress: only the word and a link to the page are filled in so far.

## Setup

Requires Node.js and [pnpm](https://pnpm.io).

1. Install dependencies:

   ```sh
   pnpm install
   ```

2. Create a `.env` file in the project root. The word is appended directly to this URL to fetch its audio:

   ```sh
   WXT_AUDIO_API_BASE_URL=<audio API base URL>
   ```

3. To use Export, run Anki with the [AnkiConnect](https://ankiweb.net/shared/info/2055492159) add-on:
   - Add `https://korean.dict.naver.com` to `webCorsOriginList` in the add-on's config.
   - Have a deck named `Korean::Brock` and a note type named `Korean Vocab`. The defaults and field names are in `src/utils/createAnkiCard.ts` and `src/entrypoints/content/Main.tsx`.

## Running

```sh
pnpm dev          # Chrome, with hot reload
pnpm dev:firefox  # Firefox
```

This opens a browser with the extension loaded. Then visit a word's page on Naver Korean Dictionary.

For a production build, run `pnpm build` and load `.output/chrome-mv3` as an unpacked extension from `chrome://extensions` (with Developer mode on).

Other scripts: `pnpm compile` type-checks, and `pnpm zip` packages the extension. `build` and `zip` also have `:firefox` variants.
