import type { AnkiRpcError } from "./types";

/**
 * - `unreachable`: no connection could be made, most likely because Anki isn't running
 * - `rejected`: Anki received the request and returned an error
 * - `unexpected`: something replied, but not with a valid Anki response
 */
export type AnkiErrorKind = "unreachable" | "rejected" | "unexpected";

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
