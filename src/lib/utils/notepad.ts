export const NOTEPAD_STORAGE_KEY = 'ridwan-os-notepad';

export interface NotepadNote {
	text: string;
	savedAt: string | null;
}

export function emptyNote(): NotepadNote {
	return { text: '', savedAt: null };
}

export function sanitizeNote(input: unknown): NotepadNote {
	if (!input || typeof input !== 'object') return emptyNote();
	const record = input as Partial<NotepadNote>;
	const text = typeof record.text === 'string' ? record.text : '';
	const savedAt = typeof record.savedAt === 'string' ? record.savedAt : null;
	return { text, savedAt };
}

export function wordCount(text: string): number {
	return text.trim() ? text.trim().split(/\s+/).length : 0;
}

export function charCount(text: string): number {
	return text.length;
}

/** Classic Notepad-style caption: the first non-empty line, otherwise "Untitled". */
export function noteTitle(text: string): string {
	const firstLine = text
		.split(/\r?\n/)
		.map((line) => line.trim())
		.find((line) => line.length > 0);
	if (!firstLine) return 'Untitled';
	return firstLine.length > 32 ? `${firstLine.slice(0, 32)}…` : firstLine;
}
