<script module lang="ts">
	export interface MenuAction {
		label: string;
		action?: () => void;
		disabled?: boolean;
		separator?: boolean;
	}

	export interface MenuDefinition {
		label: string;
		items: MenuAction[];
	}
</script>

<script lang="ts">
	let { menus }: { menus: MenuDefinition[] } = $props();

	let open = $state<string | null>(null);
</script>

<div class="w95-menubar" role="menubar">
	{#each menus as menu (menu.label)}
		<div style="position: relative;">
			<button
				class="w95-menubar-item"
				class:open={open === menu.label}
				role="menuitem"
				aria-haspopup="menu"
				aria-expanded={open === menu.label}
				onclick={() => (open = open === menu.label ? null : menu.label)}
				onpointerenter={(event) => {
					if (event.pointerType === 'mouse' && open) open = menu.label;
				}}
			>
				{menu.label}
			</button>
			{#if open === menu.label}
				<div class="menu-dropdown" role="menu" style="top: 100%;">
					{#each menu.items as item (item.label)}
						{#if item.separator}
							<div class="menu-separator"></div>
						{:else}
							<button
								class="menu-entry"
								role="menuitem"
								disabled={item.disabled}
								onclick={() => {
									item.action?.();
									open = null;
								}}
							>
								{item.label}
							</button>
						{/if}
					{/each}
				</div>
			{/if}
		</div>
	{/each}
</div>
