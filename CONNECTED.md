# FieldSakshi connected pilot

This build includes dist. With Python 3.11 in the extracted project directory run

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r api/requirements.txt
.\.venv\Scripts\python.exe start_pilot.py
```

Open http://127.0.0.1:3000/#/connected for the connected pilot. The root remains the fictional demo. Use the FastAPI server for connected use. Vite alone does not serve the API. Rebuild after source changes with npm install and npm run build before restarting FastAPI.

## Supabase

The project vfjqjuhvzwccujdmraee already has the migration and FieldSakshi organization. Do not rerun the migration there. Only the publishable key ships with this build. For another project set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY on the server, apply both migrations in order and create an fs.org record. Configure email confirmation and the correct site URL in Auth before inviting users. Use HTTPS for hosting. Never supply a secret key.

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
6. Refresh to see other users' changes. Unsaved edits may be lost on navigation. Check history after a connection failure before retrying.

FastAPI validates command shapes and forwards the user bearer token. Supabase verifies that token. The database function owns authorization, state transitions, version checks and history in one transaction. Direct table access is intentionally closed. The RPC is callable by authenticated users, so every business rule must also be enforced in SQL.

Run python -m unittest api.test_api and node connected-browser.mjs after installing dependencies and Chrome. Browser tests simulate remote responses. supabase/test.sql uses temporary fixtures in a rolled back transaction for an isolated test environment.

## Scope

Text-only pilot. No live speech, media sync, password recovery UI, role revocation UI, offline synchronization, pagination or migration of demo data. Before wider rollout verify email delivery, recovery and redirects, membership removal, tenant isolation, retention and real-device behavior. Use synthetic data until live tests pass.
