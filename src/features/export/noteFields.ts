import type { WordEntry } from "@/lib/naver";

// TODO: replace with a per-note-type mapping. These names only match the "Korean Vocab" note type.
export const buildNoteFields = (entry: WordEntry): Record<string, string | null> => ({
  "Korean": entry.korean,
  "Homonym Index": null,
  "English": entry.english || null,
  "Origin": null,
  "Audio": null,
  "Image": null,
  "Notes": null,
  "Reference Link": entry.link,
});
