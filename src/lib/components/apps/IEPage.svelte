<script lang="ts">
	import { onDestroy } from 'svelte';
	import { searchWeb, type GuestbookEntry, type WebPage } from '#lib/data/web';

	let {
		page,
		onlink,
		searchQuery = '',
		onsearch,
		guestbook = [],
		onguestbook
	}: {
		page: WebPage;
		onlink: (href: string) => void;
		searchQuery?: string;
		onsearch: (query: string) => void;
		guestbook?: GuestbookEntry[];
		onguestbook: (name: string, message: string) => boolean;
	} = $props();

	let term = $state('');
	let guestName = $state('');
	let guestMessage = $state('');
	let signed = $state(false);
	let downloading = $state<string | null>(null);
	let downloadDone = $state<string | null>(null);
	let downloadTimer: number | null = null;

	$effect(() => {
		if (page.kind === 'search') term = searchQuery;
	});

	onDestroy(() => {
		if (downloadTimer !== null) window.clearTimeout(downloadTimer);
	});

	const results = $derived(term.trim() ? searchWeb(term) : []);

	function follow(event: MouseEvent, href: string) {
		event.preventDefault();
		onlink(href);
	}

	function handleSearch(event: SubmitEvent) {
		event.preventDefault();
		onsearch(term);
	}

	function handleGuestbook(event: SubmitEvent) {
		event.preventDefault();
		if (onguestbook(guestName, guestMessage)) {
			guestName = '';
			guestMessage = '';
			signed = true;
		}
	}

	function startDownload(name: string) {
		if (downloadTimer !== null) window.clearTimeout(downloadTimer);
		downloading = name;
		downloadDone = null;
		downloadTimer = window.setTimeout(() => {
			downloading = null;
			downloadDone = name;
			downloadTimer = null;
		}, 900);
	}
</script>

<div class="ie-page" class:ie-page-error={page.kind === 'error'}>
	{#each page.blocks as block, index (index)}
		{#if block.type === 'heading'}
			<svelte:element this={'h' + (block.level ?? 2)} class="ie-heading">
				{block.text}
			</svelte:element>
		{:else if block.type === 'text'}
			<p>{block.text}</p>
		{:else if block.type === 'list'}
			<ul class="ie-list">
				{#each block.items as item (item)}
					<li>{item}</li>
				{/each}
			</ul>
		{:else if block.type === 'links'}
			<p class="ie-links">
				{#each block.items as item (item.label + item.href)}
					{#if item.external}
						<a
							class="ie-link"
							href={item.href}
							target="_blank"
							rel="external noopener noreferrer"
							onclick={(event) => follow(event, item.href)}
						>
							{item.label}
						</a>
					{:else}
						<button type="button" class="ie-link" onclick={() => onlink(item.href)}>
							{item.label}
						</button>
					{/if}<span class="ie-link-sep" aria-hidden="true"> · </span>
				{/each}
			</p>
		{:else if block.type === 'hr'}
			<hr class="ie-hr" />
		{:else if block.type === 'marquee'}
			<div class="ie-marquee">
				<span>{block.text}</span>
			</div>
		{:else if block.type === 'counter'}
			<p class="ie-counter">
				{block.label} <strong>{String(block.value).padStart(6, '0')}</strong>
			</p>
		{:else if block.type === 'construction'}
			<div class="ie-construction">{block.text}</div>
		{:else if block.type === 'search'}
			<form class="ie-search" onsubmit={handleSearch}>
				<label for="ie-search-input">Search RidwanNet:</label>
				<input
					id="ie-search-input"
					class="w95-input"
					bind:value={term}
					placeholder="Type a keyword..."
					autocomplete="off"
				/>
				<button class="w95-button" type="submit">Search</button>
			</form>
			{#if term.trim()}
				{#if results.length === 0}
					<p class="ie-muted" role="status">
						No pages on RidwanNet match &ldquo;{term}&rdquo;.
					</p>
				{:else}
					<ul class="ie-results">
						{#each results as result (result.address)}
							<li>
								<button type="button" class="ie-link" onclick={() => onlink(result.address)}>
									{result.title}
								</button>
								<div class="ie-result-address">{result.address}</div>
								<div class="ie-muted">{result.snippet}</div>
							</li>
						{/each}
					</ul>
				{/if}
			{/if}
		{:else if block.type === 'guestbook'}
			<form class="ie-guestbook" onsubmit={handleGuestbook}>
				<label for="ie-guest-name">Name:</label>
				<input
					id="ie-guest-name"
					class="w95-input"
					bind:value={guestName}
					maxlength={40}
					autocomplete="off"
				/>
				<label for="ie-guest-message">Message:</label>
				<textarea
					id="ie-guest-message"
					class="w95-textarea"
					bind:value={guestMessage}
					rows={3}
					maxlength={300}></textarea>
				<div class="ie-guestbook-actions">
					<button class="w95-button" type="submit">Sign Guestbook</button>
					{#if signed}
						<span class="ie-muted" role="status">Thanks for signing!</span>
					{/if}
				</div>
			</form>
			{#if guestbook.length === 0}
				<p class="ie-muted">No entries yet — be the first!</p>
			{:else}
				<ul class="ie-guestbook-entries">
					{#each guestbook as entry, index (entry.createdAt + entry.name + index)}
						<li>
							<strong>{entry.name}</strong>
							<span class="ie-muted"> — {new Date(entry.createdAt).toLocaleString()}</span>
							<p>{entry.message}</p>
						</li>
					{/each}
				</ul>
			{/if}
		{:else if block.type === 'downloads'}
			<ul class="ie-downloads">
				{#each block.items as item (item.name)}
					<li>
						<div class="ie-download-name">{item.name}</div>
						<div class="ie-muted">{item.size} — {item.description}</div>
						<button
							class="w95-button"
							disabled={downloading !== null}
							onclick={() => startDownload(item.name)}
						>
							Download
						</button>
						{#if downloading === item.name}
							<span class="ie-muted" role="status">Downloading {item.size}...</span>
						{:else if downloadDone === item.name}
							<span class="ie-ok" role="status">Download complete.</span>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	{/each}
</div>
