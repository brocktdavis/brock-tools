import { useEffect, useState } from "react";

import { describeAnkiError } from "@/lib/anki/errors";
import type { AnkiNote } from "@/lib/anki/types";
import { sendMessage } from "@/lib/messaging";

import { escapeHtml } from "./fieldMapping";

/** The notes of this type whose word field is exactly `word`. Empty until they load. */
export const useMatchingNotes = (
  noteTypeId: string,
  wordFieldName: string | undefined,
  word: string,
) => {
  const [ matchingNotes, setMatchingNotes ] = useState<AnkiNote[]>([]);
  const [ lookupError, setLookupError ] = useState<string>();

  useEffect(() => {
    setMatchingNotes([]);
    setLookupError(undefined);
    if (!wordFieldName || !word) return;

    let active = true; // false once the note type or word changes, so a late reply is ignored
    sendMessage("findNotesByField", { noteTypeId, fieldName: wordFieldName, value: escapeHtml(word) })
      .then((notes) => active && setMatchingNotes(notes))
      .catch((error) => {
        console.warn("Could not look up matching notes.", error);
        if (active) setLookupError(describeAnkiError(error));
      });
    return () => {
      active = false;
    };
  }, [noteTypeId, wordFieldName, word]);

  return { matchingNotes, lookupError };
};
