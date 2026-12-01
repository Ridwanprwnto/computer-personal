export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs';
export type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';

export interface Card {
	suit: Suit;
	rank: Rank;
	faceUp: boolean;
}

export type Pile = Card[];

export interface KlondikeState {
	stock: Pile;
	waste: Pile;
	/** Four foundation piles, one per suit slot. */
	foundations: Pile[];
	/** Seven tableau columns. */
	tableau: Pile[];
	moves: number;
	flips: number;
	recycles: number;
	/** Number of undos used in this deal; affects the final score. */
	undos: number;
}

export interface MoveSource {
	pile: 'waste' | 'foundation' | 'tableau';
	col: number;
	/** Index of the first moved card inside its pile (tableau only). */
	index: number;
}

export interface MoveTarget {
	pile: 'foundation' | 'tableau';
	col: number;
}

export interface Hint {
	source: MoveSource;
	target: MoveTarget;
	label: string;
}

export const UNDO_PENALTY = 5;

export const RANKS: readonly Rank[] = [
	'A',
	'2',
	'3',
	'4',
	'5',
	'6',
	'7',
	'8',
	'9',
	'10',
	'J',
	'Q',
	'K'
];

export const SUITS: readonly Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];

export function rankValue(rank: Rank): number {
	return RANKS.indexOf(rank);
}

export function isRed(suit: Suit): boolean {
	return suit === 'hearts' || suit === 'diamonds';
}

function cloneCard(card: Card): Card {
	return { suit: card.suit, rank: card.rank, faceUp: card.faceUp };
}

function clonePile(pile: Pile): Pile {
	return pile.map(cloneCard);
}

export function cloneState(state: KlondikeState): KlondikeState {
	return {
		stock: clonePile(state.stock),
		waste: clonePile(state.waste),
		foundations: state.foundations.map(clonePile),
		tableau: state.tableau.map(clonePile),
		moves: state.moves,
		flips: state.flips,
		recycles: state.recycles,
		undos: state.undos
	};
}

