# GuardianGo — Zoo Child Finder

A clean-room safety alert dashboard prototype pairing an ESP8266 push-button beacon with Firebase Realtime Database and a React + Leaflet web dashboard.

## Contents

- `src/` — React + TypeScript dashboard, Firebase RTDB listeners, browser geolocation, Leaflet map, alert history, and Web Audio alarm.
- `hardware/wiring_diagram.md` — ESP8266 button wiring guide.
- `ARCHITECTURE.md` — system architecture and Firebase Realtime Database schema.
- `firebase-database-rules.example.json` — starter Firebase Realtime Database security rules.

No real Wi-Fi credentials, Firebase configuration values, service-account keys, access tokens, or personal information are included.

## Run the dashboard locally

1. Install Node.js (LTS).
2. Copy `.env.example` to `.env` and fill in the Firebase **web app** configuration (`VITE_FIREBASE_*`) from Firebase Project Settings. Do not put service-account JSON or private server keys in this file.
3. Run:

   ```bash
   npm install
   npm run dev
   ```

4. Open the local URL printed by Vite (`http://localhost:3000`). If Firebase environment variables are not configured, the dashboard runs in Demo Mode; use **Simulate press** to test the UI.

To create a production build, run `npm run build`; deployable files are created in `dist/`.

## Firebase setup

1. Create a Firebase project and enable Realtime Database.
2. Create/register a Firebase Web App and copy its web config into `.env`.
3. Configure database rules and authentication for your deployment (`firebase-database-rules.example.json` expects authenticated users).
4. Confirm that the ESP8266 can write `/current` and `/recentAlerts`, and that the dashboard's signed-in user can read those paths.

## Important behavior and limitations

- The ESP8266 sends Wi-Fi RSSI, which is a signal-strength measurement, **not a GPS coordinate**.
- The dashboard's blue marker is the browser device's location after the user grants location permission.
- If an alert has no GPS coordinates, the red marker temporarily uses the browser's current location as an approximate “alert received here” marker.
- Recent alerts are displayed from the latest database entries. Resetting `/current/alert` does not delete history.
- This is a prototype, not a certified emergency-response or child-location product.
