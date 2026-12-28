# Private options journal pilot — proposed

The current Next.js application runs as a standalone Docker container behind
the public reverse proxy. The repository has no account provider or durable
application database configuration. Do not treat the application image or
container filesystem as durable journal storage. The existing public tools
keep working with neither accounts nor storage.

## What is ready to test

`lib/server/options-journal.ts` defines the account-scoped service and its
repository contract. The future route supplies a verified internal owner ID
from the current request; an owner in request JSON does not authorize anything.
Both lookup and append use the owner and journal ID together. An unowned
journal behaves like a missing journal. Only replay-validated events are written,
and `lib/options/journal/events.ts` serializes only accounting fields.
A normalized retry reuses the event ID and does not append twice. A new append
requires the last observed revision. The repository contract requires atomic
ownership, revision, event insert, and revision update checks; the test fake
is a contract test, not evidence that a database adapter is safe. No route,
real repository, identity provider, or account creation is enabled.

## Recommended pilot design

1. **Identity:** Use a maintained Next.js auth/session library with one
   owner-approved OIDC provider. Map the verified issuer and subject to an
   internal account ID; do not identify an account by editable email or claims
   from the browser. Pilot with an allowlist and no self-serve signup, passwords,
   or email infrastructure. Check ownership on every server operation.
2. **Persistence:** Use PostgreSQL for the first adapter, starting with a
   disposable local instance and fictional data. Keep SQL behind
   `JournalRepository`: a journal key is `(owner_id, journal_id)`, with event ID
   and sequence uniqueness scoped to that key. In one transaction check the
   owner and expected revision, append, and increment the revision; roll back
   both writes on failure. SQLite could be viable on a single durable host, but
   it is not a drop-in replacement for a disposable Docker filesystem. Choose
   an existing or separately backed-up database before considering a paid
   service. The repository does not establish that production has a database.
3. **Private presentation:** `app/layout.tsx` currently loads Google Analytics
   when configured and includes the web-vitals reporter. Mount the journal in
   an isolated document and layout with no tracking scripts; hiding tracking UI
   based on the client pathname won't unload scripts that already ran on the
   public pages. Prove the separation with public-to-private and private-to-public
   navigation in a build with public analytics enabled. Use `private, no-store`
   for journal content, exclude it from the sitemap, avoid sending position
   data in URLs or logs, and require same-origin mutation protection.

## Release order and acceptance

- Implement the isolated layout and session gate first. Verify that a direct
  anonymous request returns no journal data, and that public navigation,
  metadata, analytics, and cache behavior stay unchanged. Do not enable a
  public journal just by merging the shell.
- Implement the PostgreSQL adapter once the target runtime is agreed. Test
  two accounts with the same journal and event IDs, simultaneous writers,
  lost append replies, rollback, and denied cross-account reads and writes
  against the real adapter. Bound request size and replay work from measured
  representative histories before accepting any pilot entries.
- Then connect manual entry, audit corrections, export and deletion behind the
  staff/owner allowlist. Verify backups and restoration with fictional data,
  make restore/deletion behavior explicit, and test that private state never
  reaches shared caches or telemetry. Keep valuation manual until there are
  data rights for a separate feed. Disable the pilot independently of public
  calculators.

Owner decisions before provisioning or accepting data: which login provider to
use; whether an approved durable database and backup destination already exist;
who may join the pilot; and how long private exports and backups are retained.
A provider registration, secret, production migration, or deployment is not
part of the accounting/service work.
