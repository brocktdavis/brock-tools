import { defineExtensionMessaging } from "@webext-core/messaging";
import type { AnkiCreatedNote, AnkiNote, AnkiNoteTypeDetails } from "./anki/types";

export interface CreateNoteRequest {
  noteTypeId: string;
  deckId: string;
  fields: Record<string, string>;
  allowDuplicate: boolean;
}

export interface FindNotesByFieldRequest {
  noteTypeId: string;
  fieldName: string;
  value: string;
}

/** Messages handled by the background script. */
interface ProtocolMap {
  /** Reloads the cached decks and note types from Anki. Rejects if Anki can't be reached. */
  refreshAnkiCache(): void;
  getNoteType(noteTypeId: string): AnkiNoteTypeDetails;
  findNotesByField(request: FindNotesByFieldRequest): AnkiNote[];
  createNote(request: CreateNoteRequest): AnkiCreatedNote;
  updateNoteFields(request: { noteId: string; fields: Record<string, string> }): void;
  /** Has Anki download a file. Returns the name it was saved as. */
  storeMedia(request: { filename: string; url: string }): string;
  /** Opens Anki's Browse window, showing only this note's cards. */
  openNoteInBrowse(noteId: string): void;
}

export const { sendMessage, onMessage } = defineExtensionMessaging<ProtocolMap>();
