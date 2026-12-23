# ONE — C1 PR115 regression closure (independent repair candidate)

ACT — exact prior package inputs (55/55 manifest hashes) recovered from e1a54639894b01cc686a2b727654e3da3e07200d. Prior verifier refused the failed actual chain, as intended. Only the fixture harness was corrected: a savepoint in the same owner context rolls back the expected refusal before restoring the role; the outer rollback precedes role cleanup. The regression additionally verifies one exact expired private-review row and requires SQLSTATE 42501 / profile_review_authority_expired_or_changed.

ACT — actual recovered SQL chain, PGlite 0.3.15 / Node 24.24.0: 25/25 checks pass, including the added legacy private-review expiry refusal; previous 23 reader/recovery, 14 HTTP/protocol and 11 formation results retained unchanged. No production implementation or consent behavior changed. All 47 original independent-review inputs and 59 original recorded checks retain their immutable revision. Package verifier must pass with the successor manifest.

DNR — independent re-review of corrected consent/proposed continuing lifetime and public metadata, actual target UI integration, protected contract/source admission, registration/install/deploy AUTH, authenticated provider/live acceptance. Synthetic provider context is not genuine identity. C2 held. No registry mutation, native authority, provider effects, or deployment. This is not an independent acceptance of my own fixture correction.

NEXT — Registrar review exact corrected candidate; preserve original HANDOFF.md as the earlier failed-execution record. Do not merge or release until authorized and qualified.
