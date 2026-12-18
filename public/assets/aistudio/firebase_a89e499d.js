import { initializeApp } from 'firebase/app';
import { getDatabase, ref, onValue, set, update, push, serverTimestamp, limitToLast, query } from 'firebase/database';

const env = import.meta.env;
const required = ['VITE_FIREBASE_API_KEY','VITE_FIREBASE_AUTH_DOMAIN','VITE_FIREBASE_DATABASE_URL','VITE_FIREBASE_PROJECT_ID','VITE_FIREBASE_APP_ID'];
const configured = required.every((key) => env[key] && !String(env[key]).startsWith('YOUR_'));
let db = null;
if (configured) {
  const app = initializeApp({
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    databaseURL: env.VITE_FIREBASE_DATABASE_URL,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: env.VITE_FIREBASE_APP_ID,
  });
  db = getDatabase(app);
}

const demoCurrent = { alert: false, timestamp: null, rssi: null, lat: null, lng: null };
let demoAlerts = [];

export function isFirebaseConfigured() { return Boolean(db); }
export function subscribeConnection(callback) {
  if (!db) { callback(false); return () => {}; }
  return onValue(ref(db, '.info/connected'), (snap) => callback(Boolean(snap.val())));
}
export function subscribeCurrent(callback, onError) {
  if (!db) { callback(demoCurrent); return () => {}; }
  return onValue(ref(db, 'current'), (snap) => callback({ ...demoCurrent, ...(snap.val() || {}) }), onError);
}
export function subscribeRecentAlerts(callback, onError) {
  if (!db) { callback(demoAlerts.slice(-20).reverse()); return () => {}; }
  const recentQuery = query(ref(db, 'recentAlerts'), limitToLast(20));
  return onValue(recentQuery, (snap) => {
    const value = snap.val() || {};
    const rows = Object.entries(value).map(([id, item]) => ({ id, ...item }));
    rows.sort((a,b) => Number(b.timestamp || 0) - Number(a.timestamp || 0));
    callback(rows);
  }, onError);
}
export async function resetCurrentAlert() {
  if (!db) { demoCurrent.alert = false; return; }
  await update(ref(db, 'current'), { alert: false });
}
export async function simulateAlert(location = null) {
  const record = { timestamp: Date.now(), rssi: -48, ...(location ? { lat: location.lat, lng: location.lng } : {}) };
  if (!db) {
    demoCurrent.alert = true;
    Object.assign(demoCurrent, record);
    demoAlerts.push(record);
    return record;
  }
  const current = { alert: true, ...record };
  await update(ref(db, 'current'), current);
  await set(push(ref(db, 'recentAlerts')), { timestamp: serverTimestamp(), rssi: record.rssi, ...(location ? { lat: location.lat, lng: location.lng } : {}) });
  return record;
}
export async function saveParentLocation(location) {
  // Parent location is kept in the browser unless the user explicitly chooses to stamp it on an alert.
  return location;
}
