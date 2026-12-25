# Scam Relief Kit implementation design

Status: proposed implementation design for the P0 MVP  
Date: 2026-12-25

## Goal and scope

Build an offline-capable, local-first web app that helps a person stop further loss, preserve evidence, prepare materials, and follow practical next steps. The app must not provide recovery promises, impersonate authorities, or transmit case data.

The implementation covers D1–D7, including the D4 transaction timeline needed by the report, and the explicitly requested D8–D10 prevention, sourced case reading, text-to-speech, and psychological/legal support. Included modules are:

- Home and 4-4-6 breathing.
- Three-step stop-loss guidance and verified contact handling.
- Evidence import, consent, metadata, local SHA-256, and duplicate detection.
- Transaction/event timeline and total-loss calculation.
- Statement and evidence-list PDFs, evidence ZIP, manifest, hash chain, and standalone verifier.
- D0/D1–D3/D7 actions, user-entered case progress, and a privacy-safe family card.
- Local-only privacy controls, export, deletion, PWA offline support.
- Prevention guidance and public cases with source metadata; browser-native speech synthesis; sourced psychological/legal support links.

F04's separate shareable help-request card, Android automatic collection, backend services, accounts, analytics, cloud AI/TTS, investigation tools, recovery services, and claims of forensic certification are out of scope.

## Product and UI direction

Three home directions were compared in the local preview:

1. **Urgent action first (recommended):** the three actions remain together; the no-more-transfers warning, emergency numbers, second-scam warning, and disclaimer are visible on the home screen.
2. **Call first:** gives 110 the strongest emphasis but pushes breathing and other actions lower.
3. **Guided steps first:** a calmer sequence, but must not block direct access to 110 or stop-loss actions.

Use the urgent-action-first direction. Keep the first screen direct and readable on a phone, with large touch targets and no progress claims. Other modules use dedicated routes and a shared app shell. Every route includes the same short disclaimer.

## Architecture

Use Vite, React, TypeScript, React Router, Dexie/IndexedDB, WebCrypto SHA-256, pdf-lib, fflate, and a Vite PWA plugin. Keep all runtime dependencies and fonts local; do not add analytics, remote fonts, or API calls.

Boundaries:

- `features/`: home, breathing, stop-loss, evidence, timeline, report/export, next steps, progress, family card, privacy, prevention/cases, and support screens.
- `data/`: Dexie schema, migrations, and typed repositories.
- `lib/evidence/`: hashing, canonical manifest serialization, hash-chain creation, and verification.
- `lib/export/`: PDF rendering, ZIP assembly, and standalone verification page.
- `data/contacts/` and `data/cases/`: bundled public content with source and date metadata.
- `app/`: routes, shared disclaimer, navigation, and accessible layout.

The PWA precaches only the app shell and bundled static content. User records and evidence remain in IndexedDB and are never added to service-worker caches.

## Local data flow and integrity

Evidence import requires a clear per-category consent step. After selection, compute SHA-256 from the original file bytes before writing the evidence record and blob in one IndexedDB transaction. A hash failure aborts the import and presents an actionable error. Preserve the original file unchanged; record its name, MIME type, size, local collection time with offset, method, note, and digest. Detect an existing digest and offer the existing item instead of silently storing a duplicate.

The export manifest uses a stable canonical representation. Each manifest item records the original file digest and metadata. Build a sequential SHA-256 chain from the canonical item records and store the chain head and algorithm in the manifest. The verifier recalculates each file digest, the chain, and the manifest digest; any mismatch must be shown as a failure, not a success-shaped fallback.

The ZIP cannot contain its own final ZIP digest without creating a self-reference. Therefore, calculate SHA-256 only after the ZIP bytes are final, then show and allow copying/saving that checksum separately; do not place a misleading self-hash inside the archive. The manifest still covers its evidence and report entries.

The evidence package is a user-provided collection aid, not a forensic acquisition or judicial authentication. State that distinction in the app and exported PDFs.

## Reports and records

Use pdf-lib with a locally bundled, appropriately licensed Chinese font. Generate a factual statement and evidence list from user-entered data; do not infer missing facts or rewrite the user's account as established fact. Leave optional identity fields blank by default. Include evidence identifiers and SHA-256 prefixes.

Store actions, transactions, and case progress locally. Progress values are always user-entered and visibly labeled “自填”; do not infer acceptance, freezing, recovery, or police status. The family card must not include names, account numbers, case numbers, or evidence.

## Contact and case content

Never ship an unverified bank or support number. Any bundled number must include the organization, number, primary source URL, source date where available, and the date it was checked. If no verified bank number is available, show “看卡背面” and direct the user to the bank's official app. Unknown data must remain explicitly unknown.

Case cards contain only a brief, non-identifying account of the method and the source organization, URL, publication date, and verification date. If a suitable source cannot be verified, show “暂无可靠案例，只给你步骤” rather than inventing a case. Use browser-native `speechSynthesis` only; speech must also be available as readable text and must not send content to a remote service.

## Privacy and failure behavior

No backend, login, upload, analytics, remote AI, or automatic access to other apps. Do not request unrelated device permissions. User data is stored in the current browser profile; the privacy page must disclose that browser storage is not encrypted at rest in this MVP and recommend device-level access protection. Provide explicit full export and double-confirmed full deletion. Full export includes all locally stored case records, action/progress data, evidence originals, and generated reports in a user-downloaded archive; it is for safekeeping and sharing, not an app-import/restore format.

Handle unavailable IndexedDB, storage quota, unsupported file types, hash/PDF/ZIP errors, and missing speech synthesis explicitly. Do not report successful persistence or export when the operation failed. Preserve the user's ability to reach 110 and the stop-loss instructions if optional features fail.

## Verification

Automated checks cover:

- SHA-256 known vectors, deterministic manifest serialization, chain verification, and byte-tampering failures.
- Evidence import persistence, duplicate detection, consent gating, and error paths.
- PDF generation with embedded Chinese glyphs and ZIP contents.
- Standalone verification of an untouched package and rejection after modifying one byte.
- Action/progress persistence, family-card data minimization, contact-source/date requirements, and disclaimer presence on every route.
- Production build, PWA precache contents, and offline navigation with no evidence data in caches.

Before preview approval, run the project's targeted tests and production build, then manually test the complete local workflow. Do not publish until the user approves the preview.

## Release boundary

Only publish the contents of the `开源/` package to the specified GitHub repository. Preserve its existing README, license, contribution guide, issue templates, and other community files. Never push the internal requirements document or parent repository history. Review the destination repository and resulting diff before the explicitly approved push.
