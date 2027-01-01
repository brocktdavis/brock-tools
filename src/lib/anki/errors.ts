import type { AnkiRpcError } from "./types";

/**
 * - `unreachable`: no connection could be made. Anki isn't running, or doesn't have AnkiConnect
 * - `forbidden`: AnkiConnect's CORS setting doesn't allow this extension
 * - `rejected`: Anki received the request and returned an error
 * - `unexpected`: something replied, but not with a valid Anki response
 */
export type AnkiErrorKind = "unreachable" | "forbidden" | "rejected" | "unexpected";

export class AnkiError extends Error {
  override name = "AnkiError";
  kind: AnkiErrorKind;
  /** The error object Anki returned, when `kind` is `rejected`. */
  rpc?: AnkiRpcError;

  constructor(kind: AnkiErrorKind, message: string, options?: { cause?: unknown; rpc?: AnkiRpcError }) {
    super(message, { cause: options?.cause });
    this.kind = kind;
    this.rpc = options?.rpc;
  }
}

/** Use instead of `instanceof`, which fails for errors that were sent between extension contexts. */
export const isAnkiError = (error: unknown): error is AnkiError =>
  error instanceof Error && error.name === "AnkiError" && "kind" in error;

/** Why a call to Anki failed, and what to do about it. */
export const describeAnkiError = (error: unknown): string => {
  const message = error instanceof Error ? error.message : String(error);
  switch (isAnkiError(error) ? error.kind : undefined) {
    case "unreachable":
      return "Could not connect to Anki. Check that it's running and has the AnkiConnect add-on.";
    case "forbidden":
      return 'AnkiConnect is blocking this extension. In Anki, open Tools → Add-ons → AnkiConnect → Config and add "http://localhost" to webCorsOriginList.';
    case "rejected":
      return `Anki returned an error: ${message}`;
    case "unexpected":
      return `AnkiConnect sent an unexpected reply (${message}). Check that it's up to date.`;
    default:
      return `Something went wrong: ${message}`;
  }
};
