<script lang="ts">
	import { onMount } from 'svelte';
	import { desktop } from '#lib/stores/desktop.svelte';
	import { defaultVariant, games, type GameId, type ScoreKey } from '#lib/data/games';
	import { getHighScore, setHighScore } from '#lib/utils/highscores';
	import { achievementsStore } from '#lib/stores/achievements.svelte';
	import MenuBar, { type MenuDefinition } from '#lib/components/ui/MenuBar.svelte';
	import PixelIcon from '#lib/components/ui/PixelIcon.svelte';
	import MinesweeperGame from '#lib/components/games/MinesweeperGame.svelte';
	import SolitaireGame from '#lib/components/games/SolitaireGame.svelte';
	import FreeCellGame from '#lib/components/games/FreeCellGame.svelte';
	import PinballGame from '#lib/components/games/PinballGame.svelte';
	import SnakeGame from '#lib/components/games/SnakeGame.svelte';
	import BreakoutGame from '#lib/components/games/BreakoutGame.svelte';
	import TetrisGame from '#lib/components/games/TetrisGame.svelte';

	function initialVariants(): Record<GameId, string> {
		const map = {} as Record<GameId, string>;
		for (const game of games) map[game.id] = defaultVariant(game).id;
		return map;
	}

	let selected = $state<GameId | null>(null);
	let highlighted = $state<GameId | null>(null);
	let variantIds = $state<Record<GameId, string>>(initialVariants());
	let bestScores = $state<Partial<Record<ScoreKey, number | null>>>({});
	let resetToken = $state(0);
	let paused = $state(false);
	let helpOpen = $state(false);
	let coarsePointer = $state(false);

	const currentGame = $derived(games.find((game) => game.id === selected) ?? null);
	const currentVariant = $derived(
		currentGame
			? (currentGame.variants.find((variant) => variant.id === variantIds[currentGame.id]) ??
					defaultVariant(currentGame))
			: null
	);
	const highlightedGame = $derived(games.find((game) => game.id === highlighted) ?? null);
	const highlightedVariant = $derived(
		highlightedGame
			? (highlightedGame.variants.find(
					(variant) => variant.id === variantIds[highlightedGame.id]
				) ?? defaultVariant(highlightedGame))
			: null
	);

	onMount(() => {
		refreshScores();

		const query = window.matchMedia('(pointer: coarse)');
		const update = () => (coarsePointer = query.matches);
		update();
		query.addEventListener('change', update);
		return () => query.removeEventListener('change', update);
	});

	function refreshScores() {
		const next: Partial<Record<ScoreKey, number | null>> = {};
		for (const game of games) {
			for (const variant of game.variants) {
				next[variant.scoreKey] = getHighScore(variant.scoreKey)?.value ?? null;
			}
		}
		bestScores = next;
	}

	function handleRecord(value: number) {
		if (!currentGame || !currentVariant) return;
		achievementsStore.unlock('gamer');
		if (setHighScore(currentVariant.scoreKey, value, currentGame.scoreMode)) refreshScores();
	}

	function launch(id: GameId) {
		highlighted = id;
		selected = id;
		paused = false;
		resetToken += 1;
	}

	function handleTileClick(id: GameId) {
		highlighted = id;
		if (coarsePointer) launch(id);
	}

	function backToLibrary() {
		paused = false;
		selected = null;
	}

	function newGame() {
		if (!currentGame) return;
		paused = false;
		resetToken += 1;
	}

	function togglePause() {
		if (!currentGame) return;
		paused = !paused;
	}

	function changeVariant(next: string) {
		if (!currentGame) return;
		variantIds = { ...variantIds, [currentGame.id]: next };
		paused = false;
		resetToken += 1;
	}

	function scoreFor(key: ScoreKey | undefined): number | null {
		if (!key) return null;
		return bestScores[key] ?? null;
	}

	const menus = $derived<MenuDefinition[]>([
		{
			label: 'File',
			items: [
				{
					label: 'Close',
					action: () => desktop.closeWindow('games')
				}
			]
		},
		{
			label: 'Game',
			items: [
				{ label: 'New Game', action: newGame, disabled: !currentGame },
				{ label: paused ? 'Resume' : 'Pause', action: togglePause, disabled: !currentGame },
				{ label: 'Games Library', action: backToLibrary, disabled: !currentGame }
			]
		},
		{
			label: 'Games',
			items: games.map((game) => ({
				label: `${game.title}${selected === game.id ? ' ✓' : ''}`,
				action: () => launch(game.id)
			}))
		},
		{
			label: 'Help',
			items: [{ label: 'Controls', action: () => (helpOpen = !helpOpen) }]
		}
	]);
