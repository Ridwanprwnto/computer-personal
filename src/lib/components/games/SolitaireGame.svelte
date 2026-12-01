<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { desktop } from '#lib/stores/desktop.svelte';
	import { playSound } from '#lib/utils/sounds';
	import {
		applyMove,
		autoComplete,
		autoFoundation,
		canAutoComplete,
		canDrop,
		canSelectRun,
		cloneState,
		computeScore,
		createDealFromSeed,
		createRandomSeed,
		drawStock,
		findHints,
		isRed,
		isWon,
		UNDO_PENALTY,
		type Card,
		type Hint,
		type KlondikeState,
		type MoveSource,
		type MoveTarget
	} from '#lib/games/klondike';

	let {
		onrecord,
		paused = false,
		variant = 'draw1'
	}: { onrecord?: (value: number) => void; paused?: boolean; variant?: string } = $props();

	const SUIT_GLYPH: Record<Card['suit'], string> = {
		spades: '♠︎',
		hearts: '♥︎',
		diamonds: '♦︎',
		clubs: '♣︎'
	};

	const initialSeed = createRandomSeed();
	let dealSeed = $state(initialSeed);
	let game = $state<KlondikeState>(createDealFromSeed(initialSeed));
	let history = $state<KlondikeState[]>([]);
	let selection = $state<MoveSource | null>(null);
	let drag = $state<{ source: MoveSource; cards: Card[]; x: number; y: number } | null>(null);
	let pointerStart = $state<{ x: number; y: number; source: MoveSource; card: Card } | null>(null);
	let suppressClick = false;
	let tabVisible = $state(true);
	let seconds = $state(0);
	let hint = $state<Hint | null>(null);
	let hintMessage = $state('');
	let announcement = $state('');
	let hintList: Hint[] | null = null;
	let hintIndex = 0;

	let accumulated = 0;
	let runningSince: number | null = null;
	let ticker: number | null = null;

	const windowActive = $derived(desktop.activeId === 'games' && !desktop.windows.games.minimized);
	const active = $derived(!paused && windowActive && tabVisible);
	const won = $derived(isWon(game));
	const score = $derived(computeScore(game));
	const wasteTop = $derived(game.waste[game.waste.length - 1] ?? null);
	const canUndo = $derived(history.length > 0);
	const autoFinishAvailable = $derived(canAutoComplete(game));
	const drawCount = $derived(variant === 'draw3' ? 3 : 1);
	const timeLabel = $derived(
		`${Math.floor(seconds / 60)
			.toString()
			.padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`
	);

	function clock(): number {
		return typeof performance !== 'undefined' ? performance.now() : Date.now();
	}

	function updateSeconds() {
		const total = accumulated + (runningSince !== null ? clock() - runningSince : 0);
		seconds = Math.floor(total / 1000);
	}

	function stopTimer() {
		if (runningSince !== null) {
			accumulated += clock() - runningSince;
			runningSince = null;
		}
		if (ticker !== null) {
			window.clearInterval(ticker);
			ticker = null;
		}
		updateSeconds();
	}

	function startTimer() {
		if (runningSince !== null || won || !active) return;
		runningSince = clock();
		if (ticker === null) ticker = window.setInterval(updateSeconds, 500);
	}

	$effect(() => {
		if (!won && active) startTimer();
		else if (runningSince !== null) stopTimer();
	});

	onMount(() => {
		const update = () => (tabVisible = document.visibilityState === 'visible');
		update();
		document.addEventListener('visibilitychange', update);
		return () => document.removeEventListener('visibilitychange', update);
	});

	onDestroy(stopTimer);

	function startDeal(seed: number) {
		stopTimer();
		accumulated = 0;
		seconds = 0;
		dealSeed = seed;
		game = createDealFromSeed(seed);
		history = [];
		selection = null;
		drag = null;
		pointerStart = null;
		announcement = '';
		clearHint();
		startTimer();
	}

	function newGame() {
		startDeal(createRandomSeed());
	}

	function restartDeal() {
		startDeal(dealSeed);
	}

	function undo() {
		if (paused || won) return;
		const previous = history.pop();
		if (!previous) return;
		const restored = cloneState(previous);
		restored.undos = previous.undos + 1;
		game = restored;
		selection = null;
		drag = null;
		pointerStart = null;
		clearHint();
		playSound('click');
		announcement = `Undid last move. Undo penalty is now ${game.undos * UNDO_PENALTY}.`;
	}

	function commit(next: KlondikeState, ok: boolean, label?: string): boolean {
		if (!ok || next === game) return false;
		history.push(game);
		if (history.length > 500) history.shift();
		game = next;
		selection = null;
		clearHint();
		if (isWon(next)) {
			stopTimer();
			playSound('win');
			announcement = `You win. Final score ${computeScore(next)}.`;
			onrecord?.(computeScore(next));
		} else {
			playSound('card');
			if (label) announcement = label;
		}
		return true;
	}

	function clearHint() {
		hint = null;
		hintList = null;
		hintIndex = 0;
		hintMessage = '';
	}

	function showHint() {
		if (paused || won) return;
		selection = null;
		if (!hintList) {
			hintList = findHints(game);
			hintIndex = 0;
		}
		if (hintList.length === 0) {
			hint = null;
			hintMessage = 'No moves available — draw from the stock or recycle the waste.';
			return;
		}
		hint = hintList[hintIndex % hintList.length];
		hintIndex += 1;
		hintMessage = '';
		playSound('click');
	}

	function isHintSource(col: number, index: number): boolean {
		if (!hint || hint.source.pile !== 'tableau' || hint.source.col !== col) return false;
		return index >= hint.source.index;
	}

	function sameSource(a: MoveSource | null, b: MoveSource): boolean {
		return !!a && a.pile === b.pile && a.col === b.col && a.index === b.index;
	}

	function tryDrop(target: MoveTarget): boolean {
		if (!selection) return false;
		const source = selection;
		const card = sourceCard(game, source);
		const result = applyMove(game, source, target);
		if (!result.ok) return false;
		const where = target.pile === 'foundation' ? 'foundation' : `column ${target.col + 1}`;
		const label = card
			? `Moved ${card.rank} of ${card.suit} to ${where}.`
			: `Moved card to ${where}.`;
		return commit(result.state, true, label);
	}

	function handleStockClick() {
		if (suppressClick) {
			suppressClick = false;
			return;
		}
		if (paused || won) return;
		if (selection) {
			selection = null;
			clearHint();
			return;
		}
		const recycled = game.stock.length === 0 && game.waste.length > 0;
		const drawn = Math.min(drawCount, game.stock.length);
		commit(
			drawStock(game, drawCount),
			true,
			recycled ? 'Recycled the waste.' : `Drew ${drawn} card${drawn === 1 ? '' : 's'}.`
		);
	}

	function handleWasteClick() {
		if (suppressClick) {
			suppressClick = false;
			return;
		}
		if (paused || won || !wasteTop) return;
		if (!selection) selection = { pile: 'waste', col: 0, index: -1 };
		else if (selection.pile === 'waste') selection = null;
	}

	function handleFoundationClick(col: number) {
		if (suppressClick) {
			suppressClick = false;
			return;
		}
		if (paused || won) return;

		const isSelf = selection?.pile === 'foundation' && selection.col === col;
		if (selection && !isSelf && tryDrop({ pile: 'foundation', col })) return;

		if (isSelf) {
			selection = null;
		} else if (game.foundations[col]?.length) {
			selection = { pile: 'foundation', col, index: -1 };
		} else {
			selection = null;
		}
	}

	function handleColClick(col: number) {
		if (suppressClick) {
			suppressClick = false;
			return;
		}
		if (paused || won) return;
		if (selection) tryDrop({ pile: 'tableau', col });
	}

	function handleCardClick(event: MouseEvent, source: MoveSource, card: Card) {
		event.stopPropagation();
		if (suppressClick) {
			suppressClick = false;
			return;
		}
		if (paused || won) return;

		if (!card.faceUp) {
			if (selection && source.pile === 'tableau') tryDrop({ pile: 'tableau', col: source.col });
			return;
		}

		if (selection && !sameSource(selection, source)) {
			const target: MoveTarget =
				source.pile === 'foundation'
					? { pile: 'foundation', col: source.col }
					: { pile: 'tableau', col: source.col };
			if (tryDrop(target)) return;
		}

		if (sameSource(selection, source)) {
			selection = null;
			return;
		}

		if (source.pile === 'tableau') {
			selection = canSelectRun(game.tableau[source.col] ?? [], source.index) ? source : null;
		} else {
			selection = source;
		}
	}

	function handleCardDoubleClick(event: MouseEvent, source: MoveSource, card: Card) {
		event.stopPropagation();
		if (paused || won || !card.faceUp || source.pile === 'foundation') return;
		const result = autoFoundation(game, source);
		commit(result.state, result.ok);
	}

	function handleCardPointerDown(event: PointerEvent, source: MoveSource, card: Card) {
		if (event.button !== 0 || paused || won || !card.faceUp) return;
		if (source.pile === 'tableau' && !canSelectRun(game.tableau[source.col] ?? [], source.index))
			return;
		suppressClick = false;
		pointerStart = { x: event.clientX, y: event.clientY, source, card };
	}

	function handlePointerMove(event: PointerEvent) {
		if (!pointerStart) return;
		if (!drag) {
			const dx = event.clientX - pointerStart.x;
			const dy = event.clientY - pointerStart.y;
			if (dx * dx + dy * dy < 25) return;
			const cards =
				pointerStart.source.pile === 'tableau'
					? (game.tableau[pointerStart.source.col] ?? []).slice(pointerStart.source.index)
					: [pointerStart.card];
			drag = {
				source: pointerStart.source,
				cards,
				x: event.clientX,
				y: event.clientY
			};
			selection = pointerStart.source;
		}
		drag.x = event.clientX;
		drag.y = event.clientY;
	}

	function handlePointerUp(event: PointerEvent) {
		if (drag) {
			suppressClick = true;
			const element = document.elementFromPoint(event.clientX, event.clientY);
			const target = element?.closest('[data-drop-tableau],[data-drop-foundation]');
			if (target) {
				const tableauCol = target.getAttribute('data-drop-tableau');
				const foundationCol = target.getAttribute('data-drop-foundation');
				if (tableauCol !== null) {
					tryDrop({ pile: 'tableau', col: Number(tableauCol) });
				} else if (foundationCol !== null) {
					tryDrop({ pile: 'foundation', col: Number(foundationCol) });
				}
			}
		}
		drag = null;
		pointerStart = null;
	}

	function handlePointerCancel() {
		drag = null;
		pointerStart = null;
	}

	function autoFinish() {
		if (paused || !autoFinishAvailable) return;
		const result = autoComplete(game);
		commit(result.state, result.ok);
	}

	function cardOffset(pile: Card[], index: number): number {
		let offset = 0;
		for (let i = 0; i < index; i++) offset += pile[i].faceUp ? 18 : 6;
		return offset;
	}

	function columnHeight(pile: Card[]): number {
		return Math.max(cardOffset(pile, pile.length) + 78, 78);
	}

	function isCardSelected(col: number, index: number): boolean {
		return selection?.pile === 'tableau' && selection.col === col && selection.index === index;
	}

	function sourceCard(state: KlondikeState, source: MoveSource): Card | null {
		if (source.pile === 'waste') return state.waste[state.waste.length - 1] ?? null;
		if (source.pile === 'foundation') {
			const pile = state.foundations[source.col] ?? [];
			return pile[pile.length - 1] ?? null;
		}
		return state.tableau[source.col]?.[source.index] ?? null;
	}
