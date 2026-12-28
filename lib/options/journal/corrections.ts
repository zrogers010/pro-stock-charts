import { journalId, journalTimestamp, readJournalEvent, type JournalEvent } from "./events";
import { replayTradeJournal } from "./ledger";

type Original = { event: JournalEvent; payload: unknown };
type CorrectionError = "invalid-correction" | "wrong-journal" | "id-conflict" | "out-of-order" | "unknown-target" |
  "target-not-yet-effective" | "invalid-replacement" | "imbalanced-journal";

type Change = { action: "void" | "restore"; targetId: string } |
  { action: "replace"; targetId: string; replacement: JournalEvent; payload: unknown };
type Receipt = { id: string; recordedAt: string; changes: Pick<Change, "action" | "targetId">[] };

function record(input: unknown): Record<string, unknown> | null {
  return input !== null && typeof input === "object" && !Array.isArray(input) ? input as Record<string, unknown> : null;
}

function fail(reason: CorrectionError, index: number) {
  return { ok: false as const, phase: "corrections" as const, reason, correctionIndex: index };
}

/**
 * Replay immutable journal events plus separately appended correction batches. Originals remain intact.
 * The caller must transactionally check this result before storing a new batch, and must enforce account ownership.
 */
export function replayAuditedJournal(scope: string, events: readonly unknown[], corrections: readonly unknown[]) {
  const initial = replayTradeJournal(scope, events);
  if (!initial.ok) return { ...initial, phase: "events" as const };
  let state = initial.value;
  const audit: Receipt[] = [];
  if (!corrections.length) return { ok: true as const, value: state, audit };

  const originals = new Map<string, Original>();
  const effective = new Map<string, unknown>();
  for (const payload of events) {
    // The full event stream was validated above; retain the first payload of an equivalent retry.
    const event = readJournalEvent(payload)!;
    if (!originals.has(event.id)) {
      originals.set(event.id, { event, payload });
      effective.set(event.id, payload);
    }
  }

  const accepted = new Map<string, string>();
  let lastRecordedAt: string | null = null;
  for (const [index, raw] of corrections.entries()) {
    const row = record(raw);
    if (!row || row.v !== 1) return fail("invalid-correction", index);
    const id = journalId(row.id);
    const journal = journalId(row.journalId);
    const recordedAt = journalTimestamp(row.recordedAt);
    if (!id || !journal || !recordedAt || !Array.isArray(row.changes) || row.changes.length < 1) {
      return fail("invalid-correction", index);
    }
    if (journal !== scope) return fail("wrong-journal", index);
    if (originals.has(id)) return fail("id-conflict", index);

    const changes: Change[] = [];
    const seen = new Set<string>();
    for (const candidate of row.changes) {
      const change = record(candidate);
      if (!change) return fail("invalid-correction", index);
      const { action } = change;
      const targetId = journalId(change.targetId);
      if (!targetId || seen.has(targetId) || (action !== "void" && action !== "restore" && action !== "replace")) {
        return fail("invalid-correction", index);
      }
      seen.add(targetId);
      const original = originals.get(targetId);
      if (!original) return fail("unknown-target", index);
      if (recordedAt < original.event.at) return fail("target-not-yet-effective", index);
      if (action !== "replace") {
        changes.push({ action, targetId });
        continue;
      }

      const replacementFields = record(change.replacement);
      if (!replacementFields || ["v", "id", "journalId", "at"].some((key) => Object.prototype.hasOwnProperty.call(replacementFields, key))) {
        return fail("invalid-replacement", index);
      }
      const payload = { ...replacementFields, v: 1, id: targetId, journalId: scope, at: original.event.at };
      const replacement = readJournalEvent(payload);
      if (!replacement || replacement.kind !== original.event.kind) return fail("invalid-replacement", index);
      changes.push({ action, targetId, replacement, payload });
    }

    // A batch is an atomic set of changes. Normalizing order also makes equivalent batch retries idempotent.
    changes.sort((a, b) => a.targetId < b.targetId ? -1 : a.targetId > b.targetId ? 1 : 0);
    const signature = JSON.stringify({ recordedAt, changes: changes.map((change) => change.action === "replace"
      ? { action: change.action, targetId: change.targetId, replacement: change.replacement } : change) },
    (_, value: unknown) => typeof value === "bigint" ? value.toString() : value);
    const previous = accepted.get(id);
    if (previous !== undefined) {
      if (previous !== signature) return fail("id-conflict", index);
      continue;
    }
    if (lastRecordedAt !== null && recordedAt < lastRecordedAt) return fail("out-of-order", index);

    for (const change of changes) {
      const payload = change.action === "void" ? null :
        change.action === "replace" ? change.payload : originals.get(change.targetId)!.payload;
      effective.set(change.targetId, payload);
    }
    const replay = replayTradeJournal(scope, Array.from(effective.values()).filter((value) => value !== null));
    if (!replay.ok) return { ...fail("imbalanced-journal", index), replayReason: replay.reason };

    state = replay.value;
    accepted.set(id, signature);
    lastRecordedAt = recordedAt;
    audit.push({ id, recordedAt, changes: changes.map(({ action, targetId }) => ({ action, targetId })) });
  }
  return { ok: true as const, value: state, audit };
}
