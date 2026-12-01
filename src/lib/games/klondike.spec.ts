import { describe, expect, it } from 'vitest';
import {
	applyMove,
	autoComplete,
	autoFoundation,
	canAutoComplete,
	canDrop,
	canDropOnFoundation,
	canDropOnTableau,
	canSelectRun,
	computeScore,
	createDeal,
	createDealFromSeed,
	drawStock,
	findHints,
	foundationTotal,
	isWon,
	isRed,
	RANKS,
	UNDO_PENALTY,
	type Card,
	type KlondikeState
} from './klondike';

/** Deterministic 0..1 generator (mulberry32-style LCG) for reproducible deals. */
function seededRng(seed: number): () => number {
	let value = seed >>> 0;
	return () => {
		value = (value + 0x6d2b79f5) >>> 0;
		let t = value;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

function card(suit: Card['suit'], rank: Card['rank'], faceUp = true): Card {
	return { suit, rank, faceUp };
}

function totalCards(state: KlondikeState): number {
	return (
		state.stock.length +
		state.waste.length +
		foundationTotal(state) +
		state.tableau.reduce((sum, pile) => sum + pile.length, 0)
	);
}

describe('klondike', () => {
	it('deals 52 cards with 24 in stock and one face-up card per tableau column', () => {
		const state = createDeal(seededRng(42));

		expect(totalCards(state)).toBe(52);
		expect(state.stock).toHaveLength(24);
		expect(state.waste).toHaveLength(0);
		expect(state.foundations.every((pile) => pile.length === 0)).toBe(true);
		expect(state.tableau).toHaveLength(7);
		expect(state.tableau.map((pile) => pile.length)).toEqual([1, 2, 3, 4, 5, 6, 7]);
		for (const pile of state.tableau) {
			expect(pile[pile.length - 1].faceUp).toBe(true);
			expect(pile.slice(0, -1).every((c) => !c.faceUp)).toBe(true);
		}
		expect(state.moves).toBe(0);
	});

	it('accepts Kings on empty tableau columns and alternating descending runs', () => {
		expect(canDropOnTableau(card('spades', 'K'), undefined)).toBe(true);
		expect(canDropOnTableau(card('hearts', 'K'), undefined)).toBe(true);
		expect(canDropOnTableau(card('spades', 'Q'), card('hearts', 'K'))).toBe(true);
		expect(canDropOnTableau(card('spades', 'Q'), card('clubs', 'K'))).toBe(false);
		expect(canDropOnTableau(card('spades', 'K'), card('hearts', 'Q'))).toBe(false);
		expect(canDropOnTableau(card('spades', 'A'), card('hearts', '2'))).toBe(true);
		expect(canDropOnTableau(card('spades', 'Q'), card('hearts', 'K', false))).toBe(false);
		expect(canDropOnTableau(card('spades', '2'), undefined)).toBe(false);
	});

	it('accepts only Aces on empty foundations and same-suit ascending runs', () => {
		expect(canDropOnFoundation(card('hearts', 'A'), [])).toBe(true);
		expect(canDropOnFoundation(card('hearts', '2'), [])).toBe(false);
		expect(canDropOnFoundation(card('hearts', '2'), [card('hearts', 'A')])).toBe(true);
		expect(canDropOnFoundation(card('spades', '2'), [card('hearts', 'A')])).toBe(false);
		expect(canDropOnFoundation(card('hearts', '3'), [card('hearts', 'A')])).toBe(false);
	});

	it('validates movable tableau runs as face-up alternating sequences', () => {
		const pile = [
			card('spades', 'K', false),
			card('hearts', 'Q'),
			card('spades', 'J'),
			card('hearts', '10')
		];

		expect(canSelectRun(pile, 1)).toBe(true);
		expect(canSelectRun(pile, 2)).toBe(true);
		expect(canSelectRun(pile, 0)).toBe(false);
		expect(canSelectRun(pile, 4)).toBe(false);
		expect(canSelectRun([card('spades', 'Q'), card('hearts', 'J')], 0)).toBe(true);
		expect(canSelectRun([card('spades', 'Q'), card('spades', 'J')], 0)).toBe(false);
	});

	it('draws one stock card face-up into the waste', () => {
		const state = createDeal(seededRng(7));
		const next = drawStock(state);

		expect(next.stock).toHaveLength(state.stock.length - 1);
		expect(next.waste).toHaveLength(1);
		expect(next.waste[0].faceUp).toBe(true);
		expect(next.moves).toBe(1);
		expect(state.stock).toHaveLength(24);
	});

	it('recycles the waste into the stock face-down when the stock runs dry', () => {
		let state = createDeal(seededRng(7));
		while (state.stock.length > 0) state = drawStock(state);
		expect(state.waste).toHaveLength(24);

		const next = drawStock(state);
		expect(next.stock).toHaveLength(24);
		expect(next.waste).toHaveLength(0);
		expect(next.recycles).toBe(1);
		expect(next.stock.every((c) => !c.faceUp)).toBe(true);
		expect(next.stock[0].rank).toBe(state.waste[23].rank);
	});

	it('returns the same state when both stock and waste are empty', () => {
		const state: KlondikeState = {
			stock: [],
			waste: [],
			foundations: [[], [], [], []],
			tableau: [[], [], [], [], [], [], []],
			moves: 0,
			flips: 0,
			recycles: 0,
			undos: 0
		};

		expect(drawStock(state)).toBe(state);
	});

	it('moves a waste Ace onto a foundation and increments the move count', () => {
		let state = createDeal(seededRng(3));
		state = drawStock(state);
		state = { ...state, waste: [card('spades', 'A')] };

		const result = applyMove(
			state,
			{ pile: 'waste', col: 0, index: -1 },
			{ pile: 'foundation', col: 0 }
		);

		expect(result.ok).toBe(true);
		expect(result.state.foundations[0]).toHaveLength(1);
		expect(result.state.waste).toHaveLength(0);
		expect(result.state.moves).toBe(2);
	});

	it('moves a tableau card onto a valid target column and flips the exposed card', () => {
		const state = createDeal(seededRng(11));
		const source = state.tableau[6];
		const moved = source[source.length - 1];

		// Target column: empty when the moved card is a King, otherwise one rank
		// higher in the opposite colour so the drop is legal.
		let targetPile: Card[];
		if (moved.rank === 'K') {
			targetPile = [];
		} else {
			const higherRank = RANKS[RANKS.indexOf(moved.rank) + 1];
			targetPile = [card(isRed(moved.suit) ? 'spades' : 'hearts', higherRank)];
		}

		const next: KlondikeState = {
			...state,
			tableau: state.tableau.map((pile, i) => (i === 0 ? targetPile : pile))
		};

		const result = applyMove(
			next,
			{ pile: 'tableau', col: 6, index: 6 },
			{ pile: 'tableau', col: 0 }
		);

		expect(result.ok).toBe(true);
		expect(result.state.tableau[6]).toHaveLength(6);
		expect(result.state.tableau[0]).toHaveLength(targetPile.length + 1);
		expect(result.state.tableau[6][5].faceUp).toBe(true);
		expect(result.state.flips).toBe(1);
		expect(next.tableau[6]).toHaveLength(7);
	});

	it('rejects invalid moves without mutating the original state', () => {
		const state = createDeal(seededRng(5));
		const result = applyMove(
			state,
			{ pile: 'tableau', col: 0, index: 0 },
			{ pile: 'foundation', col: 0 }
		);

		expect(result.ok).toBe(false);
		expect(result.state).toBe(state);
	});

	it('canDrop validates without cloning or mutating', () => {
		const state = createDeal(seededRng(9));
		const before = JSON.stringify(state);

		expect(canDrop(state, { pile: 'tableau', col: 6, index: 6 }, { pile: 'tableau', col: 6 })).toBe(
			false
		);
		expect(JSON.stringify(state)).toBe(before);
	});

	it('autoFoundation sends a single Ace to an empty foundation', () => {
		let state = createDeal(seededRng(3));
		state = drawStock(state);
		if (state.waste[0].rank !== 'A') {
			state = { ...state, waste: [card('spades', 'A')] };
		}

		const result = autoFoundation(state, { pile: 'waste', col: 0, index: -1 });
		expect(result.ok).toBe(true);
		expect(result.state.foundations.some((pile) => pile.length === 1)).toBe(true);
	});

	it('scores foundation cards, flips and recycles; win at 52', () => {
		const state = createDeal(seededRng(1));
		expect(computeScore(state)).toBe(0);
		expect(isWon(state)).toBe(false);

		const won: KlondikeState = {
			...state,
			foundations: [
				[
					card('spades', 'A'),
					card('spades', '2'),
					card('spades', '3'),
					card('spades', '4'),
					card('spades', '5'),
					card('spades', '6'),
					card('spades', '7'),
					card('spades', '8'),
					card('spades', '9'),
					card('spades', '10'),
					card('spades', 'J'),
					card('spades', 'Q'),
					card('spades', 'K')
				],
				[
					card('hearts', 'A'),
					card('hearts', '2'),
					card('hearts', '3'),
					card('hearts', '4'),
					card('hearts', '5'),
					card('hearts', '6'),
					card('hearts', '7'),
					card('hearts', '8'),
					card('hearts', '9'),
					card('hearts', '10'),
					card('hearts', 'J'),
					card('hearts', 'Q'),
					card('hearts', 'K')
				],
				[
					card('diamonds', 'A'),
					card('diamonds', '2'),
					card('diamonds', '3'),
					card('diamonds', '4'),
					card('diamonds', '5'),
					card('diamonds', '6'),
					card('diamonds', '7'),
					card('diamonds', '8'),
					card('diamonds', '9'),
					card('diamonds', '10'),
					card('diamonds', 'J'),
					card('diamonds', 'Q'),
					card('diamonds', 'K')
				],
				[
					card('clubs', 'A'),
					card('clubs', '2'),
					card('clubs', '3'),
					card('clubs', '4'),
					card('clubs', '5'),
					card('clubs', '6'),
					card('clubs', '7'),
					card('clubs', '8'),
					card('clubs', '9'),
					card('clubs', '10'),
					card('clubs', 'J'),
					card('clubs', 'Q'),
					card('clubs', 'K')
				]
			],
			flips: 2,
			recycles: 1,
			undos: 0
		};

		expect(isWon(won)).toBe(true);
		expect(computeScore(won)).toBe(52 * 10 + 2 * 5 - 1 * 2);
	});

	it('auto-completes a fully exposed tableau', () => {
		const pile: Card[] = [
			card('spades', 'K'),
			card('spades', 'Q'),
			card('spades', 'J'),
			card('spades', '10'),
			card('spades', '9'),
			card('spades', '8'),
			card('spades', '7'),
			card('spades', '6'),
			card('spades', '5'),
			card('spades', '4'),
			card('spades', '3'),
			card('spades', '2'),
			card('spades', 'A')
		];
		const state: KlondikeState = {
			stock: [],
			waste: [],
			foundations: [[], [], [], []],
			tableau: [pile, [], [], [], [], [], []],
			moves: 0,
			flips: 0,
			recycles: 0,
			undos: 0
		};

		expect(canAutoComplete(state)).toBe(true);

		const result = autoComplete(state);
		expect(result.ok).toBe(true);
		expect(result.state.tableau[0]).toHaveLength(0);
		expect(foundationTotal(result.state)).toBe(13);
	});

	it('does not offer auto-complete while face-down cards remain', () => {
		const deal = createDeal(seededRng(1));

		expect(canAutoComplete(deal)).toBe(false);
	});

	it('draws three cards in draw-3 mode and recycles without drawing immediately', () => {
		let state = createDeal(seededRng(7));
		state = drawStock(state, 3);

		expect(state.stock).toHaveLength(21);
		expect(state.waste).toHaveLength(3);
		expect(state.moves).toBe(1);

		while (state.stock.length > 0) state = drawStock(state, 3);
		expect(state.stock).toHaveLength(0);
		expect(state.waste).toHaveLength(24);

		const recycled = drawStock(state, 3);
		expect(recycled.stock).toHaveLength(24);
		expect(recycled.waste).toHaveLength(0);
		expect(recycled.recycles).toBe(1);
	});

	it('creates reproducible deals from a seed', () => {
		expect(createDealFromSeed(12345)).toEqual(createDealFromSeed(12345));
		expect(createDealFromSeed(12345)).not.toEqual(createDealFromSeed(54321));
	});

	it('suggests foundation moves first', () => {
		const state: KlondikeState = {
			stock: [],
			waste: [card('spades', 'A')],
			foundations: [[], [], [], []],
			tableau: [[], [], [], [], [], [], []],
			moves: 0,
			flips: 0,
			recycles: 0,
			undos: 0
		};

		const hints = findHints(state);
		expect(hints[0]).toMatchObject({
			source: { pile: 'waste', col: 0, index: -1 },
			target: { pile: 'foundation', col: 0 }
		});
		expect(hints[0].label).toContain('A of spades');
	});

	it('prefers tableau moves that expose a face-down card', () => {
		const state: KlondikeState = {
			stock: [],
			waste: [],
			foundations: [[], [], [], []],
			tableau: [
				[card('spades', 'K', false), card('hearts', 'Q')],
				[card('clubs', 'K')],
				[],
				[],
				[],
				[],
				[]
			],
			moves: 0,
			flips: 0,
			recycles: 0,
			undos: 0
		};

		const hints = findHints(state);
		expect(hints[0]).toMatchObject({
			source: { pile: 'tableau', col: 0, index: 1 },
			target: { pile: 'tableau', col: 1 }
		});
	});

	it('reports no hints when no legal card move exists', () => {
		const state: KlondikeState = {
			stock: [],
			waste: [],
			foundations: [[], [], [], []],
			tableau: [[card('spades', 'K')], [], [], [], [], [], []],
			moves: 0,
			flips: 0,
			recycles: 0,
			undos: 0
		};

		expect(findHints(state)).toEqual([]);
	});

	it('penalises undo use when computing the score', () => {
		const state = createDeal(seededRng(1));
		const scored: KlondikeState = {
			...state,
			foundations: [[card('spades', 'A')], [], [], []],
			flips: 2,
			recycles: 1,
			undos: 2
		};

		expect(computeScore(scored)).toBe(10 + 10 - 2 - 2 * UNDO_PENALTY);
		expect(computeScore({ ...scored, undos: 100 })).toBe(0);
	});
});
