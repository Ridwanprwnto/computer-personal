<script lang="ts">
	import { playSound } from '#lib/utils/sounds';
	import { createRandomSeed } from '#lib/games/rng';
	import {
		applyMove,
		autoFoundation,
		canDrop,
		canUndo,
		createDealFromSeed,
		foundationTotal,
		isWon,
		undo,
		type FreecellState,
		type MoveSource,
		type MoveTarget
	} from '#lib/games/freecell';
	import { isRed, type Card } from '#lib/games/klondike';

	let { onrecord, paused = false }: { onrecord?: (value: number) => void; paused?: boolean } =
		$props();

	const SUIT_GLYPH: Record<Card['suit'], string> = {
		spades: '♠︎',
		hearts: '♥︎',
		diamonds: '♦︎',
		clubs: '♣︎'
	};

	const initialSeed = createRandomSeed();
	let dealSeed = $state(initialSeed);
	let game = $state<FreecellState>(createDealFromSeed(initialSeed));
	let selection = $state<MoveSource | null>(null);
	let drag = $state<{ source: MoveSource; cards: Card[]; x: number; y: number } | null>(null);
	let pointerStart = $state<{ x: number; y: number; source: MoveSource; card: Card } | null>(null);
	let suppressClick = false;
	let announcement = $state('');

	const won = $derived(isWon(game));
	const undoAvailable = $derived(canUndo(game));
	const freeCells = $derived(game.cells.filter((card) => card === null).length);

	function startDeal(seed: number) {
		dealSeed = seed;
		game = createDealFromSeed(seed);
		selection = null;
		drag = null;
		pointerStart = null;
		announcement = '';
	}

	function newGame() {
		startDeal(createRandomSeed());
	}

	function restartDeal() {
		startDeal(dealSeed);
	}

	function handleUndo() {
		if (paused || !undoAvailable) return;
		game = undo(game);
		selection = null;
		drag = null;
		playSound('click');
		announcement = 'Undid last move.';
	}

	function commit(next: FreecellState, ok: boolean, label?: string): boolean {
		if (!ok || next === game) return false;
		game = next;
		selection = null;
		if (isWon(next)) {
			playSound('win');
			announcement = `You win in ${next.moves} moves.`;
			onrecord?.(next.moves);
		} else {
			playSound('card');
			if (label) announcement = label;
		}
		return true;
	}

	function tryDrop(target: MoveTarget): boolean {
		if (!selection) return false;
		const source = selection;
		const result = applyMove(game, source, target);
		if (!result.ok) return false;
		const where =
			target.pile === 'foundation'
				? 'foundation'
				: target.pile === 'cell'
					? `free cell ${target.col + 1}`
					: `column ${target.col + 1}`;
		return commit(result.state, true, `Moved a card to ${where}.`);
	}

	function sameSource(a: MoveSource | null, b: MoveSource): boolean {
		return !!a && a.pile === b.pile && a.col === b.col && a.index === b.index;
	}

	function handleCellClick(col: number) {
		if (suppressClick) {
			suppressClick = false;
			return;
		}
		if (paused || won) return;

		if (selection && !(selection.pile === 'cell' && selection.col === col)) {
			if (tryDrop({ pile: 'cell', col })) return;
		}

		if (selection?.pile === 'cell' && selection.col === col) {
			selection = null;
		} else if (game.cells[col]) {
			selection = { pile: 'cell', col, index: -1 };
		} else {
			selection = null;
		}
	}

	function handleFoundationClick(col: number) {
		if (suppressClick) {
			suppressClick = false;
			return;
		}
		if (paused || won) return;
		if (selection) tryDrop({ pile: 'foundation', col });
	}

	function handleColClick(col: number) {
		if (suppressClick) {
			suppressClick = false;
			return;
		}
		if (paused || won) return;
		if (selection) tryDrop({ pile: 'tableau', col });
	}

	function handleCardClick(event: MouseEvent, source: MoveSource) {
		event.stopPropagation();
		if (suppressClick) {
			suppressClick = false;
			return;
		}
		if (paused || won) return;

		if (selection && !sameSource(selection, source)) {
			const target: MoveTarget =
				source.pile === 'cell'
					? { pile: 'cell', col: source.col }
					: { pile: 'tableau', col: source.col };
			if (tryDrop(target)) return;
		}

		if (sameSource(selection, source)) {
			selection = null;
			return;
		}

		selection = source;
	}

	function handleCardDoubleClick(event: MouseEvent, source: MoveSource) {
		event.stopPropagation();
		if (paused || won) return;
		const result = autoFoundation(game, source);
		commit(result.state, result.ok);
	}

	function handleCardPointerDown(event: PointerEvent, source: MoveSource, card: Card) {
		if (event.button !== 0 || paused || won) return;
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
			const target = element?.closest(
				'[data-drop-tableau],[data-drop-foundation],[data-drop-cell]'
			);
			if (target) {
				const tableauCol = target.getAttribute('data-drop-tableau');
				const foundationCol = target.getAttribute('data-drop-foundation');
				const cellCol = target.getAttribute('data-drop-cell');
				if (tableauCol !== null) {
					tryDrop({ pile: 'tableau', col: Number(tableauCol) });
				} else if (foundationCol !== null) {
					tryDrop({ pile: 'foundation', col: Number(foundationCol) });
				} else if (cellCol !== null) {
					tryDrop({ pile: 'cell', col: Number(cellCol) });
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
</script>

<svelte:window
	onpointermove={handlePointerMove}
	onpointerup={handlePointerUp}
	onpointercancel={handlePointerCancel}
/>

<div class="solitaire freecell" data-deal={dealSeed} data-moves={game.moves}>
	<div class="sol-toolbar">
		<button class="w95-button" onclick={newGame}>New Game</button>
		<button class="w95-button" onclick={restartDeal} disabled={paused || won}>
			Restart Deal
		</button>
		<button class="w95-button" onclick={handleUndo} disabled={!undoAvailable || paused || won}>
			Undo
		</button>
		<span class="sol-stat">Moves: {game.moves}</span>
		<span class="sol-stat">Free: {freeCells}/4</span>
		<span class="sol-stat">Foundations: {foundationTotal(game)}/52</span>
	</div>

	<div class="sr-only" aria-live="polite">{announcement}</div>

	<div class="sol-board">
		<div class="sol-top">
			{#each game.cells as card, col (col)}
				<button
					class="pile fc-cell"
					data-drop-cell={col}
					onclick={() => handleCellClick(col)}
					aria-label="Free cell {col + 1}{card ? `, ${card.rank} of ${card.suit}` : ', empty'}"
					aria-pressed={selection?.pile === 'cell' && selection.col === col}
				>
					{#if card}
						<span
							class="sol-card static"
							class:selected={selection?.pile === 'cell' && selection.col === col}
							class:red={isRed(card.suit)}
						>
							<span class="sol-corner">{card.rank}<br />{SUIT_GLYPH[card.suit]}</span>
							<span class="sol-pip">{SUIT_GLYPH[card.suit]}</span>
						</span>
					{/if}
				</button>
			{/each}

			<div class="sol-spacer" aria-hidden="true"></div>

			{#each game.foundations as pile, col (col)}
				<button
					class="pile foundation"
					class:highlight={!!selection && canDrop(game, selection, { pile: 'foundation', col })}
					data-drop-foundation={col}
					onclick={() => handleFoundationClick(col)}
					aria-label="Foundation {col + 1}, {pile.length} cards"
				>
					{#if pile.length > 0}
						{@const top = pile[pile.length - 1]}
						<span class="sol-card static" class:red={isRed(top.suit)}>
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
					data-drop-tableau={col}
					style="height: {columnHeight(pile)}px"
					onclick={() => handleColClick(col)}
					role="presentation"
				>
					{#each pile as card, index (card.rank + '-' + card.suit)}
						<button
							class="sol-card"
							class:selected={isCardSelected(col, index)}
							class:red={isRed(card.suit)}
							style="top: {cardOffset(pile, index)}px"
							onclick={(event) => handleCardClick(event, { pile: 'tableau', col, index })}
							ondblclick={(event) => handleCardDoubleClick(event, { pile: 'tableau', col, index })}
							onpointerdown={(event) =>
								handleCardPointerDown(event, { pile: 'tableau', col, index }, card)}
							aria-label={`${card.rank} of ${card.suit}`}
							aria-pressed={isCardSelected(col, index)}
						>
							<span class="sol-corner">{card.rank}<br />{SUIT_GLYPH[card.suit]}</span>
							<span class="sol-pip">{SUIT_GLYPH[card.suit]}</span>
						</button>
					{/each}
				</div>
			{/each}
		</div>
	</div>

	{#if won}
		<div class="sol-win" role="dialog" aria-label="You win">
			<p class="sol-win-title">You win!</p>
			<p class="sol-win-score">Moves: {game.moves}</p>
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
