# Scam Relief Kit P0 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver an offline-capable PWA that helps scam victims stop further loss, preserve and verify evidence, prepare reports, and take sourced next steps without sending data off-device.

**Architecture:** A React Router SPA uses a shared disclaimer shell and Dexie repositories over IndexedDB. Domain utilities hash evidence before persistence, create deterministic manifests/hash chains, and produce local PDFs/ZIPs with a standalone verifier. A service worker caches only app assets and verified bundled public content.

**Tech Stack:** Vite, React, TypeScript, React Router, Dexie, WebCrypto SHA-256, pdf-lib + fontkit, fflate, vite-plugin-pwa, Vitest, Testing Library.

---

## Boundaries and working rules

- Work only in this package. Do not commit or publish the parent repository or the internal requirements document.
- Preserve `README.md`, `LICENSE`, `CONTRIBUTING.md`, `.github/`, and all other community files. Update them in place only when required.
- No backend, authentication, upload, analytics, cloud AI/TTS, or automatic access to other apps.
- Do not add any contact number without its source and verification metadata. If none is verified, show “看卡背面” or “暂无可靠案例，只给你步骤”.
- Progress is always user-entered and labeled “自填”. Never imply that a case was accepted, frozen, or recovered.
- D1–D10 are ten independently verifiable stage commits. Do not falsify commit dates to simulate calendar days. Push nothing to GitHub until the user approves the final preview.
- Use the preview at the end of D10 to verify the complete local workflow; preserve the existing GitHub root files and publish only this package after approval.

## File map

| Path | Responsibility |
|---|---|
| `package.json`, `vite.config.ts`, `tsconfig*.json`, `index.html` | Tooling, build, PWA config, and app entry document |
| `src/main.tsx`, `src/app/router.tsx` | React bootstrap and screen routes |
| `src/app/AppShell.tsx`, `src/app/Disclaimer.tsx`, `src/styles.css` | Shared navigation, persistent disclaimer, responsive visual system |
| `src/db/schema.ts`, `src/db/repositories.ts` | Dexie tables, versioning, typed persistence operations |
| `src/data/bankContacts.ts`, `src/data/hotlines.ts`, `src/data/cases.ts` | Bundled data; every actual number/case carries source metadata |
| `src/lib/evidence/hash.ts`, `manifest.ts`, `verify.ts` | SHA-256, canonical manifest, hash-chain generation and verification |
| `src/lib/export/reportPdf.ts`, `evidencePdf.ts`, `packageZip.ts`, `verifyPage.ts` | Chinese PDFs, evidence archive, external ZIP checksum, standalone verifier |
| `src/features/<module>/` | Focused route components for each screen/module |
| `src/assets/fonts/` | Locally bundled, license-verified Chinese font for PDF output |
| `src/**/*.test.ts(x)` | Focused unit and UI tests |
| `README.md`, `ROADMAP.md` | Update project status and local run/test instructions without removing existing content |

## Task 1 (D1): Vite shell, home, breathing, offline-safe emergency entry

