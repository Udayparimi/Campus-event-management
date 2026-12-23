# Campus Events · Discovery and check-in

**Where can a student find a workshop with seats left?** The standalone edition pairs a visual event catalogue with a unified sign-in and registration flow. Students can open event details, save a calendar entry and present a pass. Organizers can search attendees and mark attendance.

<a href="docs/review/desktop.webp"><img width="75%" src="docs/review/desktop.webp" alt="Workshop details, available seats, start time and registration action"></a> <a href="docs/review/mobile.webp"><img width="22%" src="docs/review/mobile.webp" alt="Workshop details, available seats, start time and registration action on a phone"></a>

*Fictional workshop from the local API, captured before registration · [Desktop](docs/review/desktop.webp) · [Mobile](docs/review/mobile.webp)*

## How it works

The React client reads events from Express and submits student details only on registration. MongoDB holds users, events and bookings. Registered and attended students both occupy seats. Server-side role checks protect organizer actions.

Production sign-in creates an HttpOnly cookie backed by MongoDB. The API reloads the role on each protected request and invalidates the session on logout. Keep one API process per database for the capacity checks.

## Run locally

Use Node.js 24, npm and a local MongoDB 8 instance on loopback. Start with a **fresh, dedicated database**. The commands use a POSIX shell from the repository root. On PowerShell, set the same variables in the API process environment. The example URI contains no credentials.

```sh
cd backend
npm ci
export MONGO_URI=mongodb://127.0.0.1:27017/review_campus_event_management
export JWT_SECRET="$(node -p "require('node:crypto').randomBytes(40).toString('hex')")"
export CLIENT_URL=http://localhost:5173
npm start
```

Start the frontend in a second terminal from the repository root.

```sh
cd frontend
npm ci
npm run dev
```

Open `http://localhost:5173/`. The included API listens on loopback port 5000. For a local organizer demo, inject a private `ADMIN_INVITE_CODE` of at least 32 random URL-safe characters before starting the API. Use a secret manager to retrieve it for the signup form. Omit it to close organizer signup. Development stores a token in the browser tab. Its default validity is seven days. Production requires the cookie and gateway configuration below.

## Try it and verify

1. With organizer signup enabled locally, create a disposable organizer account. Publish a free workshop with a future date, a venue and two seats.
2. Use a second browser profile to register a fictional student. Find the workshop, open the details and register once. Check availability and open the pass under My Registrations.
3. Use the organizer account to check in the student. A second attempt must be refused. A student must never be able to list other attendees or create an event.

New events are free. No charge is collected. Test with invented contact details and private disposable passes only. A calendar download contains event information. Treat it as a local file.

Run `npm run build` in frontend for the production bundle. From the repository root, `node --test backend/booking.test.mjs backend/session.test.mjs calendar.test.mjs` checks booking, session and calendar behavior.

## Access and recovery

Public event details include organizer display names. Sign-in is required for booking and attendance workflows. Use disposable test identities. This app does not verify enrollment. Keep the database private. Follow the [operations guide](OPERATIONS.md) for HTTPS, secret separation, encrypted archives, restore drills and an optional backup timer. Run `python ops/test_backup.py` after installing the recovery dependencies. No live service or backup schedule is enabled by this repository.

**Next step** · Integrate campus identity and a reviewed attendee retention policy before institutional use.

### Media and license

The screenshots show this project running locally. Event cards use project-specific CSS illustrations. The catalogue uses the existing repository image `frontend/public/campus-poster.jpg` as decorative artwork. Its independent redistribution rights are undocumented. Confirm rights before publishing it elsewhere. Dependencies retain their own licenses. No standalone project license is included. Ask the author before redistribution.
