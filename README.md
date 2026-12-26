# FieldSakshi AI

Every observation backed by evidence.

## Connected pilot

See [the implementation checklist](CONNECTED.md) for setup, verified workflows and limitations. Open /#/connected via FastAPI for real accounts. The following sections describe the separate local demo.

## Worker assistant update

See FIELD_ASSISTANT.md for the current feature review and implementation plan. Use Explore Demo → Field Worker → AI Field Assistant → FS-2027-0050 to test a custom assignment. Use synthetic input only. Checkpoint media and pending answers are stored locally in IndexedDB. Use Demo Lab → Reset demo data to clear the selected organisation’s device records.

## Open immediately

For the standalone download, open FieldSakshi-Assistant.html in Chrome. For a Git checkout, use the development commands below. No network or API keys are needed for the snapshot. Only use fictional data. Local storage persists in the current browser. Use the same tab for every handoff. Reset demo data in Demo Lab to restore sample tasks for the current organisation.

## Run the editable React project

Use Node 22 and npm. From the extracted folder run:

    npm install
    npm run dev

Open the printed URL. npm run build creates dist. The standalone snapshot does not update when source changes. The development machine used cached dependencies because registry DNS was unavailable. A fresh online installation remains unverified.

## Main demonstration

1. Explore Interactive Demo opens Priya’s supervisor overview. Open demo task FS-2027-0042. Continue as Ravi.
2. Start the survey, simulate speech, stop and confirm the transcript. Capture the blurred sample, retake and record 30 × 20 feet.
3. Read the measurement sheet. Inspect Evidence → DOC-01 to see the simulated extraction. Confirm the 18 ft width. The original 600 ft² remains visible alongside the recomputed 540 ft².
4. Attempt completion and provide the missing site ID. Ask the structural question. The assistant refers the professional decision to a human.
5. Generate the dossier. In Completion review, select both declaration boxes. Use Report preview or Download JSON and submit.
6. Continue as supervisor, refer to the expert, continue as Arjun and enter a fictional review. Return to Priya and close the documentation. Switch to operations or administration for charts or audit history.

## Custom workflow

Use Demo Mode to select Organisation Administrator. Create a template, publish the authorised demo version, add steps in Checklist Builder and preview the worker view. Switch to Supervisor → Create Task. Assign to Ravi and pick that template. The assignment stores its own snapshot. The worker sees the configured steps. For numeric rules use a field name equal to a checkpoint label. Enter dropdown options as comma-separated labels.

## Developer checks

Use npm test for the eight model checks. With Chrome installed, npm run verify builds and runs all test suites. Browser checks use local ports 4193, 4231 and 4238.

## Storage and simulation limits

The general sample uploader uses in-memory previews. Configurable checkpoints can persist selected files and optional microphone recordings locally. Metadata, fictional profile fields and observations stay in browser storage. The general sample uploader loses previews on refresh. Clearing site data removes the local workspace. No passwords are saved. Speech recognition, OCR, image verification, stress cases, AI decisions and networking are scripted. This system cannot certify safety or grant professional approvals.

See MODULE_STATUS.md for module coverage and actual test scope. APPLICATION_MAP.md lists navigation. ARCHITECTURE.md documents future data relationships. IMPLEMENTATION_PLAN.md identifies the Phase 1 boundary.
