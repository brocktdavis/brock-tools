import { useEffect, useState } from "react";

import type { AnkiNote } from "@/lib/anki/types";
import { sendMessage } from "@/lib/messaging";

import { escapeHtml } from "./fieldMapping";

const TYPING_PAUSE_MS = 300;

/** The notes of this type whose word field is exactly `word`. Empty until they load. */
export const useMatchingNotes = (
  noteTypeId: string,
  wordFieldName: string | undefined,
  word: string | undefined,
) => {
  const [ matchingNotes, setMatchingNotes ] = useState<AnkiNote[]>([]);

  useEffect(() => {
    setMatchingNotes([]);
    if (!wordFieldName || !word) return;

    let active = true; // false once the note type or word changes, so a late reply is ignored
    const timer = setTimeout(() => {
      sendMessage("findNotesByField", { noteTypeId, fieldName: wordFieldName, value: escapeHtml(word) })
        .then((notes) => active && setMatchingNotes(notes))
        .catch((error) => console.warn("Could not look up matching notes.", error));
    }, TYPING_PAUSE_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [noteTypeId, wordFieldName, word]);

  return matchingNotes;
};
