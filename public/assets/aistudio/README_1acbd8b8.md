# GuardianGo — reconstructed source bundle

This is a clean-room reconstruction based on the uploaded project documentation and files. It is **not a download of the original private Vercel source**. It preserves the described stack: ESP8266 button → Firebase Realtime Database → React/Vite dashboard with Leaflet map.

## Contents

- `software/` — React dashboard, Firebase RTDB listeners, browser geolocation, Leaflet map, alert history, Web Audio alarm, Vite setup.
- `hardware/` — ESP8266 Arduino sketch, example configuration header, button wiring guide.
- `ARCHITECTURE.md` — supplied architecture and data schema.

No real Wi-Fi credentials, Firebase configuration values, service-account keys, access tokens, or personal information are included.

## Run the dashboard locally

1. Install Node.js (LTS).
2. In a terminal, open the `software` folder.
3. Copy `.env.example` to `.env` and fill in the Firebase **web app** configuration from Firebase Project Settings. Do not put service-account JSON or private server keys in this file.
4. Run:

   ```bash
   npm install
   npm run dev
   ```

5. Open the local URL printed by Vite. If `.env` is not configured, the dashboard runs in Demo Mode; use **Simulate press** to test the UI.

To create a production build, run `npm run build`; the deployable files are created in `software/dist`.

## Firebase setup

1. Create a Firebase project and enable Realtime Database.
2. Create/register a Firebase Web App and copy its web config into `software/.env`.
3. Configure database rules and authentication for your deployment. The example rules file is intentionally restrictive and expects authenticated users.
4. Confirm that the ESP8266 can write `/current` and `/recentAlerts`, and that the dashboard's signed-in user can read those paths. This starter does not implement Firebase Authentication UI; add an authentication flow before deploying with authenticated-only rules.

The Firebase web API key is a project identifier, not a substitute for database security. Never use open public read/write rules for a child-safety or location-related system.

## Flash the ESP8266

1. Install the ESP8266 board package in Arduino IDE.
2. Open `hardware/esp8266_watch_button.ino`.
3. Copy `hardware/config.example.h` to `hardware/config.h` and fill in Wi-Fi and Firebase values locally. `config.h` is ignored by Git.
4. Select NodeMCU 1.0 (ESP-12E) or the matching ESP8266 board and upload.
5. Wire a momentary button between D5 (GPIO14) and GND, as shown in `hardware/wiring_diagram.md`.

The sketch uses a Firebase REST auth token if supplied in `FIREBASE_AUTH_TOKEN`. A Firebase ID token expires; do not treat a long-lived pasted token as a production authentication design. Set up a secure token-refresh/authentication strategy for a real deployment.

### TLS warning

The ESP8266 sketch currently calls `setInsecure()` to keep this prototype straightforward. That disables TLS certificate verification and is **not suitable for real-world deployment**. Replace it with certificate validation before use outside a controlled prototype. Keep the device and database credentials private.

## Important behavior and limitations

- The ESP8266 sends Wi-Fi RSSI, which is a signal-strength measurement, **not a GPS coordinate**. The sketch writes `lat` and `lng` as `null`.
- The dashboard's blue marker is the browser device's location after the user grants location permission. Browsers generally require HTTPS (or localhost).
- If an alert has no GPS coordinates, the red marker temporarily uses the browser's current location as an approximate “alert received here” marker. It does not prove the child's location.
- Recent alerts are displayed from the latest database entries. Resetting `/current/alert` does not delete history.
- This is a prototype, not a certified emergency-response or child-location product. Test it with consenting adults in a controlled setting and do not rely on it as the only safety measure.
