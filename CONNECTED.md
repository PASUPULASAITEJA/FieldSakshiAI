# FieldSakshi connected pilot

For this machine, use the [D-drive launcher](#reproducible-local-acceptance-tests) below. Its Ollama service is separate from the system default. The generic checkout instructions assume a separately configured model runtime.

For a source checkout, run npm install and npm run build first. With Python 3.11 in the extracted project directory run

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r api/requirements.txt
.\.venv\Scripts\python.exe start_pilot.py
```

Open http://127.0.0.1:3000/#/connected for the connected pilot. The root remains the fictional demo. Use the FastAPI server for connected use. Vite alone does not serve the API. Rebuild after source changes with npm install and npm run build before restarting FastAPI.

## Supabase

The project vfjqjuhvzwccujdmraee already has the migration and FieldSakshi organization. Do not rerun the migration there. Only the publishable key ships with this build. For another project set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY on the server, apply all migrations in filename order in order and create an fs.org record. Configure email confirmation and the correct site URL in Auth before inviting users. Use HTTPS for hosting. Never supply a secret key.

The first administrator email is already reserved in the connected pilot. Only for a fresh database, a trusted project administrator provisions the first approved email via the SQL editor, replacing both placeholders with confirmed values.

```sql
insert into fs.invites(email,org,role)
values(lower('<approved email>'),'<organization uuid>'::uuid,'admin');
```

Create an account, confirm the email and return to the connected URL to sign in. Only verified matching email addresses can claim memberships. Administrator authorization records an email but sends no mail. Share the link separately. Use separate verified accounts for each role. One organization and one role per identity in this pilot. Browser sessions live in memory only. Sign out before leaving.

## Test the pilot

1. Authorize worker, supervisor, operations and expert emails. Each must register and sign in.
2. Operations or supervisor assigns a worker a site and one text prompt per line.
3. Worker refreshes and saves each observation. Submit the saved answers.
4. Supervisor returns with a note. Worker saves a correction and resubmits.
5. Supervisor escalates. Expert records a review. Supervisor closes documentation.
6. Refresh to see other users' changes. Unsaved worker observations survive sidebar navigation in memory. Reloading the tab clears them. Save all other forms before leaving a page. Check history after a connection failure before retrying.

FastAPI validates command shapes and forwards the user bearer token. Supabase verifies that token. The database function owns authorization, state transitions, version checks and history in one transaction. Direct table access is intentionally closed. The RPC is callable by authenticated users, so every business rule must also be enforced in SQL.

Run python -m unittest api.test_api and node connected-browser.mjs after installing dependencies and Chrome. Browser tests simulate remote responses. supabase/test.sql uses temporary fixtures in a rolled back transaction for an isolated test environment.

## Connected implementation checklist

Use synthetic data only. The signed-in dashboard uses membership from the server. The demo remains isolated and cannot grant access. Refresh within the workspace after handoffs. Browser reload clears the session.

| Plan modules | Available in connected pilot | Remaining or limited |
|---|---|---|
| 1–4 | Public entry, email sign-in, invited membership, five dashboards | Self-service organization setup, password recovery, active member revocation |
| 5–7 | Worker queue, guided text checkpoints, local dictation, private task files, image exposure and resolution warnings | Speech requires separate local models and microphone permission. Accuracy varies. |
| 8–10 | Optional local image transcription and answer review, numeric limits, reference comparisons, explicit exception notes | No PDF extraction, model evaluation or full policy editor |
| 11–14 | JSON reports, CSV, browser print, correction loop, human escalation and closure, live counts | Expert access ends after review. No historic cost model. |
| 15–17 | Team invitations, publishing, copying and archiving shared protocols, rule prefixes saved in assignment snapshots | No graphical rule editor or draft collaboration |
| 18–21 | In-app notifications after refresh, device read status, activity, account summary, offline in-tab drafts | No background sync, email dispatch or persistent offline files. Admin feed shows the latest 200 task events. |
| 22–23 | Isolated demo scenarios and connected handoff checks | No production evaluation corpus or measured model accuracy |

## Testing and operations

Run npm test, python -m unittest api.test_api and node connected-browser.mjs. Browser regression uses simulated services. Run supabase/test.sql and supabase/workspace.test.sql in a test project. They roll back their synthetic records.

Checklists accept [number], [range:0:100], [match:1] or [evidence] followed by a space and checkpoint name. Match compares with an earlier answer. Evidence requires a task attachment. EXCEPTION: followed by a detailed note of at least ten characters allows human review of discrepancies, including missing files. It does not certify compliance.

Attachments are private PostgreSQL bytea records, limited to ten per assignment and 2 MiB per file. Only use synthetic files. There is no malware scanning, retention automation or production storage policy. Do not open untrusted downloads. Review server capacity before broader rollout.

## Optional AI

Set FIELDSAKSHI_MODEL and FIELDSAKSHI_VISION_MODEL to installed local Ollama models before launching start_pilot.py. Use a vision model for images and keep cloud inference disabled. Restart after server changes. Review sends saved checkpoint text or a selected image to local Ollama. Manual work remains available without AI.

### Worker questions and practice

In Assignments, open Ask Sakshi on an assigned, active or returned job. Try “What is missing?” then “What was saved here?” The chat retains six turns per assignment revision in tab memory, including after closing the panel. Clear chat, sign out or reload to discard them. POST /api/chat reloads the caller's worker scope through field_command, rejects stale revisions and sends the title, state, checkpoint labels, selection, question and up to three earlier questions with checkpoint numbers to local Ollama. The model selects an intent and checkpoint. FastAPI renders facts from the saved record. Chat has no write or approval commands. Check the selected checkpoint because intent recognition can be wrong. Long checklists may exceed the context limit.

Demo examples contains 30 editable samples across construction, agriculture, solar energy, telecommunications, manufacturing, insurance, healthcare, logistics, electrical maintenance and water infrastructure. Choose English, Telugu or Hindi. Practice edits disappear on close. Real dictation still uses /api/transcribe and the installed speech runtime. Review, append and save separately. Speech training is deferred.

Run `python -m unittest discover -s api` for the API tests and `node connected-browser.mjs` after building for the simulated worker workflow. These checks do not establish live model quality or production access.

### Local document and image review

For Tasks 5–9, use the existing worker, operations, supervisor, expert and administrator accounts. Assignment access comes from the caller's workflow scope. The admin dashboard uses counts. Operations can track exceptions, supervisors can return or escalate them and experts can review escalated work. Only workers on editable assignments have chat. Review findings never trigger a decision automatically.

For document search, attach a trusted synthetic text PDF or UTF-8 TXT procedure and select it under Answer source. Configure FIELDSAKSHI_EMBED_MODEL with a locally installed Ollama embedding model (default nomic-embed-text). The server checks the file against the assignment, extracts up to 24 pages and 48 overlapping passages, then embeds them and the question on demand. The closest passage above the 0.45 cosine threshold appears with filename, page and normalized character offset. This threshold has not been calibrated. No persistent index or scanned-PDF OCR is provided. An attachment is not proof that a procedure is approved. Use synthetic inputs only. PDF parsing is not sandboxed.

Local AI assistant can inspect one authorized JPEG, PNG or WebP. Verify the suggested equipment, visible features, OCR and quality warnings against the original. Retake unclear images. Configured numeric, range, match and attachment checks now run on drafts. An attachment rule checks presence at assignment level. Record genuine discrepancies with EXCEPTION: and a detailed explanation for human review. Browser checks do not enforce database constraints.

For the D-drive pilot, keep OLLAMA_MODELS, temporary directories, package caches and application dependencies on D. Verify the running Ollama service uses that location before inference. No models ship with the app.

## Reproducible local acceptance tests

Use PowerShell in the D-drive checkout. The launcher expects the pinned Python packages in .deps, Vite and Playwright in this checkout or its D-drive parent, Chrome and Ollama. The disposable database test uses @electric-sql/pglite 0.6.4. No Supabase credentials are needed for the local tests.

1. Run `./pilot-d.ps1 serve` in a separate terminal. It uses loopback port 11449, CPU inference, D-drive model storage, and disables cloud inference. Keep the regular Ollama instance separate.
2. Run `./pilot-d.ps1 check` to check the text, embedding and vision weights. It checks the local manifest, model path reported by Ollama and weight size. It does not download missing models.
3. Run `./pilot-d.ps1 test` for Python tests, the Vite build, Node tests, the integrated worker journey and simulated UI regression. Ports 4296 and 4282 must be free. The model names are qwen2.5:0.5b, all-minilm:latest and qwen3-vl:2b.
4. Use `./pilot-d.ps1 start` only for the connected application. This mode uses the configured Supabase project. Signing in can claim an invitation. Keep production access separate from the disposable tests.

The integration fixture executes the repository migrations and SQL tests in ephemeral PostgreSQL. It substitutes a minimal auth schema, synthetic tokens and a loopback RPC adapter. The assignments, version checks, role transitions and attachment permissions run in PostgreSQL. The fixture does not validate hosted sign-in, token refresh, real organization provisioning, hosted policies or sustained concurrent load. Run `npm run test:postgres` for the SQL suites alone.

The worker assistant resolves explicit checkpoint numbers and follow-ups against the selected assignment. Check values against the original evidence. Chat results and visual interpretations are advisory. A human remains responsible for decisions. Before broader use, evaluate on representative material, review retention and access controls, isolate untrusted document parsing, and verify latency and concurrency on the target hardware.

### Local verification on 2 January 2027

The D-drive acceptance run passed 16 Python tests, 15 JavaScript tests, both PostgreSQL suites, the browser integration test and the simulated connected UI suite. The separate smoke, journey, access and field browser scripts passed. Vite built the production assets with a 922.40 kB main JavaScript chunk warning. The FastAPI test client reported an httpx deprecation warning.

In the integrated test, a worker saved SITE-72. The assistant selected the next checkpoint, retrieved the first saved value on request, repeated it on follow-up, reported progress and declined approval. Local embeddings retrieved the pump procedure from page 2 of a two-page synthetic PDF. The vision model read WATER PUMP and P4286 from a generated text label. This checks OCR on one clean sample. It does not establish recognition of equipment from geometry, hard-to-read labels or field conditions.

The supervisor escalated a documented exception, the expert reviewed it and the supervisor closed the task. The suite also checked invalid and unauthorized tokens, stale revisions, restricted images and removal of expert access. The synthetic identity adapter does not exercise hosted Supabase Auth. The larger model previously failed under memory pressure. The tested CPU profile now limits vision context to 2,048 tokens, batches to 64 and threads to four. It unloads vision weights after inspection. Expect cold starts and verify resource limits before accepting concurrent requests.

### Guided walkthrough

Use `./pilot-d.ps1 show` with the D-drive server running. The visible tour completed the five-role workflow. The later interactive OCR request and its separate GPU retry failed. The successful label test above applies to the isolated acceptance run only.

## IndicConformer setup

Keep model files outside the checkout. After the Whisper setup, place these files from the [pinned community INT8 conversion](https://huggingface.co/atharva-again/indic-conformer-600m-quantized/tree/24161a9b14e6c8f48b4ccc58356e1eb34ad659ae) under the speech directory configured by `FIELDSAKSHI_SPEECH_DIR` and restart the API.

- `indic-conformer/config/vocab.json`
- `indic-conformer/config/language_masks.json`
- `indic-conformer/onnx/encoder_quantized_int8.onnx`
- `indic-conformer/onnx/ctc_decoder_quantized_int8.onnx`

The CTC decoder file enables local IndicConformer for Telugu and Hindi. Incomplete installations can return 503. Without the decoder these languages require verified Whisper Large V3 Turbo. English prefers verified Turbo and otherwise uses Base. Audio is sent to the local API when recording stops. Supabase still verifies assignment access. Check the draft before appending, then save the observation.

### Worker regression · 29 December 2026 IST

At 19:03:25, a separate test edited drafts using reference text, appended all three to a test checkpoint and verified persistence after reload and sign-in. The 19:26:43 run tested raw recognition only. All nine Google FLEURS clips returned HTTP 200. Scores count word edits after Unicode normalization, case folding to lowercase and punctuation removal. Written numbers and digits remain distinct.

| Language | Word edits / reference words | Word error rate |
|---|---:|---:|
| English | 5 / 33 | 15.2% |
| Telugu | 6 / 32 | 18.8% |
| Hindi | 17 / 62 | 27.4% |

The sample contains only three clips per language. All exceed the proposed 10% limit. Next, investigate proper names and word boundaries, check numeric equivalence separately and test representative field instructions for critical errors before closing Task 3.
