import { apiFetch } from "./client.js";

// Creating the same thing twice is the risk when a save succeeds but its reply is lost. Each create
// carries an Idempotency-Key, and the backend runs a key only once. A retry of the same request reuses
// its key; changing anything in the request, or saving again after a success, gets a new one.
const unconfirmed = new Map();

const newKey = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export async function postOnce(path, payload) {
  const body = JSON.stringify(payload);
  const request = `${path}\n${body}`;
  const key = unconfirmed.get(request) ?? newKey();
  unconfirmed.set(request, key);
  const result = await apiFetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": key },
    body,
  });
  unconfirmed.delete(request);
  return result;
}
