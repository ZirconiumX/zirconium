# Roadmap to v1.0.0

This document tracks the path from the current release line to a stable `1.0.0`.
It is intentionally conservative: 1.0 means a frozen public API, real-device
validation and documented support policy, not merely working code.

## Baseline

- Full feature parity with the `@neoxr/wb` helper set
- Session backends: local, SQLite, MongoDB, Redis, PostgreSQL, MySQL
- Subpath exports: `/plugins`, `/session`, `/messaging`
- CI on Node 20, 22 and 24, coverage workflow, provenance publishing
- Real-account validation: pairing, connection lifecycle and 18 message types

## Definition of done for 1.0.0

1. Public API frozen, documented, with a semver, deprecation and support policy.
2. Every feature that affects WhatsApp rendering validated on real devices.
3. Quality gate: coverage >= 80%, lint/format in CI, database adapters integration-tested, dependency audit clean.
4. Documentation complete: API reference, guides, migration, security, contribution.
5. Staged release candidates and a release checklist; no breaking changes after `1.0.0`.

## Milestones

### M1 - API freeze candidate (`0.7.0`)

The last comfortable window for breaking changes.

- Publish an API report and lock every export name.
- Remove or explicitly reject no-op options (`lock`, `ratio`, `icon`) with a `NOT_SUPPORTED` error.
- Decide the naming convention: helper options in camelCase, `ConnectionOpts` keeps the
  neoxr-compatible snake_case. Document the rule.
- Audit `ZirconiumErrorCode` and fill gaps.
- Peer range: `baileys >=7.2.3 <8` (the code relies on 7.2-era APIs).
- Add lint and format checks (Biome) to CI.
- Decide the engine matrix: Node 20 stays supported; SQLite documented as Node >= 22.5.

Exit: API report committed, breaking decisions listed in `CHANGELOG`, CI runs lint.

### M2 - Data and media hardening (`0.8.0`)

- Streaming media uploads (`{ url }`, `{ stream }`) so large files are not fully buffered.
- Integration tests for MongoDB, Redis, PostgreSQL and MySQL session stores
  (`read`, `write`, `delete`, `clear`, `listIds`) against real servers in CI.
- Reconnect stress tests: repeated drops, `515`, `440`, `401`, no listener or socket leaks.
- Production wiring examples for `getMessage`, `cachedGroupMetadata`, `msgRetryCounterCache`.
- Raise coverage towards 80%.

Exit: database adapters green in CI, coverage >= 75%, no leaks under stress.

### M3 - Documentation and community (`0.9.0`)

- Generated API reference (TypeDoc) plus one page per helper.
- Migration guide from `@neoxr/wb` and from plain Baileys.
- `SECURITY.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, issue and PR templates, release checklist.
- Compatibility matrix: which message types render on Web, Android and iOS, with known limits.
- A richer example bot (database session, guards, interactive messages).

Exit: the docs can be built from scratch without ambiguity and a new contributor can add a plugin unaided.

### M4 - Real-device validation (`0.9.x` beta)

A manual matrix executed with a dedicated test account (never a personal one) and recorded in the repository:

- pairing and QR, reconnect after pairing, `markOnlineOnConnect`
- text, media, document, voice note, sticker (plain, sound, meta, premium), album, PTV, APIC
- text and image polls, contacts, forwarding
- buttons, lists, carousel, interactive messages (quick replies and CTAs separately), `v2`
- group status (colored text, media, private audience), rich messages, `ads`
- quoting, deleting, editing, reactions and media downloads

Every finding becomes a bugfix and a regression test. Features that cannot render
consistently are marked _experimental_ in the documentation instead of promised.

Exit: no blocker or high-severity bugs; an explicit experimental list exists.

### M5 - Release candidate (`1.0.0-rc.1` ... `rc.n`)

- Feature freeze: only bugfixes, documentation and patch dependencies.
- API report frozen; deprecation policy announced.
- Beta testing across Node 20/22/24 and different databases.
- npm dist-tags: `next` for RCs, `latest` stays on 0.9.x until sign-off.

Exit: two weeks without new critical bugs and every checklist item green.

### M6 - `1.0.0`

Publish with provenance, a full changelog, an announcement and a git tag.
Afterwards: a support policy (patch/minor for 12 months, security fixes longer).

## Breaking changes to land before 1.0

Because 0.x may still break, settle these now:

1. Remove or reject no-op options (`lock`, `ratio`, `icon`).
2. Naming consistency for helper options (neoxr snake_case vs camelCase).
3. Pin the Baileys peer range (`>=7.2.3 <8`).
4. Finalize the `PluginContext` shape and lock it.
5. Decide whether `Connection`, `PluginRegistry` and the session adapter stores are official API.

## Risks

| Risk                                    | Mitigation                                                                  |
| --------------------------------------- | --------------------------------------------------------------------------- |
| WhatsApp changes the protocol mid-cycle | Pin the Baileys minor, validate RCs on devices, document supported versions |
| Best-effort features do not render      | M4 validation; mark them experimental                                       |
| Database adapters only work on paper    | Integration tests in M2                                                     |
| Large media exhausts memory             | Streaming uploads in M2                                                     |
| The 1.0 API is frozen too early         | Long RC period and a deprecation policy                                     |

## Order

`M1 -> M2 -> M3 -> M4 -> M5 -> M6` (M3 can run alongside M2).
M1 is small-to-medium, M2 is large, M3 medium, M4 is calendar-bound (devices and testers), M5 medium.
