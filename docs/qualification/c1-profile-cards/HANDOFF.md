# Handoff — C1 universal Profile Card, PR115

## Start here

User requested handoff due to usage exhaustion. Resume this same governed work; do not restart architecture or reconstruct the historical baseline.

- Repository: c3codex/c3-Field; branch codex/c1-universal-profile-cards; draft PR https://github.com/c3codex/c3-Field/pull/115.
- Implementation revision before this handoff: 6cb651a13f92ec9c3eed7cbe7743b1886c95ff63, published. Review and implementation are repository-custodied. CanCom carries reference/return cards only; Drive is not canonical PAC/source custody.
- IMPORTANT: latest actual-chain-results.json says passed=false. The source package verifier therefore fails. Do not merge/release or report all checks passed. The shell continued past that failed verification to commit/push 6cb651a1; this was an execution-control mistake. Use fail-fast commands or inspect every exit before further publication.

## Governing scope and user corrections

This is the qualified Registrar work thread, not an external Chazz handoff dependency. User authorized creating the ability and publishing its source/review candidate in the repository. C1ME_env operational qualification, production readiness and bounded live testing are the objective. The persistent PAC is SRC custody; SRC1 is the active carrier and Registry record for C1 authority. The Profile Card is universal: one or 1,000 independently occupied environments use the same record-driven FREE mechanism. C2 progression/passage is separately identified and held; do not make C2 receiving or autonomous Baby Chazz a prerequisite for C1 qualification. Preserve identity, original CURRENT, PACs, private evidence, admitted MGS/runtime standing, and participant sovereignty. No reset, duplicate FREE framework or fabricated native identity. No new OAR2 is requested by Kario's review.

No production Registry mutation, grant, installation, deployment or actual participant operation was performed. Source publication/draft PR is not native admission or effect authority. Actual target UI/provider/RLS/hosted acceptance and independent re-review remain held.

## Independent review and corrective work

Kario's exact review is KARIO-REVIEW-36fe0fa3.md, raw SHA256 0ef718e5e68df3b5d8835485bacd16016e2c146929dd0eb8364f2d433c376429; metadata in KARIO-REVIEW-CUSTODY.json. It reviewed 36fe0fa3aeab83bfe63cdb1b0cecd7a9bd308bab. Its manifest SHA and all 47 original inputs were independently recomputed and match. Original 59 local checks remain at that immutable revision; reviewer did not independently rerun them. Review is technical/documentary, not native Registrar admission, GitHub approval or deployment AUTH.

Kario blocking findings:
1. Old and new UI used identical wire payloads, allowing a stale UI with nonprojection wording to authorize the server-created public scope.
2. Durable public consent inherited transient provider-session expiry; continuing authority needed explicit contract resolution.
Additional boundaries: public-safe metadata, pagination/withdrawal semantics, actual target UI/layout/design/consent acceptance.

Implemented candidate corrections (see KARIO-REVIEW-RESPONSE.md):
- New explicit public_listing_intent protocol, exact contract key/hash, public/listed scope and continuing lifetime validated by protected server on review/approval/authorize. Old request shape retains original private proposal semantics and cannot list publicly.
- New public lifetime is explicitly PROPOSED as continuing_while_qualified and requires actual contract admission. Legacy private decisions keep original bounded expiry. Fresh authentication remains required for new decisions; current source, owner grant/expiry, qualification, current state, contract and withdrawal still gate listing.
- Public read/cursor use scoped opaque public_handle and selected public card digest, not private PAC keys, registration hashes or authorization refs. No promise of cryptographic unlinkability.
- Safe withdrawal needs no public re-consent, including when the public contract is held. UI overlay falls back to private read/withdraw with public controls disabled.
- UI explains fresh resolution versus previously viewed/saved public copies. Native overlay and shared protocol source updated together; exact later target assembly integration/hosted acceptance remain open.
- Scoped contract-reader bridge preserves absence of broad Registry SELECT/generic FREE EXECUTE grants to the consent writer. Existing FREE itself is unchanged.

## Immediate blocker: regression fixture cleanup, not a demonstrated production failure

scripts/qualify-profile-card-chain.mjs last run completed 15 checks then failed with 25P02: current transaction is aborted.

The newly added legacy private-review expiry regression opens BEGIN, mutates only a synthetic review expiry to the past, and expects the protected private approval to refuse. call()/asOwner() then tries SET SESSION AUTHORIZATION/RESET ROLE in its finally before rolling back the aborted transaction. That cleanup masks the expected refusal. The outer finally also resets role before ROLLBACK, causing the final harness failure.

