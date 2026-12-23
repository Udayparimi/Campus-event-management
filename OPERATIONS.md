# Operating Campus-event-management

[Project guide](README.md)  /  [HTTPS configuration](ops/Caddyfile)  /  [Recovery tool](ops/backup.py)

This is an opt-in configuration. A checkout provisions no DNS, accounts, schedule, secret or backup destination. Rehearse on an isolated host with synthetic data before accepting records. Keep development servers, database ports and local API ports inaccessible from the network. Use a dedicated host or isolated network namespace with trusted local processes.

## Access boundary

Anyone can browse the public event catalogue and sign up as a student. Only put publishable information in event details and organizer display names. Organizer signup requires an independent random `ADMIN_INVITE_CODE` of at least 32 URL-safe characters. Provision the first organizer privately, then remove the invite and restart. A shared invite is reusable while enabled. Confirm organizer identity separately. This app does not verify university enrollment.

Production uses [server-side sessions](https://expressjs.com/en/resources/middleware/session.html). MongoDB stores session state in `browser_sessions`. Sign-in rotates the session ID, requests reload the role and logout destroys the session. The `__Host-campus` cookie is Secure, HttpOnly and SameSite=Lax with an eight-hour maximum. Rotate `SESSION_SECRET` to invalidate existing cookie signatures. Keep request headers, QR codes, ticket paths and form fields out of logs. Apply upstream request limits and monitor failed sign-ins. Configure institutional identity, MFA and a verified recovery process before relying on institutional roles.

## Run behind HTTPS

1. Use an exact `SITE_ORIGIN` such as `https://app.example.org` without a path or trailing slash. Substitute a host you control, point DNS at the gateway and arrange certificate issuance on port 443. This configuration assumes direct HTTPS and disables HTTP redirects. Allow for HSTS when choosing the hostname. Test on a dedicated staging hostname.
2. Inject secrets at runtime through a service manager or secret store. Use separate scopes for public builds, the app, Caddy and the backup process. Never use a frontend-prefixed variable, shell argument, public log or Git file for a credential.
3. In `frontend` run `npm ci` and `npm run build` on Node 24 without runtime secrets. Run the API on port 5000 with `NODE_ENV=production`, `SITE_ORIGIN` and a unique `OPERATOR_KEY` of at least 32 random URL-safe characters. Caddy needs the same origin and key. It overwrites any client-supplied operator header. If changing ports, match API `PORT` with gateway `API_PORT`. Use a separate random `SESSION_SECRET` of at least 32 URL-safe characters on the API. Development JWTs are disabled. Run **one** API process per database because seat changes are serialized per process.
4. Give the API a dedicated `MONGO_URI` with an explicit database name and an authenticated connection to a private MongoDB replica set. Use TLS and limit privileges to that database. Run `npm ci` and `npm start` in `backend`.
5. From the repository root, run the following with Caddy 2.11 configured as an unprivileged service with port binding permission. Provide read access only to necessary resources. Keep certificate storage persistent. Do not export expanded configuration.

```sh
caddy validate --config ops/Caddyfile --adapter caddyfile
caddy run --config ops/Caddyfile --adapter caddyfile
```

Check anonymous catalogue access, a 401 on `/api/auth/me` and a 403 when a student tries to create an event. Check that logout prevents access after reload. Confirm foreign origins are rejected and responses are marked private and no-store. Monitor availability and sanitized status counts separately. The example disables proxy logs and the admin API. Restart to apply changes.

## Encrypted recovery

Use a separate Python 3.12 virtual environment at `.venv`. Run these from the project root using that environment. The isolated test requires `mongod` on PATH or its absolute executable path in `TEST_MONGOD`. It launches a temporary loopback server.

```sh
python -m pip install -r ops/requirements.txt
python ops/test_backup.py
```

Provision a unique 32-byte random key in a secret manager. Mount its 64 hexadecimal characters as an owner-readable file at `BACKUP_KEY_FILE`. Use an existing, owner-only `BACKUP_DIR` on a separate protected off-host volume. Both paths must be absolute and outside Git. Keep the key outside the backup directory, escrow a separate copy and track key versions for older archives. Use file mode 0600 and directory mode 0700 or equivalent private Windows ACLs. Never send keys through chat.

Supply a read-only `MONGO_URI` for the named source database with collection and index listing permissions. The tool uses a [snapshot session](https://www.mongodb.com/docs/manual/reference/read-concern-snapshot/) for records in `users`, `events`, `registrations`. Avoid schema or index changes during capture. Set `BACKUP_OFFLINE=1` only for a standalone server with all writers stopped. The archive covers existing listed collections and indexes. It excludes session collections and legacy PIN and identity proof fields. Treat password hashes and registration details as sensitive. Restored users sign in again. Set `RESTORE_URI` only for a drill, using a separate isolated server with permission to list databases and create a new database whose name begins with `restore_`. A failed restore can leave partial data. Inspect it in isolation and choose a fresh target for retries. Never point recovery at the production cluster.

```sh
python ops/backup.py create
python ops/backup.py verify /absolute/path/to/archive.enc
python ops/backup.py restore /absolute/path/to/archive.enc
```

Replace the example archive path with the file produced by `create`. The tool uses [AES-256-GCM](https://cryptography.io/en/latest/hazmat/primitives/aead/) and verifies the encrypted output by reading it back. Wrong keys, damaged archives and existing restore targets fail closed. Compare counts, sample records and application behavior in an isolated instance before considering cutover. Keep the original intact. The utility holds records in memory and limits serialized data to 128 MiB. Move to managed backups with point-in-time recovery before approaching that size.

## Scheduling and incident response

The [service](ops/backup.service) and [timer](ops/backup.timer) are inactive Linux systemd examples. Adapt the checkout, Python, user and environment paths to the host. Give `app-backup` read access to the source and key and write access only to backup storage. Require the backup mount to be present and configure an external failure alert. Install both units using the same unique project-specific basename in `/etc/systemd/system`. Run a manual create, verify and restore before enabling the corresponding timer. It runs daily at 02:15 UTC with up to 15 minutes of jitter.

Set recovery objectives and retention with the data owner. Alert on job failures and a missing daily archive. Rehearse restore monthly and after schema or key changes. No automatic deletion is included. If a secret is exposed, restrict access, rotate it and review affected records. Do not remove old escrow keys while retained backups depend on them.
