import type { IconName } from '#lib/components/ui/icons';

export type GameId = 'minesweeper' | 'solitaire' | 'pinball';

/** A concrete mode/level. High scores are stored per key. */
export type ScoreKey =
	| 'minesweeper:beginner'
	| 'minesweeper:intermediate'
	| 'minesweeper:expert'
	| 'solitaire:draw1'
	| 'solitaire:draw3'
	| 'pinball:classic';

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
	}
];

export function defaultVariant(game: GameMeta): GameVariant {
	return game.variants[0];
}
