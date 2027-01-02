import { useEffect, useState, type FormEvent } from "react";

import { Dialog } from "@/components/Dialog";
import { useStoredItem } from "@/hooks/useStoredItem";
import { describeAnkiError, isAnkiError } from "@/lib/anki/errors";
import type { AnkiNote } from "@/lib/anki/types";
import { sendMessage } from "@/lib/messaging";
import type { WordEntry } from "@/lib/naver";
import { cachedDecks, cachedNoteTypes } from "@/lib/storage/ankiCache";
import {
  audioBaseUrl,
  preferences as preferenceStore,
  updatePreferences,
  type NoteTypePreference,
  type WordEntryKey,
} from "@/lib/storage/preferences";

import {
  createDraftFields,
  findAnkiFieldName,
  getAudioFilename,
  getNextHomonymIndex,
  htmlToText,
  toAnkiFields,
  toSoundTag,
} from "./fieldMapping";
import { useMatchingNotes } from "./useMatchingNotes";

import "./ExportDialog.css";

type ExportDialogProps = {
  entry: WordEntry;
  onClose: () => void;
};

type SubmitState =
  | { status: "idle" | "submitting" }
  | { status: "failed" | "duplicate"; message: string }
  | { status: "created"; message: string; noteId: string };

/** Clearer wording for the issues an export can run into. Others use Anki's own message. */
const ISSUE_MESSAGES: Record<string, string> = {
  duplicate: "Anki already has a note of this type with the same first field. It may be a homonym.",
  emptyFirstField: "The note type's first field is empty.",
  emptyQuestions: "The front of every card would be empty.",
};

/** Whether being a duplicate is the only reason Anki rejected the note. */
const isDuplicateError = (error: unknown) => {
  const issues = isAnkiError(error) ? error.rpc?.data?.details?.issues : undefined;
  return issues?.length === 1 && issues[0]?.type === "duplicate";
};

const describeCreateError = (error: unknown) => {
  if (isAnkiError(error) && error.kind === "rejected") {
    const issues = error.rpc?.data?.details?.issues;
    if (issues?.length) {
      return issues.map((issue) => ISSUE_MESSAGES[issue.type] ?? issue.message).join(" ");
    }
    return `Anki rejected the note: ${error.message}. If you changed this note type in Anki, reload its fields in the extension's popup.`;
  }
  return `The note was not created. ${describeAnkiError(error)}`;
};

const describeAudioError = (error: unknown) =>
  isAnkiError(error) && error.kind !== "rejected"
    ? describeCreateError(error)
    : `The audio could not be added, so no note was created. Try again, or untick the audio to create it without. ${describeAnkiError(error)}`;

/** The first of the given ids that still exists in Anki, or "" if none do. */
const firstAvailable = (options: { id: string }[] | undefined, ...ids: (string | undefined)[]) =>
  ids.find((id) => options?.some((option) => option.id === id)) ?? "";

/** Picking a note type in the popup saves it with every field empty, which isn't worth exporting. */
const isSetUp = (noteType: NoteTypePreference | undefined) =>
  noteType?.fieldMappings.some(({ entryKey }) => entryKey !== null) ?? false;

