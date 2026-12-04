import { postOnce } from "./idempotency.js";
import { getUserId } from "../auth/token-store.js";

/** Creates a person for the signed-in user. A retry of the same details cannot add them twice. */
export function createPerson({ firstName, lastName, email }) {
  return postOnce(`/user/${encodeURIComponent(getUserId())}/person`, {
    firstName,
    lastName,
    email: email?.trim() || null,
    fullName: `${firstName} ${lastName}`,
  });
}
