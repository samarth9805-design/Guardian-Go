# Architecture & Firebase Schema

## End-to-End Flow

```
[ESP8266 Watch — Button Only]
   │  Push button pulls D5 (GPIO14) LOW
   │  Reads WiFi.RSSI() in dBm
   ▼  Direct Wi-Fi HTTPS REST (PATCH + POST)
[Firebase Realtime Database]
   ├── /current      -> active alert flag, timestamp, RSSI, optional lat/lng
   └── /recentAlerts -> append-only history list (last 20 shown)
   ▼  Realtime push via Firebase JS SDK (onValue)
[React + Leaflet Web Dashboard]
   ├── .info/connected -> drives "Connecting..." / "Connected" pill
   ├── Green/Red Banner -> reacts to /current/alert
   ├── Blue dot ("You") -> parent GPS via navigator.geolocation.watchPosition
   ├── Red dot ("Alert received here") -> /current/lat,lng (or stamped from parent GPS when alert arrives)
   ├── Web Audio Alarm -> unlocked on "Start tracking", loops until "Reset alert"
   └── "Reset alert" -> sets /current/alert = false (keeps /recentAlerts intact)
```

## Firebase Realtime Database Schema

```json
{
  "current": {
    "alert": true,
    "timestamp": 1766000000000,
    "rssi": -41,
    "lat": null,
    "lng": null
  },
  "recentAlerts": {
    "-OKxyz123": {
      "timestamp": 1766000000000,
      "rssi": -41
    }
  }
}
```

Note on timestamps: Because the ESP8266 does not keep a battery-backed clock, it sends Firebase's server timestamp placeholder `{".sv": "timestamp"}` so every alert automatically gets an accurate server timestamp without needing NTP setup.
