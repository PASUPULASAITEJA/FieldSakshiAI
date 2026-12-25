# Architecture

HashRouter uses stable fragment paths for direct refresh. main.jsx coordinates Context, localStorage key sakshi1, the active role, organisation and navigation. model.js contains fixtures, permissions and the scripted transition function. Survey.jsx renders the evaluation protocol and report. Checklist.jsx uses per-assignment template snapshots. Modules.jsx contains operational queries, chart, configuration and lab views. ui.jsx provides shared forms and public surfaces.

## Future storage

Document the proposed future data entities:

- organisations
- profiles
- organisation_members
- roles
- permissions
- departments
- regions
- task_templates
- template_versions
- checklist_steps
- tasks
- task_assignments
- task_sessions
- observations
- evidence
- extracted_fields
- validation_rules
- validation_results
- discrepancies
- corrections
- escalations
- reports
- report_reviews
- notifications
- comments
- audit_logs
- evaluation_runs


Scope all rows by organisation_id. Join profiles via organisation_members to roles and permissions. Assign tasks to members and immutable template_versions. Each task_session owns observations and evidence. Link extracted_fields to source evidence, validation_results to rule versions, and corrections to both original observation and discrepancy. Record reviewer identities and immutable audit events transactionally with report versions.

Replace commit/update in main.jsx with authenticated repository calls. Proposed operations are listTasks(organisationId,filters), saveSession(taskId,version,patch), attachEvidence(sessionId,file), submitReview(reportId,decision), evaluate(sessionId,protocolVersion). Return typed errors for conflicts and denied access. Use Supabase RLS and private storage, FastAPI for validation and queued inference, idempotent event IDs for sync. No live services now.

## Current frontend modules

- domain.js derives sources, flags, decisions, snapshots, report data and local notifications.
- services.js defines local persistence, OCR sample extraction and scenario playback. Only fictional metadata enters these functions.
- Evidence.jsx and Review.jsx implement source capture, discrepancy actions and review panels.
- Admin.jsx, Rules.jsx and Modules.jsx cover local organisation administration.
- Operations.jsx groups task views and aggregate metrics.
- Shared.jsx contains preferences, inbox, queue simulation and evaluation UI.
- controls.jsx contains shared drawers, filters, tabs, metadata displays and object URL cleanup.
- style.css and extended.css define the responsive theme.

A demo role selector is intentionally available during evaluation. No client guard is a security boundary. Apply authenticated tenant scopes, role checks, database RLS, storage policy, server validation and append-only events before processing real data. The current audit history is mutable and provides no compliance guarantee.
