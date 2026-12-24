const endpoint = "http://127.0.0.1:8765/api/v1";
const apiKey = null; // Set to the configured apiKey, if enabled.
let nextId = 1;

// Common operations
// profiles.list, collection.get, notes.search (paginated),
// cards.search (paginated), decks.list, decks.get, noteTypes.list
// media.store, media.get, application.navigate

// await call("decks.get", { deck: { id: "1767843255505" } })

export async function call(method: string, params: any = {}) {
  const id = nextId++;
  const headers: any = { "Content-Type": "application/json" };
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
