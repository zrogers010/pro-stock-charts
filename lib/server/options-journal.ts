import { journalId, readJournalEvent, writeJournalEvent } from "../options/journal/events";
import { replayTradeJournal } from "../options/journal/ledger";

type JournalScope = { ownerId: string; journalId: string };
type StoredJournal = JournalScope & { revision: number; events: readonly unknown[] };
type AppendOutcome = "appended" | "revision-conflict" | "not-found";

export type JournalRepository = {
  /** Look up by owner AND journal ID. Return an immutable snapshot of the ordered stream. */
  read(scope: JournalScope): Promise<StoredJournal | null>;
  /** Atomically check ownership and revision, insert the event, and increment the revision exactly once. */
  appendIfCurrent(scope: JournalScope, revision: number, event: Record<string, unknown>): Promise<AppendOutcome>;
};

type ErrorCode = "auth-required" | "not-found" | "bad-request" | "invalid-event" | "event-id-conflict" |
  "revision-conflict" | "journal-unavailable";

function fail(reason: ErrorCode) {
  return { ok: false as const, reason };
}

function record(input: unknown): Record<string, unknown> | null {
  return input !== null && typeof input === "object" && !Array.isArray(input) ? input as Record<string, unknown> : null;
}

function revision(value: unknown): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null;
}

/**
 * Server-side application port; no routes, authentication provider or database driver are wired up.
 * The owner resolver must obtain the internal owner ID from a verified request session, never request JSON.
 */
export function createJournalService(repository: JournalRepository, verifiedOwnerForRequest: () => Promise<string | null>) {
  async function load(requestedJournal: unknown) {
    let ownerId: string | null;
    try {
      ownerId = journalId(await verifiedOwnerForRequest());
    } catch {
      return fail("journal-unavailable");
    }
    if (!ownerId) return fail("auth-required");
    const id = journalId(requestedJournal);
    if (!id) return fail("not-found");
    const scope = { ownerId, journalId: id };
    let stored: StoredJournal | null;
    try {
      stored = await repository.read(scope);
    } catch {
      return fail("journal-unavailable");
    }
    if (!stored || stored.ownerId !== scope.ownerId || stored.journalId !== scope.journalId) return fail("not-found");
    if (revision(stored.revision) === null || !Array.isArray(stored.events)) return fail("journal-unavailable");
    const replay = replayTradeJournal(scope.journalId, stored.events);
    if (!replay.ok) return fail("journal-unavailable");
    return { ok: true as const, scope, stored, value: replay.value };
  }

  return {
    async read(requestedJournal: unknown) {
      const current = await load(requestedJournal);
      if (!current.ok) return current;
      return { ok: true as const, revision: current.stored.revision, value: current.value };
    },
    async append(requestedJournal: unknown, input: unknown) {
      const current = await load(requestedJournal);
      if (!current.ok) return current;
      const row = record(input);
      const payload = record(row?.event);
      const eventId = journalId(row?.eventId);
      const expectedRevision = revision(row?.expectedRevision);
      if (!row || !eventId || expectedRevision === null || !payload ||
        ["id", "v", "at", "journalId", "ownerId"].some((key) => Object.prototype.hasOwnProperty.call(payload, key))) {
        return fail("bad-request");
      }

      const { scope, stored } = current;
      const candidate = readJournalEvent({ ...payload, v: 1, id: eventId, at: row.at, journalId: scope.journalId });
      if (!candidate) return fail("invalid-event");
      const event = writeJournalEvent(candidate);
      const existingId = stored.events.some((existing) => record(existing)?.id === eventId);
      if (!existingId && stored.revision !== expectedRevision) return fail("revision-conflict");
      const projected = replayTradeJournal(scope.journalId, [...stored.events, event]);
      if (!projected.ok) {
        return fail(projected.reason === "event-id-conflict" ? "event-id-conflict" : "invalid-event");
      }
      if (projected.value.appliedEvents === current.value.appliedEvents) {
        return { ok: true as const, revision: stored.revision, disposition: "already-applied" as const };
      }
      if (stored.revision === Number.MAX_SAFE_INTEGER) return fail("journal-unavailable");

      try {
        const outcome = await repository.appendIfCurrent(scope, stored.revision, event);
        if (outcome !== "appended") return fail(outcome);
      } catch {
        return fail("journal-unavailable");
      }
      return { ok: true as const, revision: stored.revision + 1, disposition: "appended" as const };
    },
  };
}
