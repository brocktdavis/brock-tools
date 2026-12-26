import { type AnkiNoteType, type AnkiDeck, type AnkiSearchNoteResponse } from "./types";

if (import.meta.env.DEV) {
  Object.assign(globalThis, { anki: { call, searchAll } });
}

const endpoint = "http://127.0.0.1:8765/api/v1";
const apiKey: string | null = null; // Set to the configured apiKey, if enabled.
let nextId = 1;

// Possible future operations
// profiles.list, collection.get, decks.get, notes.create
// media.store, media.get, application.navigate

async function call<T>(method: string, params: object = {}): Promise<T> {
  const id = nextId++;
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (apiKey !== null) {
    headers.Authorization = `Bearer ${apiKey}`;
  }
  const response = await fetch(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({jsonrpc: "2.0", id, method, params}),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const reply = await response.json();
  if (reply.id !== id) throw new Error("Unexpected response ID");
  if (reply.error) throw Object.assign(new Error(reply.error.message), {rpc: reply.error});
  return reply.result;
}

async function searchAll(method: "notes.search" | "cards.search", query: string) {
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

export const searchNotes = (query: string) => searchAll("notes.search", query);
export const searchCards = (query: string) => searchAll("cards.search", query);

export async function createNote(noteTypeId: string, deckId: string, fields: Record<string, string | null>) {
  return await call("notes.create", {
    noteType: { id: noteTypeId },
    deck: { id: deckId },
    fields,
  });
}
