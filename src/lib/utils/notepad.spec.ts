import { describe, expect, it } from 'vitest';
import { charCount, emptyNote, noteTitle, sanitizeNote, wordCount } from './notepad';

describe('notepad', () => {
	it('sanitizes malformed notes', () => {
		expect(sanitizeNote(null)).toEqual(emptyNote());
		expect(sanitizeNote('nope')).toEqual(emptyNote());
		expect(sanitizeNote({ text: 5, savedAt: 9 })).toEqual(emptyNote());
	});

	it('keeps valid notes', () => {
		expect(sanitizeNote({ text: 'hello', savedAt: '2026-01-01T00:00:00.000Z' })).toEqual({
			text: 'hello',
			savedAt: '2026-01-01T00:00:00.000Z'
		});
	});

	it('counts words and characters', () => {
		expect(wordCount('')).toBe(0);
		expect(wordCount('   ')).toBe(0);
		expect(wordCount('hello world again')).toBe(3);
		expect(charCount('hello')).toBe(5);
	});

	it('derives a caption from the first non-empty line', () => {
		expect(noteTitle('')).toBe('Untitled');
		expect(noteTitle('\n\n  Shopping list  \nmore')).toBe('Shopping list');
		expect(noteTitle('x'.repeat(50)).endsWith('…')).toBe(true);
	});
});