export const ExportDialog = ({ entry, onClose }: ExportDialogProps) => {
  const decks = useStoredItem(cachedDecks);
  const allNoteTypes = useStoredItem(cachedNoteTypes);
  const preferences = useStoredItem(preferenceStore);
  const audioBase = useStoredItem(audioBaseUrl);
  const noteTypes = allNoteTypes?.filter(({ id }) => isSetUp(preferences?.noteTypesById[id]));

  const [ chosenDeckId, setChosenDeckId ] = useState<string>();
  const [ chosenNoteTypeId, setChosenNoteTypeId ] = useState<string>();
  const [ editedFields, setEditedFields ] = useState<Record<string, string>>({}); // By field name
  const [ refreshError, setRefreshError ] = useState<string>();
  const [ submitState, setSubmitState ] = useState<SubmitState>({ status: "idle" });

  const deckId = firstAvailable(decks, chosenDeckId, preferences?.defaultDeckId);
  const noteTypeId = firstAvailable(noteTypes, chosenNoteTypeId, preferences?.defaultNoteTypeId);
  const nothingSetUp = preferences && noteTypes?.length === 0;

  const noteType = preferences?.noteTypesById[noteTypeId];
  const wordFieldName = noteType && findAnkiFieldName(noteType, "korean");
  const audioFieldName = noteType && findAnkiFieldName(noteType, "audio");
  const { matchingNotes, lookupError } = useMatchingNotes(noteTypeId, wordFieldName, entry.korean);

  /** One value of a matching note, or "" if this note type has no field for it. */
  const getNoteText = (note: AnkiNote, key: WordEntryKey) => {
    const fieldName = noteType && findAnkiFieldName(noteType, key);
    return htmlToText((fieldName && note.fields[fieldName]) ?? "");
  };

  // Numbered by what's in Anki instead of by Naver, so a word's notes have no gaps
  const homonymIndex = getNextHomonymIndex(
    matchingNotes.map((note) => getNoteText(note, "homonymIndex")),
  );
  const audioFilename = getAudioFilename(entry.korean);
  const audio = audioBase ? toSoundTag(audioFilename) : "";
  const draftFields =
    noteType && createDraftFields({ ...entry, homonymIndex, audio }, noteType, editedFields);

  // When adding another note for a word, the one without an index becomes 1, unless 1 is taken
  const indexFieldName = noteType && findAnkiFieldName(noteType, "homonymIndex");
  const unnumberedNotes = matchingNotes.filter((note) => !getNoteText(note, "homonymIndex"));
  const canNumberOriginal =
    unnumberedNotes.length === 1 &&
    Number.parseInt(draftFields?.[indexFieldName ?? ""] ?? "", 10) > 1 &&
    !matchingNotes.some((note) => Number.parseInt(getNoteText(note, "homonymIndex"), 10) === 1);
  const originalNote = canNumberOriginal ? unnumberedNotes[0] : undefined;

  const created = submitState.status === "created";
  const locked = created || submitState.status === "submitting";

  // The lists come from storage, so they update by themselves once this finishes
  useEffect(() => {
    sendMessage("refreshAnkiCache").catch((error) => {
      console.warn("Could not refresh decks and note types.", error);
      setRefreshError(describeAnkiError(error));
    });
  }, []);

  const submit = async (allowDuplicate: boolean) => {
    if (locked || !draftFields) return;
    setSubmitState({ status: "submitting" });

    const fields = toAnkiFields(draftFields);

    // Done first, so a note is never created with its audio missing. The field is "" if unticked
    if (audioFieldName && fields[audioFieldName]) {
      try {
        if (!audioBase) throw new Error("No audio base URL is set.");
        const url = audioBase + encodeURIComponent(entry.korean);
        const savedAs = await sendMessage("storeMedia", { filename: audioFilename, url });
        fields[audioFieldName] = toSoundTag(savedAs); // Anki may have renamed it
      } catch (error) {
        console.error("Could not add the audio.", error);
        setSubmitState({ status: "failed", message: describeAudioError(error) });
        return;
      }
    }

    let noteId: string;
    try {
      ({ noteId } = await sendMessage("createNote", { deckId, noteTypeId, fields, allowDuplicate }));
    } catch (error) {
      if (isDuplicateError(error)) {
        setSubmitState({ status: "duplicate", message: describeCreateError(error) });
        return;
      }
      console.error("Could not create the note.", error);
      setSubmitState({ status: "failed", message: describeCreateError(error) });
      return;
    }

    let message = "Note created.";
    if (allowDuplicate && originalNote && indexFieldName) {
      try {
        await sendMessage("updateNoteFields", {
          noteId: originalNote.id,
          fields: { [indexFieldName]: "1" },
        });
      } catch (error) {
        console.error("Could not number the original note.", error);
        message = `Note created, but the existing one could not be numbered 1. ${describeAnkiError(error)}`;
      }
    }
    setSubmitState({ status: "created", message, noteId });

    // The note exists by now, so failing to remember the choices isn't an export failure
    updatePreferences({ defaultDeckId: deckId, defaultNoteTypeId: noteTypeId })
      .catch((error) => console.warn("Could not save the chosen deck and note type.", error));
  };

  const openInAnki = async (noteId: string) => {
    try {
      await sendMessage("openNoteInBrowse", noteId);
    } catch (error) {
      console.error("Could not open the note.", error);
      const message = `Note created, but it could not be opened. ${describeAnkiError(error)}`;
      setSubmitState({ status: "created", message, noteId });
    }
  };

  const onFieldEdit = (ankiFieldName: string, text: string) => {
    setEditedFields((edited) => ({ ...edited, [ankiFieldName]: text }));
    setSubmitState({ status: "idle" }); // Any warning was about the previous text
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    submit(false);
  };

  return (
    <Dialog title="Export to Anki" onClose={onClose}>
      <form className="export-form" onSubmit={onSubmit}>
        {refreshError ? (
          <p className="export-message export-error" role="alert">
            {refreshError} The lists below may be out of date.
          </p>
        ) : lookupError && (
          <p className="export-message export-error" role="alert">
            Could not check for existing notes. {lookupError}
          </p>
        )}

        <label>
          Deck
          <select
            required
            disabled={locked}
            value={deckId}
            onChange={(e) => setChosenDeckId(e.target.value)}
          >
            <option value="" disabled>Select a deck</option>
            {decks?.map((deck) => (
              <option key={deck.id} value={deck.id}>{deck.name}</option>
            ))}
          </select>
        </label>

        {nothingSetUp ? (
          <p className="export-message">
            No note types are set up yet. Open the extension's popup and choose what fills each field.
          </p>
        ) : (
          <label>
            Note type
            <select
              required
              disabled={locked}
              value={noteTypeId}
              onChange={(e) => {
                setChosenNoteTypeId(e.target.value);
                setEditedFields({});
                setSubmitState({ status: "idle" }); // Any warning was about the previous note type
              }}
            >
              <option value="" disabled>Select a note type</option>
              {noteTypes?.map((noteType) => (
                <option key={noteType.id} value={noteType.id}>{noteType.name}</option>
              ))}
            </select>
          </label>
        )}

        {draftFields && (
          <div className="export-entry">
            {Object.entries(draftFields).map(([ ankiFieldName, text ]) => (
              <label key={ankiFieldName}>
                {ankiFieldName}
                {ankiFieldName === audioFieldName ? (
                  <span>
                    <input
                      type="checkbox"
                      disabled={locked || !audioBase}
                      checked={text !== ""}
                      onChange={(e) => onFieldEdit(ankiFieldName, e.target.checked ? audio : "")}
                    />{" "}
                    {audioBase ? "Include audio" : "No audio: set an audio base URL in the extension's popup"}
                  </span>
                ) : (
                  <textarea
                    rows={1}
                    readOnly={ankiFieldName === wordFieldName} // The matches, index and audio are for this word
                    disabled={locked}
                    value={text}
                    onChange={(e) => onFieldEdit(ankiFieldName, e.target.value)}
                  />
                )}
              </label>
            ))}
          </div>
        )}

        {!created && matchingNotes.length > 0 && (
          <div className="export-matches">
            Already in Anki:
            <ul>
              {matchingNotes.map((note) => (
                <li key={note.id}>
                  {entry.korean}<sup>{getNoteText(note, "homonymIndex")}</sup>{" "}
                  {getNoteText(note, "english") || "(no English)"}
                  {getNoteText(note, "link") === entry.link && " (this entry)"}
                </li>
              ))}
            </ul>
          </div>
        )}

        {submitState.status === "failed" && (
          <p className="export-message export-error" role="alert">{submitState.message}</p>
        )}
        {/* Separate from "Create note", so double-clicking that can't create a duplicate */}
        {submitState.status === "duplicate" && (
          <div className="export-duplicate" role="alert">
            <p className="export-message">
              {submitState.message}
              {originalNote && " Creating this note will also number the existing one 1."}
            </p>
            <button type="button" className="action-btn" onClick={() => submit(true)}>
              Create anyway
            </button>
          </div>
        )}
        {submitState.status === "created" && (
          <p className="export-message" role="status">{submitState.message}</p>
        )}

        <div className="export-actions">
          <button type="button" className="action-btn" onClick={onClose}>
            {created ? "Close" : "Cancel"}
          </button>
          {submitState.status === "created" && (
            <button type="button" className="action-btn" onClick={() => openInAnki(submitState.noteId)}>
              Open in Anki
            </button>
          )}
          {!created && (
            <button
              type="submit"
              className="action-btn"
              disabled={locked || !draftFields || submitState.status === "duplicate"}
            >
              {locked ? "Creating…" : "Create note"}
            </button>
          )}
        </div>
      </form>
    </Dialog>
  );
};
