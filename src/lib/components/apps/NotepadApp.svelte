<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { desktop } from '#lib/stores/desktop.svelte';
	import {
		NOTEPAD_STORAGE_KEY,
		charCount,
		noteTitle,
		sanitizeNote,
		wordCount
	} from '#lib/utils/notepad';

	let text = $state('');
	let status = $state('Ready');
	let saveTimer: number | undefined;
	let textarea: HTMLTextAreaElement | undefined = $state();

	const title = $derived(`${noteTitle(text)} - Notepad`);

	onMount(() => {
		try {
			const raw = localStorage.getItem(NOTEPAD_STORAGE_KEY);
			if (raw) text = sanitizeNote(JSON.parse(raw)).text;
		} catch {
			// ignore malformed storage
		}
		textarea?.focus();
	});

	onDestroy(() => {
		if (saveTimer) window.clearTimeout(saveTimer);
	});

	$effect(() => {
		desktop.setWindowMeta('notepad', { title, icon: 'notepad' });
	});

	function persist() {
		if (saveTimer) window.clearTimeout(saveTimer);
		saveTimer = undefined;
		try {
			localStorage.setItem(
				NOTEPAD_STORAGE_KEY,
				JSON.stringify({ text, savedAt: new Date().toISOString() })
			);
			status = 'Saved';
		} catch {
			status = 'Could not save';
		}
	}

	function scheduleSave() {
		if (saveTimer) window.clearTimeout(saveTimer);
		status = 'Saving…';
		saveTimer = window.setTimeout(persist, 400);
	}

	function newNote() {
		text = '';
		persist();
		status = 'New document';
		textarea?.focus();
	}

	function handleKeydown(event: KeyboardEvent) {
		if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
			event.preventDefault();
			persist();
		}
	}
</script>

<div class="notepad">
	<div class="w95-menubar" style="padding: 1px 2px 2px;">
		<span class="w95-menubar-item">File</span>
		<span class="w95-menubar-item">Edit</span>
		<span class="w95-menubar-item">Search</span>
		<span class="w95-menubar-item">Help</span>
	</div>

	<div class="notepad-toolbar">
		<button class="w95-button" onclick={newNote}>New</button>
		<button class="w95-button" onclick={persist}>Save</button>
		<span class="notepad-status">{status}</span>
	</div>

	<textarea
		bind:this={textarea}
		bind:value={text}
		class="notepad-text"
		spellcheck={false}
		aria-label="Notepad document"
		data-testid="notepad-text"
		oninput={scheduleSave}
		onkeydown={handleKeydown}></textarea>

	<div class="statusbar">
		<div class="statusbar-cell">{wordCount(text)} words · {charCount(text)} chars</div>
		<div class="statusbar-cell narrow">Notepad</div>
	</div>
</div>
