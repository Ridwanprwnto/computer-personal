<script lang="ts">
	import { onDestroy } from 'svelte';
	import { contactDetails } from '#lib/config/site';
	import PixelIcon from '#lib/components/ui/PixelIcon.svelte';

	let selected = $state(0);
	let copied = $state(false);
	let copyTimer: number | undefined;
	const contact = $derived(contactDetails[selected]);

	onDestroy(() => {
		if (copyTimer) window.clearTimeout(copyTimer);
	});

	async function copyValue() {
		try {
			await navigator.clipboard.writeText(contact.value);
			copied = true;
			copyTimer = window.setTimeout(() => (copied = false), 1600);
		} catch {
			window.location.href = contact.href;
		}
	}
</script>

<div style="display: flex; height: 100%; min-height: 0; flex-direction: column;">
	<div class="explorer-toolbar">
		<a
			class="w95-button flat"
			href={contactDetails[0].href}
			rel="external noopener noreferrer"
			style="text-decoration: none;"
			title="Compose a new email"
		>
			<PixelIcon name="mail" size={16} />
			New Message
		</a>
		<button class="w95-button flat" onclick={() => (selected = 0)}>
			<PixelIcon name="home" size={16} />
			Home
		</button>
	</div>

	<div style="display: flex; min-height: 0; flex: 1; gap: 3px; padding: 3px;">
		<div class="panel-white" style="width: 210px; flex: 0 0 auto; overflow: auto;">
			<div style="padding: 4px 6px; border-bottom: 1px solid var(--w95-shadow); font-weight: 700;">
				Contacts
			</div>
			{#each contactDetails as item, index (item.id)}
				<button
					class="list-row"
					class:open={selected === index}
					style="align-items: center; padding: 5px 6px;"
					aria-pressed={selected === index}
					onclick={() => (selected = index)}
				>
					<PixelIcon name={item.icon} size={24} />
					<span style="min-width: 0;">
						<span style="display: block; font-weight: 700;">{item.label}</span>
						<span
							class="muted"
							style="display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 10px;"
						>
							{item.value}
						</span>
					</span>
				</button>
			{/each}
		</div>

		<div
			class="panel-white"
			style="display: flex; min-width: 0; flex: 1; flex-direction: column; padding: 14px; overflow: auto;"
		>
			<div style="display: flex; gap: 12px; align-items: flex-start;">
				<div class="panel-face" style="padding: 8px;">
					<PixelIcon name={contact.icon} size={48} />
				</div>
				<div style="min-width: 0;">
					<h2 style="margin: 0 0 2px; font-size: 16px; font-weight: 700;">{contact.label}</h2>
					<p style="margin: 0 0 4px; color: #404040;">{contact.hint}</p>
					<p
						style="margin: 0; font-family: var(--w95-mono); font-size: 12px; word-break: break-word;"
					>
						{contact.value}
					</p>
				</div>
			</div>

			<div class="hr-etched"></div>

			<div style="display: flex; flex-wrap: wrap; gap: 4px;">
				<a
					class="w95-button"
					href={contact.href}
					target={contact.href.startsWith('mailto:') ? undefined : '_blank'}
					rel="external noopener noreferrer"
					style="text-decoration: none;"
				>
					<PixelIcon name={contact.href.startsWith('mailto:') ? 'mail' : 'arrow-right'} size={16} />
					{contact.href.startsWith('mailto:') ? 'Send Message' : 'Open'}
				</a>
				<button class="w95-button" onclick={copyValue}>
					<PixelIcon name={copied ? 'check' : 'document'} size={16} />
					{copied ? 'Copied!' : contact.id === 'email' ? 'Copy Email' : 'Copy'}
				</button>
			</div>

			<div class="hr-etched"></div>
			<p style="margin: 0; font-size: 11px; color: #404040;">
				I am always open to discussing new projects, creative ideas, or opportunities to be part of
				your visions. Feel free to reach out through any of the platforms in this address book.
			</p>
		</div>
	</div>

	<div class="statusbar">
		<div class="statusbar-cell">{contactDetails.length} contact(s)</div>
		<div class="statusbar-cell narrow">Address Book</div>
	</div>
</div>