</script>

<div class="explorer game-station">
	<MenuBar {menus} />

	{#if currentGame && currentVariant}
		<div class="game-toolbar">
			<button class="w95-button" onclick={backToLibrary}>◂ Games</button>
			<span class="game-toolbar-title">{currentGame.title}</span>
			<span class="game-variant-label">{currentVariant.label}</span>
			{#if currentGame.variants.length > 1 && currentGame.id !== 'minesweeper'}
				<select
					class="game-variant"
					value={currentVariant.id}
					onchange={(event) => changeVariant(event.currentTarget.value)}
					aria-label="Game mode"
				>
					{#each currentGame.variants as variant (variant.id)}
						<option value={variant.id}>{variant.label}</option>
					{/each}
				</select>
			{/if}
			<span class="game-toolbar-score muted">
				{currentGame.scoreLabel}: {scoreFor(currentVariant.scoreKey) ?? '—'}
			</span>
			<div class="game-toolbar-actions">
				<button class="w95-button" onclick={newGame}>New Game</button>
				<button class="w95-button" onclick={togglePause}>{paused ? 'Resume' : 'Pause'}</button>
			</div>
		</div>

		<div class="game-stage">
			{#key `${currentGame.id}:${currentVariant.id}:${resetToken}`}
				{#if currentGame.id === 'minesweeper'}
					<MinesweeperGame
						variant={currentVariant.id}
						onvariant={changeVariant}
						onrecord={handleRecord}
						{paused}
					/>
				{:else if currentGame.id === 'solitaire'}
					<SolitaireGame variant={currentVariant.id} onrecord={handleRecord} {paused} />
				{:else if currentGame.id === 'freecell'}
					<FreeCellGame onrecord={handleRecord} {paused} />
				{:else if currentGame.id === 'pinball'}
					<PinballGame onrecord={handleRecord} {paused} />
				{:else if currentGame.id === 'snake'}
					<SnakeGame variant={currentVariant.id} onrecord={handleRecord} {paused} />
				{:else if currentGame.id === 'breakout'}
					<BreakoutGame onrecord={handleRecord} {paused} />
				{:else if currentGame.id === 'tetris'}
					<TetrisGame onrecord={handleRecord} {paused} />
				{/if}
			{/key}
			{#if paused}
				<div class="game-paused" role="status">Paused — choose Resume to continue</div>
			{/if}
		</div>

		<div class="statusbar">
			<div class="statusbar-cell">{currentGame.description}</div>
		</div>
	{:else}
		<div class="game-library">
			{#each games as game (game.id)}
				<button
					class="game-tile"
					class:selected={highlighted === game.id}
					onclick={() => handleTileClick(game.id)}
					ondblclick={() => launch(game.id)}
					aria-pressed={highlighted === game.id}
				>
					<PixelIcon name={game.icon} size={32} />
					<span class="game-tile-label">{game.title}</span>
					<span class="game-tile-score">
						{game.scoreLabel}: {scoreFor(
							(
								game.variants.find((variant) => variant.id === variantIds[game.id]) ??
								defaultVariant(game)
							).scoreKey
						) ?? '—'}
					</span>
				</button>
			{/each}

			{#if helpOpen}
				<div class="game-help" role="dialog" aria-label="Game controls">
					<h3 class="game-help-title">How to play</h3>
					{#each games as game (game.id)}
						<p class="game-help-row"><strong>{game.title}</strong> — {game.controls}</p>
					{/each}
					<button class="w95-button" onclick={() => (helpOpen = false)}>OK</button>
				</div>
			{/if}
		</div>

		<div class="statusbar">
			<div class="statusbar-cell">
				{highlightedGame
					? `${highlightedGame.description} (${highlightedGame.scoreLabel}: ${
							scoreFor(highlightedVariant?.scoreKey) ?? '—'
						})`
					: `${games.length} games — double-click to play (tap on touch)`}
			</div>
			<button
				class="w95-button statusbar-action"
				onclick={() => highlighted && launch(highlighted)}
				disabled={!highlighted}
			>
				Play
			</button>
		</div>
	{/if}
</div>
