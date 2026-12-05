import {
	canDropOnFoundation,
	canSelectRun,
	isRed,
	rankValue,
	RANKS,
	SUITS,
	type Card,
	type Pile
} from './klondike';
import { createSeededRng } from './rng';

export interface FreecellSnapshot {
	/** Four free cells; each holds at most one card. */
	cells: (Card | null)[];
	/** Four foundations, built up from Ace per suit. */
	foundations: Pile[];
	/** Eight tableau columns, all cards face-up. */
	tableau: Pile[];
	moves: number;
	won: boolean;
}

export interface FreecellState extends FreecellSnapshot {
	/** Snapshots for undo, oldest first. */
	past: FreecellSnapshot[];
}

export interface MoveSource {
	pile: 'cell' | 'tableau';
	col: number;
	/** Index of the first moved card inside its pile (tableau only). */
	index: number;
}

export interface MoveTarget {
	pile: 'cell' | 'foundation' | 'tableau';
	col: number;
}

export const FREE_CELLS = 4;
export const TABLEAU_COLUMNS = 8;

/** All 52 cards dealt round-robin: columns 0-3 hold 7 cards, columns 4-7 hold 6. */
export function createDeal(shuffle: () => number = Math.random): FreecellState {
	const cards: Card[] = [];
	for (const suit of SUITS) {
		for (const rank of RANKS) {
			cards.push({ suit, rank, faceUp: true });
		}
	}

	for (let i = cards.length - 1; i > 0; i--) {
		const j = Math.floor(shuffle() * (i + 1));
		const swap = cards[i];
		cards[i] = cards[j];
		cards[j] = swap;
	}

	const tableau: Pile[] = Array.from({ length: TABLEAU_COLUMNS }, () => []);
	cards.forEach((card, i) => tableau[i % TABLEAU_COLUMNS].push(card));

	return {
		cells: Array.from({ length: FREE_CELLS }, () => null),
		foundations: [[], [], [], []],
		tableau,
		moves: 0,
		won: false,
		past: []
	};
}

export function createDealFromSeed(seed: number): FreecellState {
	return createDeal(createSeededRng(seed));
}

function cloneCard(card: Card): Card {
	return { suit: card.suit, rank: card.rank, faceUp: card.faceUp };
}

function snapshot(state: FreecellState): FreecellSnapshot {
	return {
		cells: state.cells.map((card) => (card ? cloneCard(card) : null)),
		foundations: state.foundations.map((pile) => pile.map(cloneCard)),
		tableau: state.tableau.map((pile) => pile.map(cloneCard)),
		moves: state.moves,
		won: state.won
	};
}

function restore(snap: FreecellSnapshot, past: FreecellSnapshot[]): FreecellState {
	return { ...snapshot({ ...snap, past: [] }), past };
}

export function foundationTotal(state: FreecellState): number {
	return state.foundations.reduce((total, pile) => total + pile.length, 0);
}

export function isWon(state: FreecellState): boolean {
	return state.won || foundationTotal(state) === 52;
}

export function emptyCellCount(state: FreecellState): number {
	return state.cells.filter((card) => card === null).length;
}

export function emptyColumnCount(state: FreecellState, exclude = -1): number {
	let count = 0;
	for (let col = 0; col < state.tableau.length; col += 1) {
		if (col === exclude) continue;
		if (state.tableau[col].length === 0) count += 1;
	}
	return count;
}

/**
 * Largest sequence that can travel to `targetCol`: one card always fits, plus
 * one parking spot per free cell and per empty column (destination excluded).
 */
export function supermoveCapacity(state: FreecellState, targetCol: number): number {
	return 1 + emptyCellCount(state) + emptyColumnCount(state, targetCol);
}

function takeCards(state: FreecellState, source: MoveSource): Pile {
	if (source.pile === 'cell') {
		const card = state.cells[source.col];
		return card ? [card] : [];
	}
	const pile = state.tableau[source.col];
	return pile ? pile.slice(source.index) : [];
}

/** Validation-only check; cheap enough to call from render code. */
export function canDrop(state: FreecellState, source: MoveSource, target: MoveTarget): boolean {
	if (source.pile === 'tableau') {
		if (target.pile === 'tableau' && target.col === source.col) return false;
		if (!canSelectRun(state.tableau[source.col] ?? [], source.index)) return false;
	}

	const cards = takeCards(state, source);
	if (cards.length === 0) return false;

	if (target.pile === 'cell') {
		if (source.pile === 'cell') return false;
		if (cards.length !== 1) return false;
		return state.cells[target.col] === null;
	}

	if (target.pile === 'foundation') {
		if (cards.length !== 1) return false;
		const foundation = state.foundations[target.col];
		return !!foundation && canDropOnFoundation(cards[0], foundation);
	}

	if (cards.length > supermoveCapacity(state, target.col)) return false;

	const column = state.tableau[target.col];
	if (!column || column.length === 0) return true;
	const top = column[column.length - 1];
	return (
		rankValue(top.rank) === rankValue(cards[0].rank) + 1 && isRed(top.suit) !== isRed(cards[0].suit)
	);
}

export function applyMove(
	state: FreecellState,
	source: MoveSource,
	target: MoveTarget
): { state: FreecellState; ok: boolean } {
	if (!canDrop(state, source, target)) return { state, ok: false };

	const cards = takeCards(state, source);
	const next: FreecellState = {
		...snapshot(state),
		past: [...state.past, snapshot(state)]
	};

	if (source.pile === 'cell') {
		next.cells[source.col] = null;
	} else {
		next.tableau[source.col].splice(source.index);
	}

	if (target.pile === 'cell') {
		next.cells[target.col] = cloneCard(cards[0]);
	} else if (target.pile === 'foundation') {
		next.foundations[target.col].push(...cards.map(cloneCard));
	} else {
		next.tableau[target.col].push(...cards.map(cloneCard));
	}

	next.moves += 1;
	next.won = foundationTotal(next) === 52;
	return { state: next, ok: true };
}

/** Double-click helper: sends a single card to a foundation that accepts it. */
export function autoFoundation(
	state: FreecellState,
	source: MoveSource
): { state: FreecellState; ok: boolean } {
	const cards = takeCards(state, source);
	if (cards.length !== 1) return { state, ok: false };

	for (let col = 0; col < state.foundations.length; col++) {
		if (canDropOnFoundation(cards[0], state.foundations[col])) {
			return applyMove(state, source, { pile: 'foundation', col });
		}
	}
	return { state, ok: false };
}

/** Restores the state before the last move; no-op when the history is empty. */
export function undo(state: FreecellState): FreecellState {
	const previous = state.past[state.past.length - 1];
	if (!previous) return state;
	return restore(previous, state.past.slice(0, -1));
}

export function canUndo(state: FreecellState): boolean {
	return state.past.length > 0;
}
