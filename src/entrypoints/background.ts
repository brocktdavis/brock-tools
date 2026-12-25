import { getDecks, getNoteTypes } from "@/lib/anki/api";
import { cachedDecks, cachedNoteTypes } from "@/lib/store/preferences";

export default defineBackground(() => {
  console.log('Hello background!', { id: browser.runtime.id });
  if (import.meta.env.DEV) {
    const modules = import.meta.glob("../{lib,utils}/**/*.ts", { eager: true });
    Object.assign(globalThis, { src: Object.assign({}, ...Object.values(modules)) });
  }
  getDecks().then((decks) => cachedDecks.setValue(decks));
  getNoteTypes().then((noteTypes) => cachedNoteTypes.setValue(noteTypes));
});