</script>

<svelte:window
	onpointermove={handlePointerMove}
	onpointerup={handlePointerUp}
	onpointercancel={handlePointerCancel}
/>

<div class="solitaire" data-deal={dealSeed} data-undos={game.undos}>
	<div class="sol-toolbar">
		<button class="w95-button" onclick={newGame}>New Game</button>
		<button class="w95-button" onclick={restartDeal} disabled={paused || won}>
			Restart Deal
		</button>
		<button class="w95-button" onclick={undo} disabled={!canUndo || paused || won}>Undo</button>
		<button class="w95-button" onclick={showHint} disabled={paused || won}>Hint</button>
		<button
			class="w95-button"
			onclick={autoFinish}
			disabled={!autoFinishAvailable || paused}
			title="Send every card to the foundations"
		>
			Auto Finish
		</button>
		<span class="sol-stat">Score: {score}</span>
		<span class="sol-stat">Moves: {game.moves}</span>
		<span class="sol-stat">Time: {timeLabel}</span>
		<span class="sol-stat">
			Foundations: {game.foundations.reduce((n, pile) => n + pile.length, 0)}/52
		</span>
		<span class="sol-stat" class:penalty={game.undos > 0}>Undo: {game.undos}</span>
	</div>

	<p class="sol-hint" aria-live="polite">{hint ? `Hint: ${hint.label}` : hintMessage}</p>
	<div class="sr-only" aria-live="polite">{announcement}</div>

	<div class="sol-board">
		<div class="sol-top">
			<button
				class="pile stock"
				onclick={handleStockClick}
				aria-label="Stock, {game.stock.length} cards"
			>
				{#if game.stock.length > 0}
					<span class="card-back" aria-hidden="true"></span>
				{:else}
					<span class="stock-recycle" aria-hidden="true">↻</span>
				{/if}
			</button>

			<button
				class="pile waste"
				class:hint={hint?.source.pile === 'waste'}
				onclick={handleWasteClick}
				aria-label="Waste pile"
				aria-pressed={selection?.pile === 'waste'}
			>
				{#if wasteTop}
					<span
						class="sol-card static"
						class:selected={selection?.pile === 'waste'}
						class:red={isRed(wasteTop.suit)}
					>
						<span class="sol-corner">{wasteTop.rank}<br />{SUIT_GLYPH[wasteTop.suit]}</span>
						<span class="sol-pip">{SUIT_GLYPH[wasteTop.suit]}</span>
					</span>
				{/if}
			</button>

			<div class="sol-spacer" aria-hidden="true"></div>

			{#each game.foundations as pile, col (col)}
				<button
					class="pile foundation"
					class:highlight={!!selection && canDrop(game, selection, { pile: 'foundation', col })}
					class:hint={hint?.target.pile === 'foundation' && hint.target.col === col}
					data-drop-foundation={col}
					onclick={() => handleFoundationClick(col)}
					aria-label="Foundation {col + 1}, {pile.length} cards"
					aria-pressed={selection?.pile === 'foundation' && selection.col === col}
				>
					{#if pile.length > 0}
						{@const top = pile[pile.length - 1]}
						<span
							class="sol-card static"
							class:selected={selection?.pile === 'foundation' && selection.col === col}
							class:red={isRed(top.suit)}
						>
							<span class="sol-corner">{top.rank}<br />{SUIT_GLYPH[top.suit]}</span>
							<span class="sol-pip">{SUIT_GLYPH[top.suit]}</span>
						</span>
					{/if}
				</button>
			{/each}
		</div>

		<div class="sol-cols">
			{#each game.tableau as pile, col (col)}
				<div
					class="pile-col"
					class:highlight={!!selection && canDrop(game, selection, { pile: 'tableau', col })}
					class:hint={hint?.target.pile === 'tableau' && hint.target.col === col}
					data-drop-tableau={col}
					style="height: {columnHeight(pile)}px"
					onclick={() => handleColClick(col)}
					role="presentation"
				>
					{#each pile as card, index (card.rank + '-' + card.suit)}
						<button
							class="sol-card"
							class:face-down={!card.faceUp}
							class:selected={isCardSelected(col, index)}
							class:hint={isHintSource(col, index)}
							class:red={card.faceUp && isRed(card.suit)}
							style="top: {cardOffset(pile, index)}px"
							onclick={(event) => handleCardClick(event, { pile: 'tableau', col, index }, card)}
							ondblclick={(event) =>
								handleCardDoubleClick(event, { pile: 'tableau', col, index }, card)}
							onpointerdown={(event) =>
								handleCardPointerDown(event, { pile: 'tableau', col, index }, card)}
							aria-label={card.faceUp ? `${card.rank} of ${card.suit}` : 'Face-down card'}
							aria-pressed={isCardSelected(col, index)}
						>
							{#if card.faceUp}
								<span class="sol-corner">{card.rank}<br />{SUIT_GLYPH[card.suit]}</span>
								<span class="sol-pip">{SUIT_GLYPH[card.suit]}</span>
							{/if}
						</button>
					{/each}
				</div>
			{/each}
		</div>
	</div>

	{#if won}
		<div class="sol-win" role="dialog" aria-label="You win">
			<p class="sol-win-title">You win!</p>
			<p class="sol-win-score">
				Score: {score} · Time: {timeLabel}{#if game.undos > 0}
					· {game.undos} undo{game.undos === 1 ? '' : 's'}{/if}
			</p>
			<button class="w95-button" onclick={newGame}>New Game</button>
		</div>
	{/if}

	{#if drag}
		<div class="drag-ghost" style="left: {drag.x}px; top: {drag.y}px" aria-hidden="true">
			{#each drag.cards as card, index (index)}
				<span
					class="sol-card ghost static"
					class:red={isRed(card.suit)}
					style="top: {index * 18}px"
				>
					<span class="sol-corner">{card.rank}<br />{SUIT_GLYPH[card.suit]}</span>
					<span class="sol-pip">{SUIT_GLYPH[card.suit]}</span>
				</span>
			{/each}
		</div>
	{/if}
</div>