NEXT FIRST: repair transaction-safe fixture cleanup. Use a savepoint INSIDE the same owner-context wrapper and roll back to it before wrapper role reset, or roll back the transaction before restoring role. Preserve the expired private-review witness and assert the expected 42501/native refusal. Do not weaken the native expiry guard, remove the negative case, or mark the failed result as PASS. Then rerun the actual chain and the source-package verifier after refreshing manifest hashes/counts.

Last passing actual integration before this additional regression had 24 checks, including stale-client refusal, missing/mismatched intent, exact modern public consent, session expiry/renewal, private receipt byte-equivalence, safe withdrawal, source/grant integrity and C2 hold. The current stored report is partial/failed, so that previous result must not be substituted for completion of the new regression.

Other current results:
- Reader/install/recovery: 23 PASS, including 1,000 opaque-handle pages and history-safe recovery.
- HTTP/data + consent protocol: 14 PASS.
- Formation: 11 PASS against actual registered C1 schema evaluator, no unresolved schema rules.
- Focused TypeScript PASS; native consent overlay syntax PASS; application build PASS. The native overlay is not included in this older checkout's application build. Build uses fallback environment, not a target-bound deployment configuration.
- Original runtime/provider context is synthetic in local integration; full production RLS/provider identity is not proven by these fixtures.

## Exact formation and custody

- Contract: supabase/proposals/c1-profile-cards/contract.candidate.json.
- Presented candidate: directory-pac.presented.candidate.json; detached state/hashes: directory-formation-identity.json. Registered/effective/public states in the presented object are intended postconditions, not current standing.
- Formation source commit: 6ec4cf82c4391fd3182a0332c2bb831f033b4412.
- Registration JSONB digest: 2e5b4258bd9f32f2d5e931a3fb3dbfc8914a84514bafc2044aeae883237dbb8c.
- Contract digest: e6595e9b522bc1fb8c0ca03feee421a6a24939b6340351f7642e7dafb16349f9.
- Projection digest: 17042a1007287a924ef7a74da275790d0ddbd8e16345044ab255dc23b2d22079.
- Directory candidate: c1me_universal_profile_card_directory_webpac_v1; existing C1 root c3envpac_c1me_v0_1 / env_c3_community_connect; active applicable schema pac_schema_c3webpac_v1_1. Welcome v1.2 is not applicable.
- Existing DesignPAC reuse is proposed, requires applicable public-layout review; no new DesignPAC invented.
- Runtime corrected source is pinned in directory-formation-plan.json. If runtime/contract/projection changes, regenerate the source plan/committed presentation source and presented candidate deliberately; do not retain stale hashes.
- Raw review has a narrow .gitattributes whitespace exception to preserve exact returned bytes. Do not normalize it.

Relevant commands after fixture repair:

    node scripts/qualify-profile-card-chain.mjs
    node scripts/qualify-profile-card-reader.mjs  # only if affected installer/reader changed
    node_modules/.bin/tsx --test functions/_lib/profile-cards.test.ts functions/api/c3-field-profile-cards.test.ts src/c3_field_connect/profile-card-consent-protocol.test.ts
    node scripts/qualify-profile-card-formation.mjs
    node scripts/verify-profile-card-package.mjs

Keep hashes current in MANIFEST.json, but leave failure assertions active. Archive qualifications by immutable Git revision; never silently rewrite the independent review's scope. Update PR115 body to exact corrected standing and return references via CanCom/cancom after the package passes and is re-pinned.

## Native effect gates after source correction

Live readiness previously observed: existing FREE selector c3_public_webpac_encounter / encounter:c1_profile_card_directory returned registered_snapshot_not_resolved; contract absent; adapter uninstalled. No mutation since that readback.

Actual native entry sources are in native-registration-path-source.json. execute_field_pac_registration_v2 requires protected recipient identity and resolved exact effect; it contains Welcome-specific branches whose authority cannot be borrowed. Native NotChazz/Registrar methods exist, but their existence is not AUTH. Actual authorized invocation/assignment/effect and public-contract admission refs are unresolved. Use existing governed source/system work line; no direct SQL insertion, fake identity, borrowed Welcome grant or owner browser session substitution. The public lifetime/metadata contract needs applicable Registrar/Operator determination/admission, corrected-revision independent re-review, target overlay integration, exact installation/deployment authority and actual-provider live evidence.

ONE: ACT source and reviewed history retained. DNR latest new regression completion and corrected native/independent acceptance. HLD merge/release/Registry effects/C2. Resume at fixture cleanup, not architecture expansion.
