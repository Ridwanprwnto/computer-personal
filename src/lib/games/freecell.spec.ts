import { describe, expect, it } from 'vitest';
import { RANKS, type Card, type Rank, type Suit } from './klondike';
import {
	applyMove,
	autoFoundation,
	canDrop,
	canUndo,
	createDeal,
	createDealFromSeed,
	emptyCellCount,
	emptyColumnCount,
	foundationTotal,
	isWon,
	supermoveCapacity,
	undo,
	type FreecellState,
	type MoveSource,
	type MoveTarget
} from './freecell';
import { createSeededRng } from './rng';

function card(rank: Rank, suit: Suit): Card {
	return { rank, suit, faceUp: true };
}

function stateWith(overrides: Partial<FreecellState> = {}): FreecellState {
	return {
		cells: [null, null, null, null],
		foundations: [[], [], [], []],
		tableau: Array.from({ length: 8 }, () => []),
		moves: 0,
		won: false,
		past: [],
		...overrides
	};
}

describe('freecell - createDeal', () => {
	it('deals 52 unique face-up cards into eight columns', () => {
		const game = createDeal(createSeededRng(7));

		expect(game.cells).toHaveLength(4);
		expect(game.cells.every((cell) => cell === null)).toBe(true);
		expect(game.tableau).toHaveLength(8);
		expect(game.tableau.map((pile) => pile.length)).toEqual([7, 7, 7, 7, 6, 6, 6, 6]);

		const all = game.tableau.flat();
		expect(all).toHaveLength(52);
		expect(new Set(all.map((c) => `${c.suit}-${c.rank}`)).size).toBe(52);
		expect(all.every((c) => c.faceUp)).toBe(true);
		expect(game.moves).toBe(0);
		expect(isWon(game)).toBe(false);
	});

	it('is deterministic for a given seed', () => {
		expect(createDealFromSeed(42)).toEqual(createDealFromSeed(42));
	});
});

describe('freecell - capacity', () => {
	it('counts free cells and empty columns into the supermove capacity', () => {
		const state = stateWith({
			cells: [card('2', 'spades'), null, null, null],
			tableau: [
				[card('K', 'spades')],
				[],
				[card('A', 'hearts')],
				[],
				[],
				[],
				[],
				[card('9', 'clubs')]
			]
		});

		expect(emptyCellCount(state)).toBe(3);
		expect(emptyColumnCount(state, 2)).toBe(5);
		// 1 base card + 3 free cells + 5 parking columns (col 2 excluded).
		expect(supermoveCapacity(state, 2)).toBe(9);
	});
});

describe('freecell - canDrop', () => {
	const state = stateWith({
		cells: [card('4', 'diamonds'), null, null, null],
		foundations: [[card('A', 'spades')], [], [], []],
		tableau: [
			[card('K', 'spades'), card('Q', 'hearts'), card('J', 'spades')],
			[card('7', 'clubs')],
			[],
			[],
			[],
			[],
			[],
			[card('10', 'hearts')]
		]
	});

	it('moves a single tableau card into an empty free cell only', () => {
		const source: MoveSource = { pile: 'tableau', col: 0, index: 2 };
		expect(canDrop(state, source, { pile: 'cell', col: 1 })).toBe(true);
		expect(canDrop(state, source, { pile: 'cell', col: 0 })).toBe(false);
	});

	it('refuses cell-to-cell hops and same-column moves', () => {
		const fromCell: MoveSource = { pile: 'cell', col: 0, index: -1 };
		expect(canDrop(state, fromCell, { pile: 'cell', col: 1 })).toBe(false);
		expect(canDrop(state, { pile: 'tableau', col: 1, index: 0 }, { pile: 'tableau', col: 1 })).toBe(
			false
		);
	});

	it('builds a foundation from Ace upward in the same suit', () => {
		const toFoundation: MoveTarget = { pile: 'foundation', col: 0 };
		const twoOfSpades = stateWith({
			foundations: [[card('A', 'spades')], [], [], []],
			tableau: [[], [card('2', 'spades')], [], [], [], [], [], []]
		});
		expect(canDrop(twoOfSpades, { pile: 'tableau', col: 1, index: 0 }, toFoundation)).toBe(true);
		expect(
			canDrop(
				stateWith({
					foundations: [[card('A', 'spades')], [], [], []],
					tableau: [[card('2', 'hearts')], [], [], [], [], [], [], []]
				}),
				{ pile: 'tableau', col: 0, index: 0 },
				toFoundation
			)
		).toBe(false);
		// A queen is not the next card after an ace.
		expect(canDrop(state, { pile: 'tableau', col: 0, index: 1 }, toFoundation)).toBe(false);
	});

	it('lands alternating runs on tableau within the supermove capacity', () => {
		const run: MoveSource = { pile: 'tableau', col: 0, index: 1 };
		const toEmpty: MoveTarget = { pile: 'tableau', col: 2 };

		const tight = stateWith({
			cells: [card('4', 'diamonds'), card('5', 'clubs'), card('6', 'hearts'), card('7', 'spades')],
			tableau: [
				[card('K', 'spades'), card('Q', 'hearts'), card('J', 'spades')],
				[card('10', 'clubs')],
				[],
				[card('2', 'hearts')],
				[card('3', 'spades')],
				[card('4', 'hearts')],
				[card('5', 'spades')],
				[card('6', 'hearts')]
			]
		});
		// No free cells and no other empty column → only one card may travel.
		expect(supermoveCapacity(tight, 2)).toBe(1);
		expect(canDrop(tight, run, toEmpty)).toBe(false);

		const roomy = stateWith({
			tableau: [
				[card('K', 'spades'), card('Q', 'hearts'), card('J', 'spades')],
				[card('10', 'clubs')],
				[],
				[],
				[],
				[],
				[],
				[]
			]
		});
		expect(canDrop(roomy, run, toEmpty)).toBe(true);
		// The full stack K-Q-J is a valid run too.
		expect(canDrop(roomy, { pile: 'tableau', col: 0, index: 0 }, toEmpty)).toBe(true);
		// A gap in the sequence can never move as a run.
		expect(
			canDrop(
				stateWith({
					tableau: [[card('Q', 'spades'), card('9', 'hearts')], [], [], [], [], [], [], []]
				}),
				{ pile: 'tableau', col: 0, index: 0 },
				toEmpty
			)
		).toBe(false);
	});
});

