import { createNote, findNotesByField, getDecks, getNoteTypes, getNoteType, openNoteInBrowse, storeMedia, updateNoteFields } from "@/lib/anki/api";
import { onMessage } from "@/lib/messaging";
import { cachedDecks, cachedNoteTypes } from "@/lib/storage/ankiCache";

/** Fetches everything before writing, so a failure leaves the existing cache as is. */
const refreshAnkiCache = async () => {
  const [ decks, noteTypes ] = await Promise.all([getDecks(), getNoteTypes()]);
  await Promise.all([
    cachedDecks.setValue(decks),
    cachedNoteTypes.setValue(noteTypes),
  ]);
};

export default defineBackground(() => {
  console.log('Hello background!', { id: browser.runtime.id });
  if (import.meta.env.DEV) {
    const modules = import.meta.glob("../{lib,utils}/**/*.ts", { eager: true });
    Object.assign(globalThis, { src: Object.assign({}, ...Object.values(modules)) });
  }

  // Register synchronously so a message that wakes the service worker isn't missed
  onMessage("refreshAnkiCache", () => refreshAnkiCache());
  onMessage("getNoteType", ({ data: noteTypeId }) => getNoteType(noteTypeId));
  onMessage("findNotesByField", ({ data }) => findNotesByField(data.noteTypeId, data.fieldName, data.value));
  onMessage("createNote", ({ data }) =>
    createNote(data.noteTypeId, data.deckId, data.fields, data.allowDuplicate));
  onMessage("updateNoteFields", ({ data }) => updateNoteFields(data.noteId, data.fields));
  onMessage("storeMedia", ({ data }) => storeMedia(data.filename, data.url));
  onMessage("openNoteInBrowse", ({ data: noteId }) => openNoteInBrowse(noteId));

  refreshAnkiCache().catch((error) => {
    console.warn("Could not refresh decks and note types from Anki; keeping the cached ones.", error);
  });
});
