# ONE — Response to Kario's independent review of PR115

Review source: KARIO-REVIEW-36fe0fa3.md, exact raw SHA-256 0ef718e5e68df3b5d8835485bacd16016e2c146929dd0eb8364f2d433c376429. Reviewed revision 36fe0fa3aeab83bfe63cdb1b0cecd7a9bd308bab is preserved in Git. Independently recomputed the reviewed manifest digest and all 47 source hashes; they match Kario's return. The original 59 local checks remain available at that immutable revision. This response does not turn the review into native admission, deployment AUTH or acceptance of the corrected revision.

## Blocking consent protocol — corrected candidate

The new client sends explicit `public_listing_intent` data. Its protocol, registered contract key, public/listed scope, continuing authorization lifetime and exact current registered contract hash are validated by the protected receiver. Prepare requires explicit intent; review/approval/authorization additionally require the exact returned contract hash. Server-generated extra fields alone cannot authorize public listing.

An old request shape follows the unchanged private proposal semantics, including `proposed_profile_card_v1` and its original bounded expiry. It cannot produce a public card. Missing intent on a public scope, wrong protocol/contract/scope/lifetime or missing contract hash refuses. The public reader independently requires the exact explicit intent. Private receipts are not rewritten; their original values and expiry remain byte-equivalent in the regression. Authenticated withdrawal accepts the existing safe wire without public re-consent and works while the public contract is held.

The target native UI overlay uses the tested shared protocol module and explicit public-listing text. When a public receiver/contract is unavailable it can read the private decision state for withdrawal, while public authorization controls remain disabled. The overlay's source syntax and exact pre/post application are checked; integration into the actual later target assembly and mobile/desktop/hosted acceptance are still held.

## Continuing consent and provider lifetime — explicit proposed contract

The unadmitted public contract now explicitly proposes `authorization_lifetime: continuing_while_qualified` with protocol `public_profile_card_listing_v1`. New public review/approval/authorization binds that lifetime in the client's intent and the persisted scope. Browser-session expiry is retained as invocation provenance, not as the public decision expiry. Fresh provider/owner authentication remains necessary for every new decision. Current source, owner grant, source qualification, C1 state, contract and withdrawal are still checked by fresh resolution; actual owner-grant expiry is not removed.

This does not broaden an existing private receipt or assume operative standing for a new lifetime rule. Existing private proposals retain their exact bounded behavior. The public helper/reader refuse unless the admitted contract explicitly contains this continuing rule and the exact hash matches. The new public contract must receive its applicable Registrar/Operator determination and native admission before effects. No arbitrary deadline replaces it and no current Registry policy was changed.

Targeted integration proves continued listing after the issuing browser-session expiry, refusal of new decisions from expired invocation context, recognition after renewed session without new consent, unchanged private receipts, source-integrity refusal, owner-grant withdrawal and explicit withdrawal. Provider authentication itself remains synthetic in the fixture.

## Public metadata and refresh

The reader and HTTP response return only a scoped opaque `public_handle` and the selected public card digest. Private PAC keys, authorization references, registration hashes, session/grant identity and unselected fields are not exposed. The pagination cursor uses the same scoped handle. This is qualified correlation metadata, not a credential or a claim of cryptographic unlinkability. Its exposure must be accepted with the public contract; it conveys no owner or C2 authority.

Fresh FREE requests refuse withdrawn cards. Refresh/error handling clears prior results; previous pages remain a last-rendered public view until refreshed or closed. The UI explicitly explains that public copies already viewed/saved cannot be recalled. No claim is made that withdrawal erases downloaded content. Actual target refresh/layout/accessibility acceptance remains open.

## Existing native passage and exact unresolved admission

Production Registry target remains zfihrspxvennjzazxcbj. Native registration routines and owner/ACL/source guards were recovered read-only in native-registration-path-source.json. Existing protected field PAC gateway: c3_registry_pac_internal.execute_field_pac_registration_v2(p_invocation text,p_raw_request bytea,p_presented jsonb,p_manifest bytea,p_member_map bytea,p_raw_members jsonb), which resolves the actual effect before registration. Existing NotChazz/Registrar methods include public.notchazz_evaluate_pac_registration_v2(jsonb,jsonb) and public.registrar_register_pac_v2(jsonb,text,text,text). Reading their existence supplies no authority to invoke them. The gateway has Welcome-specific branches; no Welcome approval, caller identity, workset or effect grant is retargeted to this directory.

Use the existing governed work line, without inventing a new OAR2. Before invoking effects, resolve the exact applicable existing assignment/invocation, corrected document/contract hashes, source/review/Operator evidence, target, recipient and effect capability. The public contract's continuing lifetime and metadata disclosure must be admitted under their applicable source/system authority; directory PAC/receipt/model/CURRENT/FREE correspondence then resolves through the existing protected registration passage. No direct SQL Registry insertion, self-issued identity or participant session is substituted for Source/System execution authority.

Actual authorized execution occurrence and public-contract admission references remain unresolved. This is the actionable admission gate, not an asserted new mechanism. The corrected formation identity, exact revision and hash manifest accompany the repository return. Source/schema/local behavior PASS must not be promoted to native authorization.

ACT — Reviewed evidence retained; blocking stale-client wire corrected and regression proven locally; continuing lifetime and public metadata are explicitly bound in the proposed contract.
DNR — Independent re-review of the corrected revision, admitted continuing-consent/public-metadata contract, actual target native UI/provider/RLS and hosted acceptance remain unestablished.
HLD — No merge as release-ready, Registry mutation, installation, grant issuance or deployment. Existing MGS/private standing is preserved; no C2 effect.
