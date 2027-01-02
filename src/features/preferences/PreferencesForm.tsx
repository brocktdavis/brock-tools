import { useEffect, useState } from "react";

import { useStoredItem } from "@/hooks/useStoredItem";
import { describeAnkiError } from "@/lib/anki/errors";
import { sendMessage } from "@/lib/messaging";
import { cachedDecks, cachedNoteTypes } from "@/lib/storage/ankiCache";
import {
  isSetUp,
  preferences as preferenceStore,
  saveNoteTypePreference,
  updatePreferences,
  type AnkiFieldMapping,
  type NoteTypePreference,
  type WordEntryKey,
} from "@/lib/storage/preferences";

import { AudioUrlField } from "./AudioUrlField";

import "./PreferencesForm.css";

const WORD_ENTRY_LABELS: Record<WordEntryKey, string> = {
  korean: "Korean",
  homonymIndex: "Homonym index",
  english: "English",
  origin: "Origin",
  audio: "Audio",
  link: "Link",
};

/** Maps each of Anki's current fields, keeping the saved choice for names that still exist. */
const mergeFieldMappings = (
  ankiFieldNames: string[],
  saved: AnkiFieldMapping[] = [],
): AnkiFieldMapping[] =>
  ankiFieldNames.map((ankiFieldName) => ({
    ankiFieldName,
    entryKey: saved.find((mapping) => mapping.ankiFieldName === ankiFieldName)?.entryKey ?? null,
  }));

/** Fetches a note type's fields from Anki and saves them with the existing choices. */
const syncNoteTypePreference = async (noteTypeId: string) => {
  const { id, name, fields } = await sendMessage("getNoteType", noteTypeId);
  const { noteTypesById } = await preferenceStore.getValue();
  await saveNoteTypePreference({
    id,
    name,
    fieldMappings: mergeFieldMappings(
      fields.map((field) => field.name),
      noteTypesById[id]?.fieldMappings,
    ),
  });
};

/** Every change is saved right away, as the popup closes when you click outside it. */
export const PreferencesForm = () => {
  const decks = useStoredItem(cachedDecks);
  const noteTypes = useStoredItem(cachedNoteTypes);
  const preferences = useStoredItem(preferenceStore);

  const [ loadingFields, setLoadingFields ] = useState(false);
  const [ errorMessage, setErrorMessage ] = useState<string>();

  const run = async (action: () => Promise<void>) => {
    setErrorMessage(undefined);
    try {
      await action();
    } catch (error) {
      console.error("Could not update the preferences.", error);
      setErrorMessage(describeAnkiError(error));
    }
  };

  const loadFields = async (id: string) => {
    setLoadingFields(true);
    try {
      await syncNoteTypePreference(id);
    } finally {
      setLoadingFields(false);
    }
  };

  // The lists come from storage, so they update by themselves once this finishes
  useEffect(() => {
    sendMessage("refreshAnkiCache").catch((error) => {
      console.warn("Could not refresh decks and note types.", error);
      setErrorMessage(describeAnkiError(error));
    });
  }, []);

  if (!decks || !noteTypes || !preferences) return null;

  // "" if the saved default was deleted in Anki
  const deckId = decks.find((deck) => deck.id === preferences.defaultDeckId)?.id ?? "";
  const noteTypeId = noteTypes.find(({ id }) => id === preferences.defaultNoteTypeId)?.id ?? "";
  const savedNoteType = preferences.noteTypesById[noteTypeId];
  const nothingSetUp = !Object.values(preferences.noteTypesById).some(isSetUp);

  const onNoteTypeChange = (id: string) =>
    run(async () => {
      await updatePreferences({ defaultNoteTypeId: id });
      if (!preferences.noteTypesById[id]) await loadFields(id);
    });

  const onMappingChange = (noteType: NoteTypePreference, ankiFieldName: string, value: string) =>
    run(() =>
      saveNoteTypePreference({
        ...noteType,
        fieldMappings: noteType.fieldMappings.map((mapping) =>
          mapping.ankiFieldName === ankiFieldName
            ? { ankiFieldName, entryKey: (value || null) as WordEntryKey | null }
            : mapping,
        ),
      }),
    );

  return (
    <div className="preferences-form">
      {nothingSetUp && (
        <section className="preferences-intro">
          <h2>Getting started</h2>
          <ol>
            <li>
              Install the{" "}
              <a href="https://ankiweb.net/shared/info/2055492159" target="_blank" rel="noreferrer">
                AnkiConnect add-on
              </a>{" "}
              in Anki, then restart Anki and keep it open.
            </li>
            <li>Reopen this popup and choose a deck and note type below.</li>
            <li>Choose what fills each Anki field. Use Korean for the word itself.</li>
            <li>
              Open a word on{" "}
              <a href="https://korean.dict.naver.com" target="_blank" rel="noreferrer">
                Naver Korean Dictionary
              </a>{" "}
              and click Export next to it.
            </li>
          </ol>
        </section>
      )}

      <label>
        Default deck
        <select
          value={deckId}
          onChange={(e) => run(() => updatePreferences({ defaultDeckId: e.target.value }))}
        >
          <option value="" disabled>Select a deck</option>
          {decks.map((deck) => (
            <option key={deck.id} value={deck.id}>{deck.name}</option>
          ))}
        </select>
      </label>

      <label>
        Default note type
        <select
          value={noteTypeId}
          disabled={loadingFields}
          onChange={(e) => onNoteTypeChange(e.target.value)}
        >
          <option value="" disabled>Select a note type</option>
          {noteTypes.map((noteType) => (
            <option key={noteType.id} value={noteType.id}>{noteType.name}</option>
          ))}
        </select>
      </label>

      {errorMessage && <p className="preferences-error" role="alert">{errorMessage}</p>}

      {savedNoteType && (
        <fieldset disabled={loadingFields}>
          <legend>Fill each Anki field with</legend>
          {savedNoteType.fieldMappings.map(({ ankiFieldName, entryKey }) => (
            <label key={ankiFieldName}>
              {ankiFieldName}
              <select
                value={entryKey ?? ""}
                onChange={(e) => onMappingChange(savedNoteType, ankiFieldName, e.target.value)}
              >
                <option value="">None</option>
                {Object.entries(WORD_ENTRY_LABELS).map(([ key, label ]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </label>
          ))}
        </fieldset>
      )}

      {noteTypeId && (
        <button type="button" disabled={loadingFields} onClick={() => run(() => loadFields(noteTypeId))}>
          {savedNoteType ? "Reload fields from Anki" : "Load fields from Anki"}
        </button>
      )}

      <AudioUrlField onSave={run} />
    </div>
  );
};