/** Deterministic 0..1 generator for reproducible deals. */
export function createSeededRng(seed: number): () => number {
	let value = seed >>> 0;
	return () => {
		value = (value + 0x6d2b79f5) >>> 0;
		let t = value;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

export function createRandomSeed(): number {
	return (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
}

export function createDealFromSeed(seed: number): KlondikeState {
	return createDeal(createSeededRng(seed));
}

/** Standard Klondike deal. Pass a seeded RNG for deterministic tests. */
export function createDeal(shuffle: () => number = Math.random): KlondikeState {
	const cards: Card[] = [];
	for (const suit of SUITS) {
		for (const rank of RANKS) {
			cards.push({ suit, rank, faceUp: false });
		}
	}

	for (let i = cards.length - 1; i > 0; i--) {
		const j = Math.floor(shuffle() * (i + 1));
		const swap = cards[i];
		cards[i] = cards[j];
		cards[j] = swap;
	}

	const tableau: Pile[] = [];
	let cursor = 0;
	for (let col = 0; col < 7; col++) {
		const pile = cards.slice(cursor, cursor + col + 1);
		cursor += col + 1;
		pile[pile.length - 1].faceUp = true;
		tableau.push(pile);
	}

	return {
		stock: cards.slice(cursor),
		waste: [],
		foundations: [[], [], [], []],
		tableau,
		moves: 0,
		flips: 0,
		recycles: 0,
		undos: 0
	};
}

export function canDropOnTableau(card: Card, targetTop: Card | undefined): boolean {
	if (!targetTop) return card.rank === 'K';
	if (!targetTop.faceUp) return false;
	return (
		rankValue(targetTop.rank) === rankValue(card.rank) + 1 &&
		isRed(targetTop.suit) !== isRed(card.suit)
	);
}

export function canDropOnFoundation(card: Card, foundation: Pile): boolean {
	const top = foundation[foundation.length - 1];
	if (!top) return card.rank === 'A';
	return top.suit === card.suit && rankValue(top.rank) + 1 === rankValue(card.rank);
}

/** A tableau selection is valid when the run is face-up and alternates colours downward. */
export function canSelectRun(pile: Pile, index: number): boolean {
	if (index < 0 || index >= pile.length) return false;
	for (let i = index; i < pile.length; i++) {
		if (!pile[i].faceUp) return false;
		if (i > index) {
			const previous = pile[i - 1];
			const current = pile[i];
			if (rankValue(previous.rank) !== rankValue(current.rank) + 1) return false;
			if (isRed(previous.suit) === isRed(current.suit)) return false;
		}
	}
	return true;
}

export function drawStock(state: KlondikeState, drawCount = 1): KlondikeState {
	const next = cloneState(state);
	const count = Math.max(1, Math.floor(drawCount));

	if (next.stock.length === 0) {
		if (next.waste.length === 0) return state;
		next.stock = next.waste
			.slice()
			.reverse()
			.map((card) => ({ ...cloneCard(card), faceUp: false }));
		next.waste = [];
		next.recycles += 1;
	} else {
		for (let i = 0; i < count && next.stock.length > 0; i++) {
			const card = next.stock.pop();
			if (!card) break;
			card.faceUp = true;
			next.waste.push(card);
		}
	}

	next.moves += 1;
	return next;
}

function takeCards(state: KlondikeState, source: MoveSource): Pile {
	if (source.pile === 'waste') {
		const top = state.waste[state.waste.length - 1];
		return top ? [top] : [];
	}
	if (source.pile === 'foundation') {
		const foundation = state.foundations[source.col];
		const top = foundation?.[foundation.length - 1];
		return top ? [top] : [];
	}
	const pile = state.tableau[source.col];
	return pile ? pile.slice(source.index) : [];
}

/** Validation-only check; cheap enough to call from render code. */
export function canDrop(state: KlondikeState, source: MoveSource, target: MoveTarget): boolean {
	if (source.pile === 'tableau') {
		if (target.pile === 'tableau' && target.col === source.col) return false;
		if (!canSelectRun(state.tableau[source.col] ?? [], source.index)) return false;
	}

	const cards = takeCards(state, source);
	if (cards.length === 0) return false;

	if (target.pile === 'foundation') {
		if (cards.length !== 1) return false;
		const foundation = state.foundations[target.col];
		return !!foundation && canDropOnFoundation(cards[0], foundation);
	}

	const column = state.tableau[target.col];
	if (!column) return false;
	return canDropOnTableau(cards[0], column[column.length - 1]);
}

export function applyMove(
	state: KlondikeState,
	source: MoveSource,
	target: MoveTarget
): { state: KlondikeState; ok: boolean } {
	if (!canDrop(state, source, target)) return { state, ok: false };

	const cards = takeCards(state, source);
	const next = cloneState(state);

	if (source.pile === 'waste') {
		next.waste.pop();
	} else if (source.pile === 'foundation') {
		next.foundations[source.col].pop();
	} else {
		next.tableau[source.col].splice(source.index);
		const exposed = next.tableau[source.col][next.tableau[source.col].length - 1];
		if (exposed && !exposed.faceUp) {
			exposed.faceUp = true;
			next.flips += 1;
		}
	}

	if (target.pile === 'foundation') {
		next.foundations[target.col].push(...cards.map(cloneCard));
	} else {
		next.tableau[target.col].push(...cards.map(cloneCard));
	}

	next.moves += 1;
	return { state: next, ok: true };
}

/** Double-click helper: sends a single card to a foundation that accepts it. */
export function autoFoundation(
	state: KlondikeState,
	source: MoveSource
): { state: KlondikeState; ok: boolean } {
	const cards = takeCards(state, source);
	if (cards.length !== 1) return { state, ok: false };

	for (let col = 0; col < state.foundations.length; col++) {
		if (canDropOnFoundation(cards[0], state.foundations[col])) {
			return applyMove(state, source, { pile: 'foundation', col });
		}
	}
	return { state, ok: false };
}

function describeCard(card: Card): string {
	return `${card.rank} of ${card.suit}`;
}

/** Suggests useful legal moves, ordered from safest to most situational. */
export function findHints(state: KlondikeState): Hint[] {
	const seen = new Set<string>();
	const foundationHints: Hint[] = [];
	const exposingHints: Hint[] = [];
	const wasteHints: Hint[] = [];
	const otherHints: Hint[] = [];

	function add(bucket: Hint[], source: MoveSource, target: MoveTarget, label: string) {
		const key = `${source.pile}:${source.col}:${source.index}>${target.pile}:${target.col}`;
		if (seen.has(key)) return;
		seen.add(key);
		bucket.push({ source: { ...source }, target: { ...target }, label });
	}

	const wasteSource: MoveSource = { pile: 'waste', col: 0, index: -1 };
	const singleSources: MoveSource[] = [];
	if (state.waste.length > 0) singleSources.push(wasteSource);
	state.tableau.forEach((pile, col) => {
		const index = pile.length - 1;
		if (index >= 0 && pile[index].faceUp) singleSources.push({ pile: 'tableau', col, index });
	});

	for (const source of singleSources) {
		const card = takeCards(state, source)[0];
		if (!card) continue;
		for (let col = 0; col < state.foundations.length; col++) {
			const target: MoveTarget = { pile: 'foundation', col };
			if (canDrop(state, source, target)) {
				add(foundationHints, source, target, `Move ${describeCard(card)} to foundation`);
			}
		}
	}

	state.tableau.forEach((pile, sourceCol) => {
		pile.forEach((card, index) => {
			if (!card.faceUp || !canSelectRun(pile, index)) return;
			const exposes = index > 0 && !pile[index - 1].faceUp;
			for (let targetCol = 0; targetCol < state.tableau.length; targetCol++) {
				if (targetCol === sourceCol) continue;
				const targetPile = state.tableau[targetCol];
				if (!targetPile) continue;
				const target: MoveTarget = { pile: 'tableau', col: targetCol };
				const source: MoveSource = { pile: 'tableau', col: sourceCol, index };
				if (!canDrop(state, source, target)) continue;
				const empty = targetPile.length === 0;
				if (empty && !exposes) continue;
				const label = empty
					? `Move ${describeCard(card)} to empty column ${targetCol + 1}`
					: `Move ${describeCard(card)} to column ${targetCol + 1}`;
				add(exposes ? exposingHints : otherHints, source, target, label);
			}
		});
	});

	const wasteTop = state.waste[state.waste.length - 1];
	if (wasteTop) {
		for (let col = 0; col < state.tableau.length; col++) {
			const target: MoveTarget = { pile: 'tableau', col };
			if (!canDrop(state, wasteSource, target)) continue;
			const empty = state.tableau[col].length === 0;
			const label = empty
				? `Move ${describeCard(wasteTop)} to empty column ${col + 1}`
				: `Move ${describeCard(wasteTop)} to column ${col + 1}`;
			add(wasteHints, wasteSource, target, label);
		}
	}

	return [...foundationHints, ...exposingHints, ...wasteHints, ...otherHints].slice(0, 8);
}

/**
 * Repeatedly sends exposed cards to a foundation. Used by the "Auto finish"
 * button once the tableau is fully face-up.
 */
export function autoComplete(state: KlondikeState): { state: KlondikeState; ok: boolean } {
	let next = cloneState(state);
	let ok = false;
	let moved = true;

	while (moved) {
		moved = false;
		const sources: MoveSource[] = [];
		if (next.waste.length > 0) sources.push({ pile: 'waste', col: 0, index: -1 });
		next.tableau.forEach((pile, col) => {
			if (pile.length > 0) sources.push({ pile: 'tableau', col, index: pile.length - 1 });
		});

		for (const source of sources) {
			const result = autoFoundation(next, source);
			if (result.ok) {
				next = result.state;
				ok = true;
				moved = true;
				break;
			}
		}
	}

	return { state: next, ok };
}

/** True when every tableau card is face-up and the stock is empty. */
export function canAutoComplete(state: KlondikeState): boolean {
	return (
		!isWon(state) &&
		state.stock.length === 0 &&
		state.tableau.every((pile) => pile.every((card) => card.faceUp))
	);
}

export function foundationTotal(state: KlondikeState): number {
	return state.foundations.reduce((total, pile) => total + pile.length, 0);
}

export function isWon(state: KlondikeState): boolean {
	return foundationTotal(state) === 52;
}

/** Foundation cards +10, flips +5, recycles −2, undos −5 (never below zero). */
export function computeScore(state: KlondikeState): number {
	return Math.max(
		0,
		foundationTotal(state) * 10 + state.flips * 5 - state.recycles * 2 - state.undos * UNDO_PENALTY
	);
}
