# ONE — Universal C1 Profile Card candidate after independent review

Status: corrected repository source and local qualification; no Registry admission, installation, deployment or hosted acceptance. Kario's independent review covers immutable revision `36fe0fa3aeab83bfe63cdb1b0cecd7a9bd308bab`, not the corrected successor. Its original 59-check evidence remains at that revision. Existing MGS/private standing is preserved; C2 entry and execution remain held.

Start with `FORMATION-INPUTS.json`, then the candidate contract, presented directory PAC and detached formation identity in `supabase/proposals/c1-profile-cards/`. States such as registered/effective/public-release inside the presented document are intended admission postconditions. The identity record explicitly says candidate/not admitted. Resolve the exact published Git commit and run `node scripts/verify-profile-card-package.mjs` before pickup. Source/evidence custody is the repository; Registry establishes standing; CanCom transports references/returns. Drive delivery copies are supplemental transfer history only.

## One registered mechanism, independently held sources

The persistent participant ProfilePAC is the source. Its exact current owner-authorized Registry decision is the active scoped carrier consumed by the reader. One shared directory contract and existing FREE selector resolve any qualified number of profiles; no participant list is embedded, private sources remain individually held, and adding/removing a profile requires no per-profile runtime change. No new environment, SRC store or duplicate FREE framework is introduced.

The proposed receiving root is the observed effective C1 Connect root, `c3envpac_c1me_v0_1` / `env_c3_community_connect`. The candidate uses active `pac_schema_c3webpac_v1_1`, matching the registered shared C1 source. The newer v1.2 evaluator is Welcome-specific; its restrictions are not removed or bypassed. Existing DesignPAC identity is preserved; its proposed use in this actual public layout remains subject to applicable independent design/target review.

The reader rechecks effective source/version, exact native registration integrity, unique source, C1 owner/EnvPAC/current standing, owner grant/fingerprint/expiry, exact consent, registered contract, selected fields and withdrawal. It returns C1 source-verification evidence with `C2_authorized:false`; rendering does not certify full C1 MGS, mint CURRENT or grant C2 access.

## Kario review corrections

`KARIO-REVIEW-36fe0fa3.md` preserves the exact returned bytes and `KARIO-REVIEW-CUSTODY.json` their hash. Its reviewed manifest digest and all 47 inputs were independently recomputed and match. The raw review's trailing whitespace is preserved through a file-specific `.gitattributes` exception; no other source formatting rule is disabled. `KARIO-REVIEW-RESPONSE.md` maps findings, corrections, evidence and unresolved gates.

The public client now sends explicit `public_listing_intent` with protocol, contract key, public/listed scope and continuing lifetime. Review/approval/authorization additionally bind the exact current registered contract hash. The protected writer verifies this wire data. Old requests continue to prepare/record only the original private proposal and cannot authorize a public listing, even with a freshly observed public scope hash. Private receipts and bounded expiry remain byte-equivalent. New public authorization cannot be inferred from server-added response fields.

Continuing public consent is an **explicit proposed contract**, not an assumed elevation of old private evidence. It requires `authorization_lifetime:continuing_while_qualified` and the new protocol to be admitted in the Registry before it can operate. Browser-session expiry is decision-invocation provenance; it is not the new public listing's expiry. New decisions still require fresh authenticated occupation. Live source/qualification/current/owner grant, genuine grant expiry, contract standing and withdrawal remain binding. Existing private decisions retain their original bounded rules. Authenticated withdrawal requires no renewed public consent and still works while the public contract is held.

Public output exposes a scoped opaque `public_handle` and selected public-card digest, not private PAC keys, registration hashes, authorization references, grant/session identity, original media or unselected fields. Handles/cursors are correlation metadata, not credentials or a promise of cryptographic unlinkability. The proposed public contract explicitly names this disclosure policy.

The directory accumulates last-rendered pages until refresh/close. Fresh resolution refuses withdrawn cards; refresh/error handling clears prior results. UI text explains that withdrawal cannot recall public copies already viewed or saved. Actual target refresh, mobile/desktop layout, selected-field/image parity and accessibility remain to be accepted.

## Implementation and permission boundary

