import type { IconName } from '#lib/components/ui/icons';

export type GameId =
	'minesweeper' | 'solitaire' | 'freecell' | 'pinball' | 'snake' | 'tetris' | 'breakout';

/** A concrete mode/level. High scores are stored per key. */
export type ScoreKey =
	| 'minesweeper:beginner'
	| 'minesweeper:intermediate'
	| 'minesweeper:expert'
	| 'solitaire:draw1'
	| 'solitaire:draw3'
	| 'freecell:classic'
	| 'pinball:classic'
	| 'snake:classic'
	| 'snake:wrap'
	| 'tetris:classic'
	| 'breakout:classic';

export interface GameVariant {
	/** Mode/level id understood by the game component. */
	id: string;
	label: string;
	scoreKey: ScoreKey;
}

export interface GameMeta {
	id: GameId;
	title: string;
	icon: IconName;
	description: string;
	/** Short control hint shown in the help panel. */
	controls: string;
	/** How the high score is phrased in the UI. */
	scoreLabel: string;
	/** Whether a bigger or a smaller number wins. */
	scoreMode: 'high' | 'low';
	variants: GameVariant[];
}

export const games: GameMeta[] = [
	{
		id: 'minesweeper',
		title: 'Minesweeper',
		icon: 'mine',
		description: 'Clear the field without hitting a mine. Right-click or long-press to flag.',
		controls: 'Click/tap to reveal, right-click or long-press to flag. Click a number to chord.',
		scoreLabel: 'Best time',
		scoreMode: 'low',
		variants: [
			{ id: 'beginner', label: 'Beginner', scoreKey: 'minesweeper:beginner' },
			{ id: 'intermediate', label: 'Intermediate', scoreKey: 'minesweeper:intermediate' },
			{ id: 'expert', label: 'Expert', scoreKey: 'minesweeper:expert' }
		]
	},
	{
		id: 'solitaire',
		title: 'Solitaire',
		icon: 'cards',
		description: 'Classic Klondike. Move all 52 cards to the four foundations.',
		controls:
			'Click or drag cards. Double-click a card to send it to a foundation. Use Hint for a suggested move; choose Draw 1 or Draw 3. Undos reduce the final score.',
		scoreLabel: 'Best score',
		scoreMode: 'high',
		variants: [
			{ id: 'draw1', label: 'Draw 1', scoreKey: 'solitaire:draw1' },
			{ id: 'draw3', label: 'Draw 3', scoreKey: 'solitaire:draw3' }
		]
	},
	{
		id: 'freecell',
		title: 'FreeCell',
		icon: 'freecell',
		description: 'Open dealing. Plan every move to clear all 52 cards into four foundations.',
		controls:
			'Click or drag cards. Double-click a card to send it to a foundation. Each free cell holds one card; empty columns accept any run.',
		scoreLabel: 'Fewest moves',
		scoreMode: 'low',
		variants: [{ id: 'classic', label: 'Classic', scoreKey: 'freecell:classic' }]
	},
	{
		id: 'pinball',
		title: 'Pinball',
		icon: 'pinball',
		description:
			'Charge the plunger, work the flippers, and chain bumper, slingshot, and target hits.',
		controls:
			'Left/Right arrows or A/D for flippers. Hold Space or the Launch button to charge the plunger, then release. Chain hits for a multiplier and clear the drop target bank for a bonus.',
		scoreLabel: 'High score',
		scoreMode: 'high',
		variants: [{ id: 'classic', label: 'Classic', scoreKey: 'pinball:classic' }]
	},
	{
		id: 'snake',
		title: 'Nibbles',
		icon: 'snake',
		description: 'Eat the apples, grow longer, and avoid biting your own tail.',
		controls:
			'Arrow keys or WASD to steer — you cannot reverse. On touch, swipe across the board or use the on-screen pad.',
		scoreLabel: 'High score',
		scoreMode: 'high',
		variants: [
			{ id: 'classic', label: 'Classic', scoreKey: 'snake:classic' },
			{ id: 'wrap', label: 'Wrap', scoreKey: 'snake:wrap' }
		]
	},
	{
		id: 'tetris',
		title: 'Tetris',
		icon: 'tetris',
		description: 'Fit the falling shapes, clear lines, and survive as long as you can.',
		controls:
			'Left/Right or A/D to move, Down or S to soft drop, Up or W to rotate, Space for hard drop, P to pause. On touch, use the pad under the board.',
		scoreLabel: 'High score',
		scoreMode: 'high',
		variants: [{ id: 'classic', label: 'Classic', scoreKey: 'tetris:classic' }]
	},
	{
		id: 'breakout',
		title: 'Breakout',
		icon: 'breakout',
		description: 'Smash the brick wall before you run out of balls.',
		controls:
			'Left/Right or A/D to slide the paddle, drag it on touch, tap to serve. Keep the ball above the bottom edge.',
		scoreLabel: 'High score',
		scoreMode: 'high',
		variants: [{ id: 'classic', label: 'Classic', scoreKey: 'breakout:classic' }]
	}
];

export function defaultVariant(game: GameMeta): GameVariant {
	return game.variants[0];
}
