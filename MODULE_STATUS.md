# FieldSakshi AI · Phase 1 frontend coverage

Each section describes the demo surface. Mock interactions are not production services.

## MODULE 1 — PUBLIC LANDING PAGE

Landing page, illustrated field preview, capabilities, industries, walkthrough, responsible AI, FAQ and contact links.

## MODULE 2 — AUTHENTICATION

Eleven public account states with local-only navigation and a five-role demo selector.

## MODULE 3 — ORGANISATION ONBOARDING

Six-step wizard with local organisation creation, separate data and an invitation record.

## MODULE 4 — SHARED WORKSPACE LAYOUT

Shared shell, grouped sidebar, mobile drawer and worker shortcuts, search, role selector, account menu and theme.

## MODULE 5 — FIELD WORKER WORKSPACE

Schedules, task views, filters, sorting, pagination and progress.

## MODULE 6 — AI-GUIDED FIELD TASK WORKSPACE

Guided checklist, manual input and sample English or mixed Telugu-English transcript, animated recording states and pause/resume.

## MODULE 7 — EVIDENCE CAPTURE AND LIBRARY

File and camera inputs, drag and drop, quality fixtures, replacements, metadata, filters and grid/table views.

## MODULE 8 — DOCUMENT INTELLIGENCE

Document drawer with two simulated pages, marked regions, zoom, editable values and six document fixtures.

## MODULE 9 — EVIDENCE RECONCILIATION ENGINE

Twelve discrepancy categories, source comparison, clarification, revision notes and recalculation.

## MODULE 10 — VALIDATION AND AI GOVERNANCE

Four decision states, policy explanations and professional-boundary simulations.

## MODULE 11 — TASK COMPLETION AND REPORTS

Declaration, submission, fifteen-section example dossier, print dialog and JSON export.

## MODULE 12 — SUPERVISOR DASHBOARD

Assignment lifecycle, workload, date and board views, correction requests, referral and closure.

## MODULE 13 — DOMAIN EXPERT WORKSPACE

Professional review queue, comments, information requests, human outcome and history.

## MODULE 14 — OPERATIONS MANAGER DASHBOARD

Period comparison, charts, drill-down, region and department filters, operational estimates and CSV.

## MODULE 15 — ORGANISATION ADMINISTRATOR

Employee management, permission matrix, policy configuration, security and integration status.

## MODULE 16 — CONFIGURABLE TASK TEMPLATE BUILDER

Template drafts and publication, version history, duplication, archiving, preview, step editing and reordering.

## MODULE 17 — VALIDATION RULE BUILDER

Condition examples, comparisons, severity and reviewer configuration, enable/disable and rule history.

## MODULE 18 — NOTIFICATIONS AND COMMUNICATION

Notification categories, read controls, task links, preferences and comments.

## MODULE 19 — AUDIT TRAIL

Event records, original and revised task snapshots, timeline, filters, details and CSV.

## MODULE 20 — OFFLINE AND CONNECTIVITY EXPERIENCE

Offline toggle, local changes, pending evidence, retry and conflict simulation.

## MODULE 21 — PROFILE AND SETTINGS

Role and contact profiles, image preview, language, appearance, privacy, session screens and help.

## MODULE 22 — EVALUATION AND DEMO LAB

Separate developer area with ten scripted scenarios, reset controls, seven evaluation dimensions and unmeasured metrics.

## MODULE 23 — COMPLETE INTERACTIVE DEMO WORKFLOW

Connected supervisor → worker → supervisor → expert → supervisor workflow, with analytics and audit updates.

## Test results

- Build passed with non-fatal module directive and large bundle warnings.
- All eight Node tests passed, covering assignment integrity, local separation, role routes, corrections, reports, numeric rules, OCR fixtures and notifications.
- Chrome smoke passed. All 76 sidebar entries across five roles, the complete guided workflow, reload, theme persistence, task creation, cross-role search, reset and template persistence were exercised.
- Chrome journeys passed. Covered extraction, correction, evidence metadata, queue conflict, template publication, generic assignment, report download, closure, audit CSV and analytics CSV. Each role menu entry was checked for page-level overflow at 360, 390, 768, 1024, 1440 and 1920 pixels.
- Access suite passed. Covered 11 authentication and onboarding routes, role denial, organisation switch, keyboard drawer interaction, ten stress scenarios and unread controls.
- The single-file snapshot opened in Chrome from disk. Full browser suites used the Vite production preview.
- No real camera hardware, screen-reader audit, non-Chromium browser or online installation was tested. Layout measurements do not establish perfect visual or keyboard accessibility.

## Scope

The prototype is for fictional data. Production auth, server-side access enforcement, private media storage, PDF generation, immutable event history, notifications, background sync and inference are disconnected. A local print dialog supports saving PDF where the browser provides that option. Charts use illustrative dates, rates and costs. Template settings describe the demonstration protocol. Advanced configuration, policy choices and user assignments are local representations. The fixed demo personas remain selectable. The registered EY case pack has not been supplied.