- `reader.sql`: bounded read adapter over the unchanged `free_resolve_pac_encounter_v1`.
- `contract-reader.sql`: private, exact-contract bridge for the existing consent writer. Live readback showed that writer has neither Registry table SELECT nor generic FREE EXECUTE. Those broad grants remain absent; ordinary authenticated callers cannot invoke the bridge directly.
- `owner-decision.post.sql`: corrected existing native decision entry, retaining protected identity, review order, replay, withdrawal and persistence rails. Legacy private behavior is separate from the new explicit public protocol.
- `functions/api/c3-field-profile-cards.ts`: fixed registered FREE locator, bounded opaque cursor, allowlisted response, no-store and no caller-supplied authority.
- `UniversalProfileCards.tsx`: pavilion browsing, pagination, refresh and held/empty states. React renders text as text.
- `profile-card-consent-protocol.mjs`: shared tested public-intent wire used by the native UI overlay and actual-function regression driver.
- `owner-consent.patch` plus exact TSX pre/post sources: later native owner UI correction. Verify the exact preimage hash and use `git apply --unidiff-zero`; local application reproduces the postimage byte-for-byte. This checkout predates that panel. The corrected overlay is syntax-checked but is **not yet integrated in the actual later shared target assembly**. Missing/older public receivers fall back to private read/withdraw controls, with public authorization disabled.

`FORWARD.review.sql` checks original native preimage, owner/ACL and absent-adapter collisions. It is not authority. `RECOVERY.review.sql` restores the predecessor only before new universal-card decisions exist; afterward it refuses backward recovery. Hold the admitted directory/contract through its applicable authority and use forward recovery while preserving evidence. Do not delete consent/history/CURRENT to force rollback. `READBACK.sql` supplies read-only target correspondence.

## Reproducible evidence and limits

```
node scripts/qualify-profile-card-reader.mjs
node scripts/qualify-profile-card-chain.mjs
node_modules/.bin/tsx --test functions/_lib/profile-cards.test.ts functions/api/c3-field-profile-cards.test.ts src/c3_field_connect/profile-card-consent-protocol.test.ts
node scripts/qualify-profile-card-formation.mjs
node scripts/verify-profile-card-package.mjs
```

The reader/install/recovery suite exercises one and 1,000 profiles, deterministic opaque-handle pagination, refusal cases and history-safe recovery. Its original qualified-provider inputs are explicit synthetic test doubles. The actual-function suite uses recovered FREE, native ProfilePAC integrity, owner reader/context, review hashing and decision-head functions, plus the corrected consent writer. It covers stale old-client protocol, exact public intent, private receipt preservation/expiry, continuing consent across browser expiry/renewal, safe withdrawal, isolation, integrity and CURRENT lineage. Its provider response remains synthetic and the tables catalog-shaped, with explicit fixture grants. It does not qualify actual JWT/provider identity, full production constraints/RLS or hosted participant behavior.

The actual-function fixture's SHA-256 compatibility shim uses PostgreSQL's built-in SHA-256. Unused unrelated review/schema branches deliberately throw rather than simulate PASS. Formation checks use the actual registered C1 schema/path/rule bodies, exact repository bytes and PostgreSQL JSONB hashes. C1 schema PASS is not independent public-design acceptance, NotChazz authorization or registration.

Focused TypeScript, consent-overlay syntax and the application build pass. The application build uses its public fallback environment and does not include the later native overlay. Existing unrelated build warnings are retained. Current recorded results and counts are in MANIFEST.json; the reviewed historical 59-check revision remains separately pinned.

The presented candidate is deterministically built from corrected committed formation source `6ec4cf82c4391fd3182a0332c2bb831f033b4412`:

```
node scripts/build-profile-card-presented.mjs 6ec4cf82c4391fd3182a0332c2bb831f033b4412
```

Its detached identity holds the updated document, contract, projection and source-byte hashes. Earlier `d380...` and `30f757...` digests belong to the reviewed predecessor and authorize no successor effect.

## Remaining native passage

The live new-directory readback remains DNR / `registered_snapshot_not_resolved`, with no admitted contract or installed adapter observed. Native registration entry points and their guarded source are retained in `native-registration-path-source.json`. Their existence is not authority; Welcome-specific identities/dispositions cannot be retargeted.

Continue the existing governed work line without inventing a new OAR2. Resolve independent re-review, the applicable determination/admission of the continuing-consent and public-metadata contract, and exact source/review/Operator/invocation/effect references for the corrected hashes. Use the existing protected Source/System registration passage to admit the contract and directory PAC/receipt/model/CURRENT/FREE correspondence. Then integrate the actual target consent UI and obtain bounded installation/deployment authority and actual-provider live evidence. No direct SQL insertion, self-issued identity or participant browser session substitutes for this authority.

ACT — Source/schema and targeted local corrections are evidenced. DNR — corrected-revision independent acceptance, native admission, target UI/provider/RLS and hosted acceptance remain open. HLD — no release-ready merge, Registry write, grant, production installation or deployment; C2 held.
