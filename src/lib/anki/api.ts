import { AnkiError } from "./errors";
import { type AnkiCreatedNote, type AnkiNote, type AnkiNoteType, type AnkiDeck, type AnkiSearchNoteResponse, type AnkiNoteTypeDetails, type AnkiOperation } from "./types";

const endpoint = "http://127.0.0.1:8765/api/v1";
const apiKey: string | null = null; // Set to the configured apiKey, if enabled.
let nextId = 1;


export async function call<T>(method: string, params: object = {}): Promise<T> {
  const id = nextId++;
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (apiKey !== null) {
    headers.Authorization = `Bearer ${apiKey}`;
  }
  const response = await fetch(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({jsonrpc: "2.0", id, method, params}),
  }).catch((cause) => {
    throw new AnkiError("unreachable", "Could not connect to Anki", { cause });
  });
  if (response.status === 403) throw new AnkiError("forbidden", "Origin not allowed");
  if (!response.ok) throw new AnkiError("unexpected", `HTTP ${response.status}`);
  const reply = await response.json().catch((cause) => {
    throw new AnkiError("unexpected", "Response was not valid JSON", { cause });
  });
  if (reply.id !== id) throw new AnkiError("unexpected", "Unexpected response ID");
  if (reply.error) throw new AnkiError("rejected", reply.error.message, { rpc: reply.error });
  return reply.result;
}

export async function searchAll(method: "notes.search" | "cards.search", query: string) {
  const ids: string[] = [];
  let cursor: string | undefined;

  do {
    const page: AnkiSearchNoteResponse = await call(method, { query, cursor })
    ids.push(...page.ids);
    cursor = page.nextCursor ?? undefined;
  } while (cursor);

  return ids;
}

export async function getDecks() {
  const result =  await call<AnkiDeck[]>("decks.list");
  return result.filter(deck => deck.id !== "1");
}

export async function getNoteTypes() {
  return (await call<AnkiNoteType[]>("noteTypes.list")).reverse();
}

export async function getNoteType(noteTypeId: string) {
  return await call<AnkiNoteTypeDetails>("noteTypes.get", {
    noteType: { id: noteTypeId },
  });
}

export const searchNotes = (query: string) => searchAll("notes.search", query);
export const searchCards = (query: string) => searchAll("cards.search", query);

/** Escapes quotes and wildcards, for an exact match inside a quoted search term. */
const escapeSearchText = (text: string) => text.replace(/[\\"*_]/g, "\\$&");

/** Finds notes of one type where a field is exactly the given value. */
export async function findNotesByField(noteTypeId: string, fieldName: string, value: string) {
  const ids = await searchNotes(
    `mid:${noteTypeId} "${escapeSearchText(fieldName)}:${escapeSearchText(value)}"`,
  );
  // Items have no result if the note was deleted between the two calls
  const { items } = await call<{ items: { result?: AnkiNote }[] }>("notes.getMany", { ids });
  return items.flatMap(({ result }) => result ?? []);
}

/** Unless duplicates are allowed, Anki rejects a note whose first field matches one of the same type. */
export async function createNote(
  noteTypeId: string,
  deckId: string,
  fields: Record<string, string>,
  allowDuplicate: boolean,
) {
  return await call<AnkiCreatedNote>("notes.create", {
    noteType: { id: noteTypeId },
    deck: { id: deckId },
    fields,
    duplicates: { allow: allowDuplicate },
  });
}

/** Changes only the given fields. It can be undone in Anki. */
export async function updateNoteFields(noteId: string, fields: Record<string, string>) {
  await call("notes.update", { id: noteId, patch: { fields } });
}

/** Calls a method that Anki finishes in the background, and waits for its result. */
async function callAndWait<T>(method: string, params: object): Promise<T> {
  const { operationId } = await call<{ operationId: string }>(method, params);
  while (true) {
    const { state, result, error } = await call<AnkiOperation<T>>("operations.get", { operationId });
    if (result) return result;
    if (state === "failed" || state === "cancelled") {
      throw new AnkiError("rejected", error?.message ?? `${method} ${state}`, { rpc: error });
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
}

/** Has Anki download a file into its media folder. Returns the name it was saved as. */
export async function storeMedia(filename: string, url: string) {
  const media = await callAndWait<{ filename: string }>("media.store", { filename, source: { url } });
  return media.filename;
}

/** Opens Anki's Browse window, showing only this note's cards. */
export async function openNoteInBrowse(noteId: string) {
  await callAndWait("browser.open", { query: `nid:${noteId}` });
}
