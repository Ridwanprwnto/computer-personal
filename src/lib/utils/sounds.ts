import { browser } from '$app/env';
import { settings } from '#lib/stores/settings.svelte';

type SoundName =
	| 'open'
	| 'close'
	| 'error'
	| 'startup'
	| 'shutdown'
	| 'click'
	| 'minimize'
	| 'launch'
	| 'flipper'
	| 'bumper'
	| 'sling'
	| 'target'
	| 'drain'
	| 'bonus'
	| 'card'
	| 'eat'
	| 'line'
	| 'win';

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };

let ctx: AudioContext | null = null;

function audioContext(): AudioContext | null {
	if (!browser) return null;
	if (!ctx) {
		const AudioCtor = window.AudioContext ?? (window as WebkitWindow).webkitAudioContext;
		if (!AudioCtor) return null;
		ctx = new AudioCtor();
	}
	if (ctx.state === 'suspended') void ctx.resume();
	return ctx;
}

function tone(
	frequency: number,
	start: number,
	duration: number,
	type: OscillatorType = 'square',
	volume = 0.035
) {
	const context = audioContext();
	if (!context) return;

	const oscillator = context.createOscillator();
	const gain = context.createGain();
	const now = context.currentTime + start;

	oscillator.type = type;
	oscillator.frequency.setValueAtTime(frequency, now);
	gain.gain.setValueAtTime(0, now);
	gain.gain.linearRampToValueAtTime(volume, now + 0.01);
	gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

	oscillator.connect(gain);
	gain.connect(context.destination);
	oscillator.start(now);
	oscillator.stop(now + duration + 0.02);
}

export function playSound(name: SoundName) {
	if (!settings.sound) return;

	try {
		switch (name) {
			case 'open':
				tone(660, 0, 0.06, 'square', 0.025);
				tone(880, 0.05, 0.07, 'square', 0.02);
				break;
			case 'close':
				tone(520, 0, 0.06, 'square', 0.02);
				tone(330, 0.05, 0.08, 'square', 0.02);
				break;
			case 'click':
				tone(1200, 0, 0.03, 'square', 0.015);
				break;
			case 'minimize':
				tone(740, 0, 0.05, 'triangle', 0.02);
				tone(440, 0.04, 0.08, 'triangle', 0.02);
				break;
			case 'error':
				tone(180, 0, 0.12, 'sawtooth', 0.035);
				tone(150, 0.14, 0.18, 'sawtooth', 0.03);
				break;
			case 'startup':
				[523.25, 659.25, 783.99, 1046.5].forEach((freq, index) => {
					tone(freq, index * 0.11, 0.18, 'triangle', 0.03);
				});
				break;
			case 'shutdown':
				[523.25, 392, 329.63, 261.63].forEach((freq, index) => {
					tone(freq, index * 0.12, 0.22, 'triangle', 0.03);
				});
				break;
			case 'launch':
				tone(220, 0, 0.12, 'sawtooth', 0.02);
				tone(440, 0.08, 0.16, 'sawtooth', 0.02);
				break;
			case 'flipper':
				tone(190, 0, 0.035, 'triangle', 0.02);
				break;
			case 'bumper':
				tone(880, 0, 0.035, 'square', 0.018);
				tone(1320, 0.025, 0.04, 'square', 0.014);
				break;
			case 'sling':
				tone(620, 0, 0.04, 'square', 0.016);
				tone(930, 0.03, 0.05, 'square', 0.012);
				break;
			case 'target':
				tone(660, 0, 0.05, 'square', 0.018);
				tone(520, 0.045, 0.06, 'square', 0.014);
				break;
			case 'drain':
				tone(260, 0, 0.16, 'triangle', 0.02);
				tone(170, 0.12, 0.2, 'triangle', 0.018);
				break;
			case 'bonus':
				[659.25, 783.99, 1046.5].forEach((freq, index) => {
					tone(freq, index * 0.07, 0.12, 'square', 0.02);
				});
				break;
			case 'card':
				tone(740, 0, 0.03, 'triangle', 0.02);
				break;
			case 'eat':
				tone(880, 0, 0.05, 'square', 0.02);
				tone(1174, 0.04, 0.06, 'square', 0.016);
				break;
			case 'line':
				[523.25, 783.99, 1046.5].forEach((freq, index) => {
					tone(freq, index * 0.05, 0.1, 'square', 0.02);
				});
				break;
			case 'win':
				[523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, index) => {
					tone(freq, index * 0.09, 0.2, 'triangle', 0.03);
				});
				break;
		}
	} catch {
		// audio is optional
	}
}

export function playStartupOnce() {
	if (!browser) return;
	const key = 'ridwan-os-startup-sound';
	try {
		if (sessionStorage.getItem(key)) return;
		sessionStorage.setItem(key, '1');
	} catch {
		return;
	}
	playSound('startup');
}
