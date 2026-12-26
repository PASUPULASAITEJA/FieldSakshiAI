# FieldSakshi AI · Worker readiness review

## First run

Open FieldSakshi-Assistant.html in Chrome. Choose Explore Demo, Field Worker, then AI Field Assistant. On mobile use Assistant. Select FS-2027-0050 in Deccan Field Services. This is a fictional claim-verification visit using the configurable checklist. Use a fictional reference, a sample photo, and a typed note. Recording is optional and requires permission. Reload using the same browser and file location. Use test data only. For training, FS-2027-0042 retains the scripted rooftop exercise. The two paths deliberately do different things.

## What changed

The worker chooses a site before starting. The new checklist panel shows the checkpoint, required evidence, source, units, fallback instructions and a supervisor help request. The local store can retain pending input and selected checkpoint files. The browser can capture an optional voice note for a voice observation. Workers must enter text themselves. No external transcription, model or upload service is invoked.

The training parser accepts a narrow set of labelled feet measurements, basic English number words from the fixture, Telugu labels with digits, and an explicit pair such as 30 by 20 feet. It refuses ambiguous phrases. It is a demonstration of fail-closed input handling. It does not understand general conversation, unit conversion or Telugu speech. The rooftop sheet and quality decisions remain fixtures. Never present them as measured results.

A revision invalidates later answers, prior declarations and review state. Retired checkpoint evidence stays in the record. Required media needs a current attachment, and a missing local file blocks the normal submission and closure controls. This checks availability only. A blurry or irrelevant photo can still be present. Neither a file name nor a successful local save constitutes verification.

## Source map

| File | Responsibility |
| --- | --- |
| src/Assistant.jsx | Task selection, local microphone, media preview and field inputs |
| src/field.js | Training parser, evidence requirements, conditional steps and answer revision |
| src/device.js | IndexedDB operations and local availability checks |
| src/Checklist.jsx | Configurable task execution and review transitions |
| src/Survey.jsx and src/model.js | Separate scripted training experience |
| src/Evidence.jsx | Evidence library and local checkpoint previews |
| src/main.jsx | Role navigation, organisation and task selection |
| field-browser.mjs and field.test.js | Worker regression scenarios |

## Delivery plan for a real pilot

The proposed order below is an engineering recommendation. None of the following should be presented as an existing production service.

### 1. Establish one authoritative task record

Use the React client for guidance. Use a backend with authenticated sessions, organisation memberships, stable user IDs, task assignments and object-level permissions. Supabase Auth, Postgres and private Storage plus a FastAPI worker are a plausible fit for the existing plan. Keep one service responsible for authorising state transitions. A client-provided role or organisation ID cannot grant access.

Every assignment should pin a published protocol version. Give each checkpoint a permanent ID, expected answer schema, unit, evidence requirements, branching conditions, retry policy and escalation policy. Replace magic step numbers and answer array indexes with explicit states and ID references. Compute derived values from named fields. Treat the rooftop exercise as one versioned template. Keep organiser protocols immutable during execution.

Acceptance check: a supervisor assigns to Ravi. Ravi sees the assignment on a second device. Another worker and another organisation cannot read it, including attachment URLs. Editing a template cannot change an active assignment.

### 2. Preserve field work under interruption

Use device-local drafts and a durable outbox. Record a client event ID, task revision, checkpoint ID, device timestamp, operation type and upload dependency. Validate size and media type server-side. Keep originals in private storage, record the server receipt and prevent duplicate effects on retry. Separate saved locally, uploading, accepted, rejected and conflicted. Keep both versions on conflict and ask a reviewer. Recheck access on resume, cancellation and reassignment.

Acceptance check: cut connectivity during capture, close the app, reopen, reconnect twice and verify one recorded answer and one received attachment. Test full storage, revoked microphone permission, expired login, low battery interruption and device loss. The current offline toggle and local browser store do not establish these guarantees.

### 3. Make voice interaction useful

Support push-to-talk, a visible recording state, stop, cancel, retry and manual entry. Ask for permission before capturing. Obtain a separate decision on retention and processing before uploading recordings. Start with English and Telugu-English. Collect approved evaluation examples including accents, noisy sites, silence, overlapping speech, serial numbers, decimal points, negative statements and self-corrections. Measure field-level correctness, especially units and identifiers.

Proposed structured candidate fields include checkpoint ID, field ID, raw utterance, proposed value, unit, source span, locale, confidence if supplied and confirmation state. Keep unknown values null. Ask one targeted question at a time. The worker can confirm, edit, repeat, pause, ask for help or escalate. If extraction fails, preserve the recording and offer manual entry. Read prompts back only when the user enables audio output.

Acceptance check: “Width is twenty, sorry eighteen feet” must request confirmation of the final candidate and retain the original. “I could not measure it” leaves width empty. An equipment code containing digits cannot become a dimension.

### 4. Connect evidence to each conclusion

Inspect the actual photo or document for readability, framing, duplicates and the presence of the required asset. Return uncertain results for human review. Link each extracted value to an attachment revision, page, region or audio timestamp. Preserve the exact source and record corrections separately. Treat instructions inside documents as evidence content only.

Use deterministic validation for units, tolerance, identifier matching, completeness and arithmetic. A model may propose values and explain a rule. It cannot authorise completion. If a worker says 20 ft and a sheet says 18 ft, show both and ask for a source-backed decision. Do not automatically prefer either source. A confirmed width change must invalidate dependent results, re-run calculations and refresh reports.

Acceptance check: a 30 ft length produces 600 ft² for 20 ft width and 540 ft² for 18 ft width. An unreadable sheet cannot supply either value. A worker who cannot resolve the discrepancy can request help without certifying the task.

### 5. Close the human review loop

Store clarification requests with recipient, due time, status, attachments and checkpoint. Notify the supervisor. Return only affected items and dependent checks. Route professional decisions to a qualified reviewer. Keep documentation acceptance separate from engineering clearance. Generate versioned reports from confirmed observations with exceptions, original references, calculations, correction reasons and reviewer identity.

Acceptance check: simultaneous reviewers cannot silently overwrite one another. A worker cannot clear their own professional escalation. An unresolved question stays visible in the report. A previously submitted report remains reproducible after a correction.

### 6. Pilot and release criteria

Pilot one approved protocol, one region and two languages first. Verify on workers’ actual phones, including cheap Android devices and poor networks. Observe how many visits finish without supervisor assistance. Track time per checkpoint, retakes, reviewed field accuracy, discrepancy precision and recall, false acceptance, sync loss, retry duplication, response time and cost per accepted report. Agree on acceptance thresholds with field supervisors. Treat data loss, unauthorised access, invented measurements and unsupported professional approvals as release blockers.

## Limitations of this release

The demo role switcher, local task state and simulated reviews remain. A device is one shared browser profile. Storage can be cleared or evicted, and there is no cross-device recovery. Media applies to the configurable checkpoint path. The separate training and general upload tools still include session-only previews and simulated extraction. JSON exports reference local attachments without embedding their bytes. No organiser case pack, external service, cloud deployment or production authorisation was added.


## Verification for this revision

The production build completed with a large-bundle warning. Twelve Node tests passed. Chrome passed the existing role and rooftop smoke suite, the custom assignment journey suite, the access and scenario suite, and the new worker browser test. The new test also passed against the standalone HTML. It used a synthetic browser microphone and a PNG fixture at a 390-pixel viewport. No physical-device, real language recognition, multi-user or live network test is implied.
