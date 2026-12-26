import { storage } from '#imports';

export interface Preferences {
  defaultDeckId: string;
  defaultNoteTypeId: string;
}

export const preferences = storage.defineItem<Preferences>("sync:preferences", {
  fallback: { defaultDeckId: "", defaultNoteTypeId: "" },
  version: 1,
});
