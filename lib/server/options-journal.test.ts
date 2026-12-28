import { describe, expect, it, vi } from "vitest";
import { createJournalService, type JournalRepository } from "./options-journal";

type Scope = Parameters<JournalRepository["read"]>[0];
type Stored = NonNullable<Awaited<ReturnType<JournalRepository["read"]>>>;
const alice = { ownerId: "alice", journalId: "journal-a" };
const bob = { ownerId: "bob", journalId: "journal-b" };
const at = "2030-01-10T21:00:00Z";
const buy = { kind: "stock-buy", symbol: "DEMO", shares: 100, price: "20", fee: "1" };
const draft = { eventId: "buy", expectedRevision: 0, at, event: buy };

function fixture(scopes: Scope[] = [alice, bob]) {
  const key = ({ ownerId, journalId }: Scope) => `${ownerId}:${journalId}`;
  const records = new Map<string, Stored>(scopes.map((scope) => [key(scope), { ...scope, revision: 0, events: [] }]));
  const read = vi.fn<JournalRepository["read"]>(async (scope) => {
    const stored = records.get(key(scope));
    return stored ? structuredClone(stored) : null;
  });
  const appendIfCurrent = vi.fn<JournalRepository["appendIfCurrent"]>(async (scope, revision, event) => {
    const stored = records.get(key(scope));
    if (!stored) return "not-found";
    if (stored.revision !== revision) return "revision-conflict";
    records.set(key(scope), { ...stored, revision: revision + 1, events: [...stored.events, structuredClone(event)] });
    return "appended";
  });
  return { read, appendIfCurrent };
}

