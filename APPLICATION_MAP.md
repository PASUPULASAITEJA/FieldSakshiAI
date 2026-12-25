MODULE 1 — PUBLIC LANDING PAGE

MODULE 2 — AUTHENTICATION

MODULE 3 — ORGANISATION ONBOARDING

MODULE 4 — SHARED WORKSPACE LAYOUT

MODULE 5 — FIELD WORKER WORKSPACE

MODULE 6 — AI-GUIDED FIELD TASK WORKSPACE

MODULE 7 — EVIDENCE CAPTURE AND LIBRARY

MODULE 8 — DOCUMENT INTELLIGENCE

MODULE 9 — EVIDENCE RECONCILIATION ENGINE

MODULE 10 — VALIDATION AND AI GOVERNANCE

MODULE 11 — TASK COMPLETION AND REPORTS

MODULE 12 — SUPERVISOR DASHBOARD

MODULE 13 — DOMAIN EXPERT WORKSPACE

MODULE 14 — OPERATIONS MANAGER DASHBOARD

MODULE 15 — ORGANISATION ADMINISTRATOR

MODULE 16 — CONFIGURABLE TASK TEMPLATE BUILDER

MODULE 17 — VALIDATION RULE BUILDER

MODULE 18 — NOTIFICATIONS AND COMMUNICATION

MODULE 19 — AUDIT TRAIL

MODULE 20 — OFFLINE AND CONNECTIVITY EXPERIENCE

MODULE 21 — PROFILE AND SETTINGS

MODULE 22 — EVALUATION AND DEMO LAB

MODULE 23 — COMPLETE INTERACTIVE DEMO WORKFLOW

## Hash routes by role

### Field Worker
- Dashboard → #/dashboard
- My Tasks → #/my-tasks
- AI Field Assistant → #/ai-field-assistant
- Active Survey → #/active-survey
- Evidence Library → #/evidence-library
- My Reports → #/my-reports
- Corrections → #/corrections
- Offline Queue → #/offline-queue
- Notifications → #/notifications
- Help → #/help
- Profile → #/profile
- Settings → #/settings
- Demo Lab → #/demo-lab

### Supervisor
- Overview → #/overview
- Task Management → #/task-management
- Create Task → #/create-task
- Team Members → #/team-members
- Review Queue → #/review-queue
- Evidence Review → #/evidence-review
- Discrepancies → #/discrepancies
- Corrections → #/corrections
- Escalations → #/escalations
- Reports → #/reports
- Team Analytics → #/team-analytics
- Notifications → #/notifications
- Help → #/help
- Profile → #/profile
- Settings → #/settings
- Demo Lab → #/demo-lab

### Domain Expert
- Dashboard → #/dashboard
- Assigned Escalations → #/assigned-escalations
- Pending Reviews → #/pending-reviews
- Evidence Explorer → #/evidence-explorer
- Review History → #/review-history
- Notifications → #/notifications
- Help → #/help
- Profile → #/profile
- Settings → #/settings
- Demo Lab → #/demo-lab

### Operations Manager
- Executive Overview → #/executive-overview
- Operational Analytics → #/operational-analytics
- Regional Performance → #/regional-performance
- Team Performance → #/team-performance
- Task Performance → #/task-performance
- Evidence Quality → #/evidence-quality
- Discrepancy Analytics → #/discrepancy-analytics
- Escalation Analytics → #/escalation-analytics
- Cost Analysis → #/cost-analysis
- Reports → #/reports
- Notifications → #/notifications
- Help → #/help
- Profile → #/profile
- Settings → #/settings
- Demo Lab → #/demo-lab

### Organisation Administrator
- Admin Overview → #/admin-overview
- Organisation Profile → #/organisation-profile
- User Management → #/user-management
- Roles and Permissions → #/roles-and-permissions
- Departments → #/departments
- Regions → #/regions
- Task Templates → #/task-templates
- Checklist Builder → #/checklist-builder
- Validation Rules → #/validation-rules
- AI Governance → #/ai-governance
- Language Configuration → #/language-configuration
- Evidence Policies → #/evidence-policies
- Integrations → #/integrations
- Audit Logs → #/audit-logs
- Security → #/security
- Data Retention → #/data-retention
- System Settings → #/system-settings
- Notifications → #/notifications
- Help → #/help
- Profile → #/profile
- Settings → #/settings
- Demo Lab → #/demo-lab
Shared detail views use #/task/:id and #/report/:id. Public routes start at #/ and #/sign-in. Other authentication screens use the slug of their label in ui.jsx. Document and validation panels are inside tasks.
## Public and embedded routes

Public fragments include #/, #/sign-in, #/create-account, #/forgot-password, #/reset-password, #/email-verification, #/accept-organisation-invitation, #/join-organisation, #/create-organisation, #/choose-organisation, #/access-denied and #/session-expired.

Open a task through #/task/FS-2027-0042 for the sample organisation. Its local tabs cover Overview, Checklist, Evidence, Instructions, Activity, Comments, Validation, Discrepancies and Review. The document drawer opens from an evidence card. Completion controls appear at the reporting stage. A separate #/report/FS-2027-0042 route shows the generated dossier. Developer tools use #/demo-lab.
