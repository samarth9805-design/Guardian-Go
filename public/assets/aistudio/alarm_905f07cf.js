let context;
let oscillator;
let gain;
let interval;

export async function unlockAlarm() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return false;
  context ||= new AudioContextClass();
  if (context.state === 'suspended') await context.resume();
  return true;
}
function beep() {
  if (!context || context.state !== 'running') return;
  oscillator = context.createOscillator();
  gain = context.createGain();
  oscillator.type = 'sine';
  oscillator.frequency.value = 880;
  gain.gain.setValueAtTime(0.0001, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.18, context.currentTime + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.32);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + 0.34);
}
export function startAlarm() {
  if (!context || interval) return;
  beep();
  interval = window.setInterval(beep, 1100);
}
export function stopAlarm() {
  if (interval) window.clearInterval(interval);
  interval = null;
  try { oscillator?.stop(); } catch { /* already stopped */ }
  oscillator = null;
}