describe("private journal application boundary", () => {
  it("does not touch storage for unauthenticated sessions or accept a body-supplied owner ID", async () => {
    const repository = fixture();
    const anonymous = createJournalService(repository, async () => null);
    expect(await anonymous.read(alice.journalId)).toEqual({ ok: false, reason: "auth-required" });
    expect(await anonymous.append(alice.journalId, { ...draft, ownerId: alice.ownerId })).toEqual({ ok: false, reason: "auth-required" });
    expect(repository.read).not.toHaveBeenCalled();
    expect(repository.appendIfCurrent).not.toHaveBeenCalled();
  });

  it("does not distinguish another user's journal from a missing journal or trust an incorrectly scoped adapter result", async () => {
    const repository = fixture();
    const service = createJournalService(repository, async () => alice.ownerId);
    expect(await service.read(bob.journalId)).toEqual(await service.read("missing"));
    expect(repository.read).toHaveBeenCalledWith({ ownerId: alice.ownerId, journalId: bob.journalId });
    expect(await service.append(bob.journalId, { ...draft, ownerId: bob.ownerId })).toEqual({ ok: false, reason: "not-found" });
    repository.read.mockResolvedValueOnce({ ...bob, events: [], revision: 0 });
    expect(await service.read(alice.journalId)).toEqual({ ok: false, reason: "not-found" });
    expect(repository.appendIfCurrent).not.toHaveBeenCalled();
  });

  it("keeps overlapping journal and event IDs isolated by owner", async () => {
    const repository = fixture([alice, { ...bob, journalId: alice.journalId }]);
    const a = createJournalService(repository, async () => alice.ownerId);
    const b = createJournalService(repository, async () => bob.ownerId);
    expect(await a.append(alice.journalId, draft)).toMatchObject({ ok: true, revision: 1 });
    expect(await b.read(alice.journalId)).toMatchObject({ ok: true, revision: 0, value: { symbols: [] } });
    expect(await b.append(alice.journalId, { ...draft, event: { ...buy, shares: 20 } })).toMatchObject({ ok: true, revision: 1 });
    expect(await a.read(alice.journalId)).toMatchObject({ ok: true, value: { symbols: [{ shares: BigInt(100) }] } });
    expect(await b.read(alice.journalId)).toMatchObject({ ok: true, value: { symbols: [{ shares: BigInt(20) }] } });
  });

  it("commits only normalized fields, deduplicates equivalent retries, and rejects conflicting retries", async () => {
    const repository = fixture();
    const service = createJournalService(repository, async () => alice.ownerId);
    const request = { ...draft, event: { ...buy, unrelated: "must-not-be-persisted" } };
    expect(await service.append(alice.journalId, request)).toEqual({ ok: true, revision: 1, disposition: "appended" });
    expect(repository.appendIfCurrent).toHaveBeenCalledWith(alice, 0, {
      v: 1, journalId: alice.journalId, id: "buy", at: "2030-01-10T21:00:00.000Z",
      kind: "stock-buy", symbol: "DEMO", shares: 100, price: "20.0000", fee: "1.0000",
    });
    expect(await service.append(alice.journalId, { ...draft, event: { ...buy, price: "20.00" } }))
      .toEqual({ ok: true, revision: 1, disposition: "already-applied" });
    expect(await service.append(alice.journalId, { ...draft, event: { ...buy, price: "21" } })).toEqual({ ok: false, reason: "event-id-conflict" });
    expect(repository.appendIfCurrent).toHaveBeenCalledTimes(1);
  });

  it("rejects malformed, unauthorized, stale, and economically invalid edits before writing", async () => {
    const repository = fixture();
    const service = createJournalService(repository, async () => alice.ownerId);
    expect(await service.append(alice.journalId, { ...draft, expectedRevision: "0" })).toEqual({ ok: false, reason: "bad-request" });
    expect(await service.append(alice.journalId, { ...draft, event: { ...buy, journalId: bob.journalId } }))
      .toEqual({ ok: false, reason: "bad-request" });
    expect(await service.append(alice.journalId, { ...draft, expectedRevision: 1 })).toEqual({ ok: false, reason: "revision-conflict" });
    expect(await service.append(alice.journalId, { ...draft, event: { ...buy, kind: "stock-sell" } }))
      .toEqual({ ok: false, reason: "invalid-event" });
    expect(repository.appendIfCurrent).not.toHaveBeenCalled();
  });

  it("lets one concurrent writer win without overwriting another event", async () => {
    const repository = fixture();
    const service = createJournalService(repository, async () => alice.ownerId);
    const second = { ...draft, eventId: "other-buy" };
    const results = await Promise.all([service.append(alice.journalId, draft), service.append(alice.journalId, second)]);
    expect(results).toContainEqual({ ok: true, revision: 1, disposition: "appended" });
    expect(results).toContainEqual({ ok: false, reason: "revision-conflict" });
    const losingInput = results[0].ok ? second : draft;
    expect(await service.append(alice.journalId, { ...losingInput, expectedRevision: 1 }))
      .toEqual({ ok: true, revision: 2, disposition: "appended" });
    expect(await service.read(alice.journalId)).toMatchObject({ ok: true, revision: 2, value: { symbols: [{ shares: BigInt(200) }] } });
  });

  it("handles ambiguous write outcomes and internal failures without leaking adapter errors", async () => {
    const repository = fixture();
    const service = createJournalService({
      read: repository.read,
      async appendIfCurrent(scope, revision, event) {
        await repository.appendIfCurrent(scope, revision, event);
        throw new Error("transport failed after commit");
      },
    }, async () => alice.ownerId);
    expect(await service.append(alice.journalId, draft)).toEqual({ ok: false, reason: "journal-unavailable" });
    expect(await service.append(alice.journalId, draft)).toEqual({ ok: true, revision: 1, disposition: "already-applied" });
    repository.read.mockRejectedValueOnce(new Error("storage adapter details"));
    expect(await service.read(alice.journalId)).toEqual({ ok: false, reason: "journal-unavailable" });
    repository.read.mockResolvedValueOnce({ ...alice, revision: 1, events: [buy] });
    expect(await service.read(alice.journalId)).toEqual({ ok: false, reason: "journal-unavailable" });
    expect(repository.appendIfCurrent).toHaveBeenCalledTimes(1);
  });
});
