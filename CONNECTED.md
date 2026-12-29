# FieldSakshi connected pilot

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
| 5–7 | Worker queue, guided text checkpoints, audio recording, private task files, image exposure and resolution warnings | No automated speech transcription. Hardware permissions vary. |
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

Set FIELDSAKSHI_MODEL and FIELDSAKSHI_VISION_MODEL to locally installed Ollama model names before launching start_pilot.py. Use a vision-capable local model for images. Restart the Python process after changing server code or configuration. The app sends only saved checkpoint text or one selected image to the server's local Ollama endpoint on request. Keep cloud inference disabled. Suggestions do not change answers, approvals or task state. An unavailable model leaves the manual workflow usable.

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
