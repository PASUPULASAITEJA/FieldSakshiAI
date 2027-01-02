# FieldSakshi AI

FieldSakshi AI helps field teams collect observations and evidence, review discrepancies and track decisions. The **connected pilot** uses Supabase accounts and a local FastAPI server. The **interactive demo** uses fictional data and simulated workflows.

## Connected pilot

The pilot supports field workers, supervisors, experts, operations managers and administrators. See [Connected setup and access](CONNECTED.md) for invitations, database configuration and role permissions. Use fictional data for testing. Keep passwords, private keys and recordings out of Git.

### Phase 1 local acceptance · 2 January 2027

Tasks 5–9 add tab-only conversation memory, cited PDF/TXT excerpts, image review, draft protocol checks and role-specific follow-up. See [setup and limits](CONNECTED.md#local-document-and-image-review).

On the prepared D-drive checkout, run `./pilot-d.ps1 serve` and use a second PowerShell window for `./pilot-d.ps1 test`. The [local acceptance suite](CONNECTED.md#reproducible-local-acceptance-tests) uses real Ollama models, the production frontend and disposable PostgreSQL with synthetic sign-in identities. Hosted authentication, real field accuracy and concurrent production workloads remain unverified. Speech training and accuracy work are deferred.

### Watch the live walkthrough

With the D-drive Ollama server running, use `./pilot-d.ps1 show` to open a separate Chrome window with a guided tour. It uses sample accounts and disposable records on port 4296. Use Pause and Resume in the caption bar. After the tour, explore the second worker assignment. Close the window to end the session and discard its records. Avoid starting the acceptance suite while this window is open because it uses the same port.

As a worker, open Assignments and choose an editable assignment. **Demo examples** provides editable practice text across ten industries in English, Telugu and Hindi. Close the panel to discard edits. Use **Voice dictation** for a recording and review its transcript separately. **Ask Sakshi** answers questions about saved progress, missing checkpoints and recorded observations using local Ollama. Unsaved drafts stay out of chat.

The five-role walkthrough uses synthetic sign-in identities and disposable PostgreSQL. Local chat, follow-ups, PDF citations, validation and review handoffs worked in the visible tour. The equipment label passed OCR in the isolated acceptance suite, but both the visible tour and its GPU retry returned an image processing error. Keep manual review available. This pilot still needs field and production verification.

### Local AI and voice updates

- **Ollama assistant** reviews saved assignment answers for missing information. Workers review suggestions before changing the record. Image review requires a compatible local model configured with `FIELDSAKSHI_VISION_MODEL`.
- **Local dictation** supports English, Telugu and Hindi. Audio is sent to the local server for transcription. Sign-in and assignment access checks still require Supabase connectivity.
- **Drafts** stay separate by checkpoint and language while the assignment is open. Switching back restores the corresponding transcript. Save your observation before leaving the page.
- **Accuracy remains under evaluation.** All five live sample requests returned transcripts. English matched the sample exactly. Telugu and Hindi used the expected scripts but contained wording errors. Some generated recordings also had pronunciation issues. Check names, numbers and negations against the original speech before saving.

### Run on Windows

Use Node.js 22, npm and Python 3.11. From the repository root in PowerShell, build the frontend and install the API dependencies.

```powershell
npm install
npm run build
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r api/requirements.txt
```

For local AI, install Ollama and run `ollama pull nemotron-3-nano:4b`, or set `FIELDSAKSHI_MODEL` to an installed text model. Manual entry remains available without Ollama.

For dictation, run the base setup first. The second command installs and verifies Whisper Large V3 Turbo for multilingual fallback. English uses verified Turbo when available and Base otherwise. For Telugu and Hindi, see [IndicConformer setup](CONNECTED.md#indicconformer-setup). Downloads require internet access. On Windows, the default speech directory is `D:\Field Sakshi\speech`. If needed, set `FIELDSAKSHI_SPEECH_DIR` to a writable absolute path before both setup and startup.

```powershell
.\.venv\Scripts\python.exe setup_speech.py
.\.venv\Scripts\python.exe setup_speech.py --indic
```

Start the pilot. This example uses port 3002. Omit the first line for the default port 3000 in a fresh shell.

```powershell
$env:FIELDSAKSHI_PORT = "3002"
.\.venv\Scripts\python.exe start_pilot.py
```

Open [the connected workspace](http://localhost:3002/#/connected). Rebuild after frontend changes and restart FastAPI after backend changes.

### Try dictation

1. Sign in as a field worker and open **Assignments**. Choose an assigned, active or returned task. Closed tasks are read-only.
2. Select **Spoken language** and **Target checkpoint**. Click **Dictate observation** and allow microphone access.
3. Speak for up to 60 seconds, then choose **Stop and transcribe**. Review and correct the text.
4. Choose **Append to observation**, then **Save observation**. Refresh the assignment to verify the saved text.

### Developer checks

Run `npm test` and `python -m unittest discover -s api` with the API dependencies installed. The local acceptance run passed 15 JavaScript tests, 16 Python tests, both SQL suites and the production build. The browser regression in `connected-browser.mjs` uses simulated services. The separate integration suite runs local Ollama, FastAPI and disposable PostgreSQL.

## Interactive demo

### Worker assistant

See FIELD_ASSISTANT.md for the current feature review and implementation plan. Use Explore Demo → Field Worker → AI Field Assistant → FS-2027-0050 to test a custom assignment. Use synthetic input only. Checkpoint media and pending answers are stored locally in IndexedDB. Use Demo Lab → Reset demo data to clear the selected organisation’s device records.

### Open immediately

For the standalone download, open FieldSakshi-Assistant.html in Chrome. For a Git checkout, use the development commands below. No network or API keys are needed for the snapshot. Only use fictional data. Local storage persists in the current browser. Use the same tab for every handoff. Reset demo data in Demo Lab to restore sample tasks for the current organisation.

### Run the editable React project

Use Node 22 and npm. From the extracted folder run:

    npm install
    npm run dev

Open the printed URL. npm run build creates dist. The standalone snapshot does not update when source changes. The development machine used cached dependencies because registry DNS was unavailable. A fresh online installation remains unverified.

### Main demonstration

1. Explore Interactive Demo opens Priya’s supervisor overview. Open demo task FS-2027-0042. Continue as Ravi.
2. Start the survey, simulate speech, stop and confirm the transcript. Capture the blurred sample, retake and record 30 × 20 feet.
3. Read the measurement sheet. Inspect Evidence → DOC-01 to see the simulated extraction. Confirm the 18 ft width. The original 600 ft² remains visible alongside the recomputed 540 ft².
4. Attempt completion and provide the missing site ID. Ask the structural question. The assistant refers the professional decision to a human.
5. Generate the dossier. In Completion review, select both declaration boxes. Use Report preview or Download JSON and submit.
6. Continue as supervisor, refer to the expert, continue as Arjun and enter a fictional review. Return to Priya and close the documentation. Switch to operations or administration for charts or audit history.

### Custom workflow

Use Demo Mode to select Organisation Administrator. Create a template, publish the authorised demo version, add steps in Checklist Builder and preview the worker view. Switch to Supervisor → Create Task. Assign to Ravi and pick that template. The assignment stores its own snapshot. The worker sees the configured steps. For numeric rules use a field name equal to a checkpoint label. Enter dropdown options as comma-separated labels.

## Demo storage and simulation limits

The general sample uploader uses in-memory previews. Configurable checkpoints can persist selected files and optional microphone recordings locally. Metadata, fictional profile fields and observations stay in browser storage. The general sample uploader loses previews on refresh. Clearing site data removes the local workspace. No passwords are saved. Speech recognition, OCR, image verification, stress cases, AI decisions and networking are scripted. This system cannot certify safety or grant professional approvals.

See MODULE_STATUS.md for module coverage and actual test scope. APPLICATION_MAP.md lists navigation. ARCHITECTURE.md documents future data relationships. IMPLEMENTATION_PLAN.md identifies the Phase 1 boundary.