describe('freecell - applyMove', () => {
	it('moves a card to a free cell and records the move in history', () => {
		const start = stateWith({
			tableau: [[card('K', 'spades')], [], [], [], [], [], [], []]
		});

		const result = applyMove(
			start,
			{ pile: 'tableau', col: 0, index: 0 },
			{ pile: 'cell', col: 0 }
		);
		expect(result.ok).toBe(true);
		expect(result.state.cells[0]?.rank).toBe('K');
		expect(result.state.tableau[0]).toHaveLength(0);
		expect(result.state.moves).toBe(1);
		expect(canUndo(result.state)).toBe(true);
		expect(start.moves).toBe(0);
	});

	it('wins when the final card reaches a foundation', () => {
		const full = (suit: Suit, upTo: number): Card[] =>
			RANKS.slice(0, upTo).map((rank) => card(rank, suit));
		const almost = stateWith({
			foundations: [
				full('spades', 13),
				full('hearts', 13),
				full('diamonds', 13),
				full('clubs', 12)
			],
			tableau: [[card('K', 'clubs')], [], [], [], [], [], [], []]
		});

		const result = applyMove(
			almost,
			{ pile: 'tableau', col: 0, index: 0 },
			{
				pile: 'foundation',
				col: 3
			}
		);
		expect(result.ok).toBe(true);
		expect(foundationTotal(result.state)).toBe(52);
		expect(isWon(result.state)).toBe(true);
	});

	it('rejects an illegal move without touching the state', () => {
		const start = stateWith({
			tableau: [[card('7', 'spades')], [card('9', 'hearts')], [], [], [], [], [], []]
		});
		const result = applyMove(
			start,
			{ pile: 'tableau', col: 0, index: 0 },
			{
				pile: 'tableau',
				col: 1
			}
		);
		expect(result.ok).toBe(false);
		expect(result.state).toBe(start);
	});
});

describe('freecell - undo and autoFoundation', () => {
	it('restores the previous state and drops the history entry', () => {
		const start = stateWith({
			tableau: [[card('K', 'spades')], [], [], [], [], [], [], []]
		});
		const moved = applyMove(
			start,
			{ pile: 'tableau', col: 0, index: 0 },
			{
				pile: 'cell',
				col: 0
			}
		).state;

		const restored = undo(moved);
		expect(restored.moves).toBe(0);
		expect(restored.cells[0]).toBeNull();
		expect(restored.tableau[0]).toHaveLength(1);
		expect(canUndo(restored)).toBe(false);
		expect(undo(restored)).toBe(restored);
	});

	it('auto-sends a card to a fitting foundation', () => {
		const state = stateWith({
			foundations: [[card('A', 'spades')], [], [], []],
			tableau: [[card('2', 'spades')], [], [], [], [], [], [], []]
		});
		const result = autoFoundation(state, { pile: 'tableau', col: 0, index: 0 });
		expect(result.ok).toBe(true);
		expect(result.state.foundations[0].map((c) => c.rank)).toEqual(['A', '2']);
	});

	it('reports failure when no foundation accepts the card', () => {
		const state = stateWith({
			tableau: [[card('K', 'hearts')], [], [], [], [], [], [], []]
		});
		const result = autoFoundation(state, { pile: 'tableau', col: 0, index: 0 });
		expect(result.ok).toBe(false);
		expect(result.state).toBe(state);
	});
});
