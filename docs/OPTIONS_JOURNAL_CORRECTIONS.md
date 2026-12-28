# Options journal correction batches

`lib/options/journal/corrections.ts` derives a corrected read model without
changing the original [trade journal](OPTIONS_JOURNAL.md) entries. It is an
accounting operation only. No UI, storage, user collection, or audit retention
policy is enabled.

An append-only correction record has `v: 1`, a unique `id`, the same
`journalId`, a UTC `recordedAt`, and one or more `changes`. Each change
references an original event by `targetId` and specifies an action:

- `void`: exclude the original from the effective stream.
- `replace`: use the supplied accounting fields in `replacement`. The event
  keeps its original ID, scope, effective timestamp, and event kind. Include
  the complete accounting payload, with no identity fields.
- `restore`: use the original event, not the most recent replacement.

Each batch has at most one change per target. The original trade stream and
every intermediate corrected stream must reconcile. For example, voiding a
call opening without also removing the assignment that references it fails.
Both can be voided together in one batch, with no partial result if replay
fails. Identical normalized correction retries are no-ops; conflicting IDs
are rejected. Corrections are applied in recorded order. The result is a
current corrected view, not a reconstruction of what a user knew at a past date.

Before accepting real records, append transactions must serialize competing
updates, enforce journal ownership and uniqueness on the server, and store
both the original and the correction. Revalidate under that transaction,
show the effect before confirmation, and measure replay cost on representative
history before choosing a storage or snapshot strategy. Server authorization,
correction UI, imports, and data retention are separate work.
