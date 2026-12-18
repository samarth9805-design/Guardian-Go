let context: AudioContext | undefined;
let oscillator: OscillatorNode | null = null;
let gain: GainNode | null = null;
let interval: number | null = null;

type WindowWithWebkitAudio = Window & {
  webkitAudioContext?: typeof AudioContext;
};

export async function unlockAlarm(): Promise<boolean> {
  const AudioContextClass =
    window.AudioContext || (window as WindowWithWebkitAudio).webkitAudioContext;
  if (!AudioContextClass) return false;
  context ||= new AudioContextClass();
  if (context.state === 'suspended') await context.resume();
  return true;
}

function beep(): void {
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

export function startAlarm(): void {
  if (!context || interval !== null) return;
  beep();
  interval = window.setInterval(beep, 1100);
}

export function stopAlarm(): void {
  if (interval !== null) window.clearInterval(interval);
  interval = null;
  try {
    oscillator?.stop();
  } catch {
    /* already stopped */
  }
  oscillator = null;
}
