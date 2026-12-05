<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { desktop } from '#lib/stores/desktop.svelte';
	import { browserStore } from '#lib/stores/browser.svelte';
	import { settings } from '#lib/stores/settings.svelte';
	import { terminalStore } from '#lib/stores/terminal.svelte';
	import { achievementsStore } from '#lib/stores/achievements.svelte';
	import { playSound } from '#lib/utils/sounds';
	import {
		TERMINAL_BANNER,
		TERMINAL_CAPTION,
		executeCommand,
		type TerminalMessage
	} from '#lib/data/terminal';

	interface TerminalLine extends TerminalMessage {
		id: number;
	}

	const PROMPT = 'C:\\RIDWAN95>';

	let lines = $state<TerminalLine[]>([]);
	let input = $state('');
	let historyCursor = $state(-1);
	let nextId = 0;
	let outputEl: HTMLDivElement | undefined = $state();
	let inputEl: HTMLInputElement | undefined = $state();

	function append(messages: TerminalMessage[]) {
		if (!messages.length) return;
		lines = [...lines, ...messages.map((message) => ({ ...message, id: nextId++ }))];
	}

	function appendInitial() {
		append([
			{ kind: 'banner', text: TERMINAL_BANNER },
			{ kind: 'accent', text: TERMINAL_CAPTION },
			{ kind: 'muted', text: '' },
			{ kind: 'output', text: 'Welcome, visitor. This is the Ridwan OS 95 command shell.' },
			{ kind: 'output', text: 'Type /help to see the available commands.' },
			{ kind: 'muted', text: '' }
		]);
	}

	function scrollToBottom() {
		if (!outputEl) return;
		outputEl.scrollTop = outputEl.scrollHeight;
	}

	function focusInput() {
		inputEl?.focus();
	}

	onMount(() => {
		terminalStore.load();
		appendInitial();
		focusInput();
	});

	$effect(() => {
		desktop.setWindowMeta('terminal', { title: 'MS-DOS Prompt', icon: 'terminal' });
	});

	$effect(() => {
		if (lines.length > 0) scrollToBottom();
	});

	function applyEffects(effects: ReturnType<typeof executeCommand>['effects']) {
		for (const effect of effects) {
			switch (effect.type) {
				case 'navigate':
					void goto(resolve(effect.href as '/'));
					break;
				case 'open-app':
					desktop.openWindow(effect.app);
					break;
				case 'open-web':
					browserStore.requestUrl(effect.url);
					desktop.openWindow('internet');
					break;
				case 'clear':
					lines = [];
					break;
				case 'toggle-sound':
					settings.toggleSound();
					break;
				case 'toggle-crt':
					settings.toggleCrt();
					break;
				case 'set-wallpaper':
					settings.setWallpaper(effect.wallpaper);
					achievementsStore.unlock('decorator');
					break;
				case 'unlock-achievement':
					achievementsStore.unlock(effect.id);
					break;
				case 'close':
					desktop.closeWindow('terminal');
					break;
			}
		}
	}

	function submit(event: SubmitEvent) {
		event.preventDefault();
		const trimmed = input.trim();
		if (!trimmed) return;

		append([{ kind: 'input', text: `${PROMPT} ${trimmed}` }]);
		const outcome = executeCommand(trimmed, {
			sound: settings.sound,
			crt: settings.crt,
			wallpaper: settings.wallpaper,
			history: terminalStore.history
		});
		append(outcome.lines);
		applyEffects(outcome.effects);
		terminalStore.record(trimmed);
		achievementsStore.noteCommand();
		input = '';
		historyCursor = -1;
		playSound('click');
		focusInput();
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'ArrowUp') {
			event.preventDefault();
			const history = terminalStore.history;
			if (!history.length) return;
			historyCursor = historyCursor === -1 ? history.length - 1 : Math.max(0, historyCursor - 1);
			input = history[historyCursor] ?? '';
			return;
		}

		if (event.key === 'ArrowDown') {
			event.preventDefault();
			const history = terminalStore.history;
			if (historyCursor === -1) return;
			historyCursor += 1;
			if (historyCursor >= history.length) {
				historyCursor = -1;
				input = '';
			} else {
				input = history[historyCursor] ?? '';
			}
			return;
		}

		if (event.key.toLowerCase() === 'l' && event.ctrlKey) {
			event.preventDefault();
			lines = [];
		}
	}
</script>

<div class="terminal">
	<div
		class="terminal-output"
		bind:this={outputEl}
		role="log"
		aria-live="polite"
		aria-label="Terminal output"
	>
		{#each lines as line (line.id)}
			{#if line.kind === 'banner'}
				<div class="terminal-line terminal-banner" role="img" aria-label="Ridwan OS 95">
					{line.text}
				</div>
			{:else}
				<div class="terminal-line terminal-line-{line.kind}">{line.text}</div>
			{/if}
		{/each}
	</div>

	<form class="terminal-prompt" aria-label="Terminal prompt" onsubmit={submit}>
		<label class="terminal-prompt-label" for="terminal-input">{PROMPT}</label>
		<input
			id="terminal-input"
			class="terminal-input"
			bind:this={inputEl}
			bind:value={input}
			onkeydown={handleKeydown}
			autocomplete="off"
			spellcheck={false}
			aria-label="Terminal command"
		/>
	</form>
</div>
