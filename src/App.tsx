import { useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import {
  isFirebaseConfigured,
  subscribeConnection,
  subscribeCurrent,
  subscribeRecentAlerts,
  resetCurrentAlert,
  simulateAlert,
  type AlertHistoryItem,
  type CurrentAlert,
  type GeoPoint,
} from './firebase';
import { unlockAlarm, startAlarm, stopAlarm } from './alarm';

const icon = (color: string) =>
  L.divIcon({
    className: 'custom-marker-wrap',
    html: `<span class="map-marker ${color}"></span>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });

const blueIcon = icon('blue-marker');
const redIcon = icon('red-marker');

function Recenter({ point }: { point: GeoPoint | null }) {
  const map = useMap();
  useEffect(() => {
    if (point) {
      map.flyTo([point.lat, point.lng], Math.max(map.getZoom(), 15), {
        duration: 0.7,
      });
    }
  }, [map, point?.lat, point?.lng]);
  return null;
}

function formatTime(value: number | null | undefined): string {
  if (!value) return 'Not available';
  const date = new Date(Number(value));
  return Number.isNaN(date.getTime()) ? 'Not available' : date.toLocaleString();
}

export default function App() {
  const [connected, setConnected] = useState(false);
  const [current, setCurrent] = useState<CurrentAlert>({
    alert: false,
    timestamp: null,
    rssi: null,
    lat: null,
    lng: null,
  });
  const [history, setHistory] = useState<AlertHistoryItem[]>([]);
  const [parentLocation, setParentLocation] = useState<GeoPoint | null>(null);
  const [tracking, setTracking] = useState(false);
  const [error, setError] = useState('');
  const [watchId, setWatchId] = useState<number | null>(null);

  useEffect(() => {
    const offConnection = subscribeConnection(setConnected);
    const offCurrent = subscribeCurrent(setCurrent, (e) => setError(e.message));
    const offHistory = subscribeRecentAlerts(setHistory, (e) => setError(e.message));
    return () => {
      offConnection();
      offCurrent();
      offHistory();
    };
  }, []);

  useEffect(() => {
    if (current.alert && tracking) startAlarm();
    else stopAlarm();
    return () => stopAlarm();
  }, [current.alert, tracking]);

  useEffect(() => {
    return () => {
      if (watchId !== null) navigator.geolocation?.clearWatch(watchId);
    };
  }, [watchId]);

  const alertLocation = useMemo<GeoPoint | null>(() => {
    const lat = Number(current.lat);
    const lng = Number(current.lng);
    return current.lat != null &&
      current.lng != null &&
      Number.isFinite(lat) &&
      Number.isFinite(lng)
      ? { lat, lng }
      : current.alert
        ? parentLocation
        : null;
  }, [current.lat, current.lng, current.alert, parentLocation]);

  const center = alertLocation || parentLocation || { lat: 12.8, lng: 77.65 };

  async function startTracking() {
    setError('');
    try {
      await unlockAlarm();
    } catch (e) {
      setError(`Audio could not start: ${e instanceof Error ? e.message : String(e)}`);
    }
    setTracking(true);
    if (!navigator.geolocation) {
      setError('This browser does not support location.');
      return;
    }
    if (watchId !== null) navigator.geolocation.clearWatch(watchId);
    const id = navigator.geolocation.watchPosition(
      (position) =>
        setParentLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
        }),
      (e) => setError(`Location: ${e.message}`),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 },
    );
    setWatchId(id);
  }

  function stopTracking() {
    if (watchId !== null) navigator.geolocation?.clearWatch(watchId);
    setWatchId(null);
    setTracking(false);
    stopAlarm();
  }

  async function handleReset() {
    try {
      await resetCurrentAlert();
      stopAlarm();
      setError('');
    } catch (e) {
      setError(`Could not reset alert: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  async function handleSimulate() {
    try {
      const record = await simulateAlert(parentLocation);
      if (!isFirebaseConfigured() && record) {
        setCurrent({
          alert: true,
          timestamp: record.timestamp,
          rssi: record.rssi,
          lat: record.lat ?? null,
          lng: record.lng ?? null,
        });
        setHistory((items) =>
          [{ ...record, id: `demo-${record.timestamp}` }, ...items].slice(0, 20),
        );
      }
    } catch (e) {
      setError(`Could not simulate alert: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  return (
    <main className="page">
      <header className="topbar">
        <div>
          <p className="eyebrow">GUARDIANGO · SAFETY DASHBOARD</p>
          <h1>Zoo Child Finder</h1>
        </div>
        <span className={`pill ${connected ? 'pill-connected' : 'pill-connecting'}`}>
          <span className="status-dot" />
          {isFirebaseConfigured()
            ? connected
              ? 'Connected'
              : 'Connecting…'
            : 'Demo mode'}
        </span>
      </header>

      <section
        className={`banner ${current.alert ? 'banner-alert' : 'banner-ok'}`}
        role="status"
        aria-live="polite"
      >
        <div className="banner-symbol">{current.alert ? '!' : '✓'}</div>
        <div>
          <h2>{current.alert ? 'Alert received' : 'No active alert'}</h2>
          <p>
            {current.alert
              ? 'A button press has been received. Check the map and contact the child or on-site staff.'
              : 'The system is standing by. Start tracking to share your location with this dashboard.'}
          </p>
        </div>
      </section>

      <section className="actions">
        {!tracking ? (
          <button className="btn btn-primary" onClick={startTracking}>
            Start tracking & enable alarm
          </button>
        ) : (
          <button className="btn btn-secondary" onClick={stopTracking}>
            Stop tracking
          </button>
        )}
        <button className="btn btn-ghost" onClick={handleSimulate}>
          Simulate press
        </button>
        <button
          className="btn btn-secondary"
          onClick={handleReset}
          disabled={!current.alert}
        >
          Reset alert
        </button>
      </section>

      {!isFirebaseConfigured() && (
        <p className="notice">
          Demo mode: add your Firebase web-app values to <code>.env</code> to connect
          the live dashboard.
        </p>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <section className="card">
        <div className="section-heading">
          <div>
            <h3>Live location</h3>
            <p className="muted">Blue: parent device · Red: alert location</p>
          </div>
          <span className="live-label">
            <span /> LIVE
          </span>
        </div>
        <div className="map">
          <MapContainer
            center={[center.lat, center.lng]}
            zoom={13}
            scrollWheelZoom={true}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <Recenter point={alertLocation || parentLocation} />
            {parentLocation && (
              <Marker
                position={[parentLocation.lat, parentLocation.lng]}
                icon={blueIcon}
              >
                <Popup>Your device location</Popup>
              </Marker>
            )}
            {alertLocation && (
              <Marker
                position={[alertLocation.lat, alertLocation.lng]}
                icon={redIcon}
              >
                <Popup>Alert location</Popup>
              </Marker>
            )}
          </MapContainer>
        </div>
        <div className="legend">
          <span>
            <i className="dot dot-blue" />
            You
          </span>
          <span>
            <i className="dot dot-red" />
            Alert received here
          </span>
        </div>
        {!parentLocation && (
          <p className="muted map-hint">
            Start tracking and allow location permission to show your device on the map.
          </p>
        )}
      </section>

      <section className="card">
        <h3>Alert details</h3>
        <dl className="details-grid">
          <div>
            <dt>Alert status</dt>
            <dd>{current.alert ? 'Active' : 'Clear'}</dd>
          </div>
          <div>
            <dt>Last received</dt>
            <dd>{formatTime(current.timestamp)}</dd>
          </div>
          <div>
            <dt>Wi-Fi signal (RSSI)</dt>
            <dd>{current.rssi == null ? 'Not available' : `${current.rssi} dBm`}</dd>
          </div>
          <div>
            <dt>Alert coordinates</dt>
            <dd>
              {alertLocation
                ? `${alertLocation.lat.toFixed(5)}, ${alertLocation.lng.toFixed(5)}`
                : 'Not available'}
            </dd>
          </div>
        </dl>
        <p className="muted">
          Wi-Fi RSSI indicates signal strength; it is not a GPS location.
        </p>
      </section>

      <section className="card">
        <div className="section-heading">
          <h3>Recent alerts</h3>
          <span className="count-label">{history.length} shown</span>
        </div>
        {history.length ? (
          <ol className="history">
            {history.map((item, index) => (
              <li key={item.id || `${item.timestamp}-${index}`}>
                <span>{formatTime(item.timestamp)}</span>
                <small>
                  {item.rssi == null ? 'Signal unavailable' : `${item.rssi} dBm`}
                </small>
              </li>
            ))}
          </ol>
        ) : (
          <p className="muted">No alerts recorded yet.</p>
        )}
      </section>

      <footer>
        GuardianGo prototype · Location access is controlled by your browser.
      </footer>
    </main>
  );
}
