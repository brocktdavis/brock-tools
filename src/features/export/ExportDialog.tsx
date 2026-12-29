import { Fragment, useEffect, useState, type FormEvent } from "react";

import { Dialog } from "@/components/Dialog";
import { useStoredItem } from "@/hooks/useStoredItem";
import { isAnkiError } from "@/lib/anki/errors";
import { sendMessage } from "@/lib/messaging";
import type { WordEntry } from "@/lib/naver";
import { cachedDecks, cachedNoteTypes } from "@/lib/storage/ankiCache";
import {
  preferences as preferenceStore,
  updatePreferences,
  type NoteTypePreference,
} from "@/lib/storage/preferences";

import { createDraftFields, toAnkiFields } from "./fieldMapping";

import "./ExportDialog.css";

type ExportDialogProps = {
  entry: WordEntry;
  onClose: () => void;
};

type SubmitState =
  | { status: "idle" | "submitting" | "created" }
  | { status: "failed"; message: string };

/** Clearer wording for the issues an export can run into. Others use Anki's own message. */
const ISSUE_MESSAGES: Record<string, string> = {
  duplicate: "Anki already has a note of this type with the same first field.",
  emptyFirstField: "The note type's first field is empty.",
  emptyQuestions: "The front of every card would be empty.",
};

const describeError = (error: unknown) => {
  if (isAnkiError(error) && error.kind === "unreachable") {
    return "Could not connect to Anki. Is it running?";
  }
  if (isAnkiError(error) && error.kind === "rejected") {
    const issues = error.rpc?.data?.details?.issues;
    if (issues?.length) {
      return issues.map((issue) => ISSUE_MESSAGES[issue.type] ?? issue.message).join(" ");
    }
    return `Anki rejected the note: ${error.message}. If you changed this note type in Anki, reload its fields in the extension's popup.`;
  }
  return `Could not create the note: ${error instanceof Error ? error.message : String(error)}`;
};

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
  const noteTypes = allNoteTypes?.filter(({ id }) => isSetUp(preferences?.noteTypesById[id]));

  const [ chosenDeckId, setChosenDeckId ] = useState<string>();
  const [ chosenNoteTypeId, setChosenNoteTypeId ] = useState<string>();
  const [ refreshFailed, setRefreshFailed ] = useState(false);
  const [ submitState, setSubmitState ] = useState<SubmitState>({ status: "idle" });

  const deckId = firstAvailable(decks, chosenDeckId, preferences?.defaultDeckId);
  const noteTypeId = firstAvailable(noteTypes, chosenNoteTypeId, preferences?.defaultNoteTypeId);
  const nothingSetUp = preferences && noteTypes?.length === 0;

  const noteType = preferences?.noteTypesById[noteTypeId];
  const draftFields = noteType && createDraftFields(entry, noteType);

  const created = submitState.status === "created";
  const locked = created || submitState.status === "submitting";

  // The lists come from storage, so they update by themselves once this finishes
  useEffect(() => {
    sendMessage("refreshAnkiCache").catch((error) => {
      console.warn("Could not refresh decks and note types.", error);
      setRefreshFailed(true);
    });
  }, []);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (locked || !draftFields) return;
    setSubmitState({ status: "submitting" });

    try {
      await sendMessage("createNote", { deckId, noteTypeId, fields: toAnkiFields(draftFields) });
    } catch (error) {
      console.error("Could not create the note.", error);
      setSubmitState({ status: "failed", message: describeError(error) });
      return;
    }
    setSubmitState({ status: "created" });

    // The note exists by now, so failing to remember the choices isn't an export failure
    updatePreferences({ defaultDeckId: deckId, defaultNoteTypeId: noteTypeId })
      .catch((error) => console.warn("Could not save the chosen deck and note type.", error));
  };

  return (
    <Dialog title="Export to Anki" onClose={onClose}>
      <form className="export-form" onSubmit={onSubmit}>
        {refreshFailed && (
          <p className="export-message">
            Could not refresh from Anki. These lists may be out of date.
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
              onChange={(e) => setChosenNoteTypeId(e.target.value)}
            >
              <option value="" disabled>Select a note type</option>
              {noteTypes?.map((noteType) => (
                <option key={noteType.id} value={noteType.id}>{noteType.name}</option>
              ))}
            </select>
          </label>
        )}

        {draftFields && (
          <dl className="export-entry">
            {Object.entries(draftFields).map(([ ankiFieldName, text ]) => (
              <Fragment key={ankiFieldName}>
                <dt>{ankiFieldName}</dt>
                <dd>{text || <span className="export-empty">Empty</span>}</dd>
              </Fragment>
            ))}
          </dl>
        )}

        {submitState.status === "failed" && (
          <p className="export-message export-error" role="alert">{submitState.message}</p>
        )}
        {created && <p className="export-message" role="status">Note created.</p>}

        <div className="export-actions">
          <button type="button" className="action-btn" onClick={onClose}>
            {created ? "Close" : "Cancel"}
          </button>
          {!created && (
            <button type="submit" className="action-btn" disabled={locked || !draftFields}>
              {locked ? "Creating…" : "Create note"}
            </button>
          )}
        </div>
      </form>
    </Dialog>
  );
};
