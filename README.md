# Service Dashboard

A lightweight Service Line Dashboard with:

- A main dashboard view that lists service lines by criticality.
- Red, Amber, Green (RAG) health status for each service line.
- Click-through details page for incidents on a selected service line.
- An admin page to update service status, criticality, owner, and incident details.

## Run Locally

Because this is a static app, you can open it directly or run a simple local server.

Option 1: Open the app file in your browser.

- Open `index.html`.

Option 2: Use a local HTTP server.

```bash
python3 -m http.server 8080
```

Then browse to:

- http://localhost:8080

## Pages

- `#/dashboard`: Service line list sorted by criticality.
- `#/service/:id`: Service line details with open incidents.
- `#/admin`: Admin console for updates.

## Admin Actions

From the admin page you can:

- Select a service line.
- Update criticality, status, and owner.
- Add incidents with severity and summary.
- Delete existing incidents.

All changes are persisted in browser local storage.

## Notes

- Seed data is included on first load.
- If you want to reset to defaults, clear local storage for the page origin.