**Files:**
- Create: `package.json`, `index.html`, `vite.config.ts`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`
- Create: `src/main.tsx`, `src/app/router.tsx`, `src/app/AppShell.tsx`, `src/app/Disclaimer.tsx`, `src/styles.css`
- Create: `src/features/home/HomePage.tsx`, `src/features/breathing/BreathingPage.tsx`
- Create: `src/features/home/HomePage.test.tsx`, `src/features/breathing/BreathingPage.test.tsx`
- Test: `npm test -- --run`

- [ ] Create the React/TypeScript Vite project manifest while keeping all existing root documents untouched.
- [ ] Add Vitest, jsdom, React Testing Library, and user-event; configure `npm test` and `npm run build`.
- [ ] Add routes for `/`, `/breathing`, `/stop-loss`, `/evidence`, `/evidence/:id`, `/timeline`, `/report`, `/next-steps`, `/progress`, `/family`, `/privacy`, `/prevention`, and `/support`.
- [ ] Add shared navigation and a disclaimer that renders on every route.
- [ ] Implement the home with the no-more-transfers warning, three primary actions, 110/96110/12321, second-scam warning, and no-recovery disclaimer.
- [ ] Add phone links for emergency numbers, with accessible text labels; do not block the rest of the app if a call link is unavailable.
- [ ] Implement a 4-second inhale, 4-second hold, 6-second exhale timer for five rounds with pause, resume, skip, and completion navigation.
- [ ] Test home copy/links/disclaimer and timer phase progression, pause behavior, five-round completion, and skip.
- [ ] Run `npm test -- --run` and `npm run build`; commit as `feat: add emergency home and breathing flow`.

**Acceptance:** Home has all required warnings and call links; breathing completes five rounds; every route has a disclaimer; initial screens load without network after their static assets are available.

## Task 2 (D2): Three-step stop-loss and contact data contract

**Files:**
- Create: `src/features/stop-loss/StopLossPage.tsx`, `src/features/stop-loss/StopLossPage.test.tsx`
- Create: `src/data/bankContacts.ts`, `src/data/hotlines.ts`, `src/data/contacts.test.ts`
- Modify: `src/db/schema.ts`, `src/db/repositories.ts`, `src/app/router.tsx`

- [x] Define typed contact fields for organization, number, source name/URL, source date, checked date, and verification status.
- [x] Add sourced hotline entries and keep unknown bank numbers absent; render “看卡背面” with the official-card/app instruction. The 96110 official page returned HTTP 521 during direct retrieval; its official search result and date are recorded, and the limitation is disclosed in the app.
- [x] Render the three steps: call 110, request bank/payment stop-loss, then secure passwords/SIM/2FA; include editable checkboxes and call scripts.
- [x] Persist completed step state locally and label contact data with its source and check date.
- [x] Test checkbox persistence and enforce that every bundled phone-number row has a source and checked date; test the no-number fallback.
- [x] Run tests/build; commit as `feat: add sourced stop-loss guidance`.

**Acceptance:** Check state survives route changes/reload; no unverified bank number is shown; scripts can be copied; contact rows without provenance fail tests.

## Task 3 (D3): Evidence import and local SHA-256

**Files:**
- Create: `src/data/evidenceCategories.ts`
- Create: `src/features/evidence/EvidencePage.tsx`, `EvidenceDetailPage.tsx`, `EvidencePage.test.tsx`
- Create: `src/lib/evidence/hash.ts`, `hash.test.ts`, `importEvidence.ts`, `importEvidence.test.ts`
- Modify: `src/db/schema.ts`, `src/db/repositories.ts`, `src/app/router.tsx`, `src/styles.css`

- [x] Define Dexie tables and indexes for evidence metadata, original bytes, per-category consent, and append-only audit entries.
- [x] Define the nine evidence categories and display the three collection rules before import.
- [x] Require a separate category consent before file selection; allow declining without blocking other app features.
- [x] Compute WebCrypto SHA-256 from original bytes before committing metadata and exact file bytes in a single IndexedDB transaction. The database stores the original bytes as `ArrayBuffer`; the detail page reconstructs a local `Blob` for preview/download.
- [x] Capture original name, MIME, size, UTC collection time, method, optional device label, note, category, and digest.
- [x] Detect duplicate digests, avoid duplicate writes, and link the user to the existing evidence item.
- [x] Add file picker and camera capture input; never read unrelated folders or other apps.
- [x] Test SHA-256 known vectors, failed-hash non-persistence, consent gating, duplicate behavior, and persistence after remount.
- [x] Run tests/build; commit as `feat: store consented evidence with sha256`.

**Acceptance:** Each successfully stored evidence file displays its 64-character digest; recomputation matches; refresh does not lose it; failed hashing leaves no successful-looking row.

## Task 4 (D4): Events, transactions, and loss timeline

**Files:**
- Create: `src/features/timeline/TimelinePage.tsx`, `TransactionForm.tsx`, `timeline.test.tsx`
- Modify: `src/db/schema.ts`, `src/db/repositories.ts`, `src/app/router.tsx`

- [x] Add typed event and transaction tables with time, amount, account/platform fields, optional evidence relation, and user note.
- [x] Add manual transaction entry with non-negative amount validation, two-decimal precision, and explicit date/time.
- [x] Show chronological events and separate recorded outgoing/returned totals based only on transaction rows.
- [x] Allow a transaction to link to existing evidence without requiring it.
- [x] Test totals, sort order, empty state, validation, evidence association, and record persistence.
- [x] Run tests/build; commit as `feat: add transaction timeline`.

**Acceptance:** Adding/removing a transaction updates the displayed total and timeline; report data can read the same repository without a second source of truth.

## Task 5 (D5): PDFs, ZIP manifest, hash chain, and verifier

**Files:**
- Create: `src/lib/evidence/manifest.ts`, `manifest.test.ts`, `verify.ts`, `verify.test.ts`
- Create: `src/lib/export/reportPdf.ts`, `evidencePdf.ts`, `packageZip.ts`, `verifyPage.ts`
- Create: `src/features/report/ReportPage.tsx`, `report.test.tsx`
- Create: `src/assets/fonts/` with the licensed local Chinese font and its license notice
- Modify: `package.json`, `src/app/router.tsx`

- [x] Pin/add pdf-lib, `@pdf-lib/fontkit`, and fflate dependencies.
- [x] Add the locally bundled Adobe Source Han Sans Simplified Chinese subset under OFL 1.1; embed it in both PDFs.
- [x] Generate a factual report PDF with optional personal fields, transactions, actions, and evidence references.
- [x] Generate an evidence-list PDF with identifier, type, source, collection time, note, and complete SHA-256.
- [x] Canonically serialize manifest items, hash each archive file, and build a deterministic sequential SHA-256 chain with an explicit algorithm and head.
- [x] Build ZIP contents with `manifest.json`, `manifest.sha256`, both PDFs, original evidence files, and a self-contained offline `verify.html`.
- [x] Calculate final ZIP SHA-256 after the ZIP bytes are complete; display/copy/download it separately, not inside the ZIP manifest.
- [x] Implement the verifier to accept a locally selected ZIP, recompute the manifest checksum, file hashes, and chain, and show per-item ✓/✗ plus an explicit result. Full verification requires the separately retained ZIP fingerprint; no network access occurs.
- [x] Test ZIP entries, Chinese font embedding, deterministic chain, correct package verification, and tampering of evidence, manifest, manifest checksum, and detached ZIP fingerprint.
- [x] Run tests/build; commit as `feat: export verifiable evidence package`.

**Acceptance:** An untouched ZIP verifies; a one-byte mutation fails; manifest and chain can be independently recomputed; export failure is surfaced; no claim of forensic certification appears.

## Task 6 (D6): Next steps, self-entered progress, family card

**Files:**
- Create: `src/features/next-steps/NextStepsPage.tsx`, `nextSteps.test.tsx`
- Create: `src/features/progress/ProgressPage.tsx`, `progress.test.tsx`
- Create: `src/features/family/FamilyCardPage.tsx`, `familyCard.test.tsx`
- Modify: `src/db/schema.ts`, `src/db/repositories.ts`, `src/app/router.tsx`

- [x] Add D0, D1–D3, and D7 action rows with completion and optional due dates.
- [x] Persist action rows locally and provide a “帮我办” view that displays the same checklist without sharing records.
- [x] Add progress fields for receipt number, accepting unit, date, status, and follow-up notes; label every displayed value “自填”.
- [x] Add family-card copy/share text with only the user-entered callback number; do not persist that number or include names, account/card numbers, evidence, or receipt numbers.
- [x] Test action persistence, due-date display, self-entered labeling, and family-card redaction.
- [x] Run tests/build; commit as `feat: add next steps and family support`.

**Acceptance:** Checklist survives reload; progress is never presented as official; family card is minimal and share is user-initiated only.

## Task 7 (D7): Privacy controls, full export/delete, and offline PWA

**Files:**
- Create: `src/features/privacy/PrivacyPage.tsx`, `privacy.test.tsx`
- Create: `src/lib/export/localDataArchive.ts`, `localDataArchive.test.ts`
- Modify: `vite.config.ts`, `package.json`, `src/db/repositories.ts`, `src/app/router.tsx`

- [x] Add vite-plugin-pwa with an explicit precache allowlist for the app shell and bundled static data only.
- [x] Confirm evidence Blobs, case records, and user text are never written to Cache Storage or sent over the network.
- [x] Add full export for all local case/action/progress records, original evidence, and generated reports.
- [x] Define the full-export ZIP as `records/` JSON exports, original files under `evidence/`, freshly generated current statement/evidence-list PDFs under `report/`, plus manifest, manifest checksum, and verifier. PDFs are generated on demand and are not stored as historical snapshots.
- [x] Add double-confirmed delete-all and consent revocation; surface IndexedDB deletion failures.
- [x] Disclose local browser-profile storage, no upload, no login, and no at-rest encryption in this MVP.
- [x] Test export contents, deletion of every Dexie table, revoked consent, PWA precache contents, and offline route loading.
- [x] Run tests/build; commit as `feat: add local privacy controls and offline support`.

**Acceptance:** App shell works offline; no evidence is cached by the service worker; delete-all empties all stores; privacy copy matches actual behavior.

## Task 8 (D8): Prevention mode and sourced case reading

**Files:**
- Create: `src/features/prevention/PreventionPage.tsx`, `prevention.test.tsx`
- Create/modify: `src/data/cases.ts`, `src/data/cases.test.ts`
- Modify: `src/app/router.tsx`, `src/features/home/HomePage.tsx`

- [x] Add the four hard-stop scam signals and an eight-question self-check with transparent rule-based outcomes.
- [x] Add only public cases with source organization, URL, publication date, verifier, and verification date; remove identifying victim details. No case passed source review in this increment, so the application publishes none.
- [x] If no case source passes verification, show “暂无可靠案例，只给你步骤”.
- [x] Add browser-native Chinese `speechSynthesis` with play/pause/restart and readable text; gracefully handle unsupported browsers.
- [x] Test the eight-answer outcomes, source metadata requirements, no-case fallback, and speech API absence.
- [x] Run targeted tests (4 files, 20 tests) and production build; commit as `feat: add prevention and case reading`.

**Acceptance:** No unsourced case is bundled; no TTS network requests occur; prevention remains usable offline.

## Task 9 (D9): Psychological and legal support

**Files:**
- Create: `src/features/support/SupportPage.tsx`, `support.test.tsx`
- Create/modify: `src/data/hotlines.ts`, `hotlines.test.ts`
- Modify: `src/features/home/HomePage.tsx`, `src/features/breathing/BreathingPage.tsx`

- [x] Verify any bundled hotline against an official primary source and store source URL, source date, and checked date. The 120 source is the China government emergency-number guide; psychological and legal source metadata was checked in the prior source review.
- [x] Include no hotline number whose source cannot be confirmed; show the relevant official contact path or “请查当地官方渠道”.
- [x] Add 12348 legal-aid guidance only with a verified official source; do not provide individualized legal conclusions.
- [x] Add supportive “不是你的错” copy and a user-controlled message draft; do not diagnose or automatically contact anyone.
- [x] Add an emergency self-harm notice directing immediate danger to 110/120 and a nearby trusted person.
- [x] Test source/date constraints, tel link correctness, no auto-send behavior, and emergency copy visibility.
- [x] Run targeted tests (5 files, 23 tests) and production build; commit as `feat: add sourced support guidance`.

**Acceptance:** Every included number has provenance; missing local services remain explicitly unavailable; no treatment or legal outcome is promised.

## Task 10 (D10): Public-data audit, documentation, regression, and preview

**Files:**
- Modify: `src/data/bankContacts.ts`, `src/data/hotlines.ts`, `src/data/cases.ts` only for verified corrections
- Modify: `README.md`, `ROADMAP.md`
- Test: all `src/**/*.test.ts(x)` and production PWA build

- [x] Audit every bundled number and case for an official source URL, source date where available, and check date. 96110 now cites the accessible Fujian Provincial Public Security Department notice; 110/120, 12356, 12348, and 12321 point to official sources. No bank number or unverified case is bundled.
- [x] Search source and rendered routes for unsafe recovery/hacking/lookup entry points, unsourced contacts, and missing disclaimers; recovery terms occur only in warnings and boundaries.
- [x] Run the full suite (24 files, 61 tests), `npm run build`, and confirm the 14-entry PWA precache contains static assets only.
- [x] Manually test local evidence import, SHA-256 persistence after reload, transaction totals, PDF/ZIP generation, full archive generation, two-step full deletion, and offline support-route navigation. Untouched-package and tampering cases are covered by the verification tests.
- [x] Add README run/test/build instructions and update the roadmap; keep existing community and issue-template files intact.
- [x] Launch the production preview and inspect home, prevention, and support at mobile width; verify disclaimers and fix the stale 96110 source found during audit.
- [x] Commit as `test: verify offline MVP and document usage`.
- [x] Stop before pushing; review the public-only diff and leave GitHub publication for explicit user approval.

**Acceptance:** All automated checks pass, no unsafe claims or unverified phone numbers remain, evidence stays local, tampering is detected, existing GitHub community files remain, and the user has a local preview to approve.
