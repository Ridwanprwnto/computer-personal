import type { VideoItem } from '#lib/data/videos';

/**
 * Public, keyless YouTube playlist feed. It returns the playlist entries in
 * playlist order (up to the 15 most recent videos) and never personalises the
 * viewer, because the request is made by our server, not the browser.
 */
const FEED_URL = 'https://www.youtube.com/feeds/videos.xml';

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

const NAMED_ENTITIES: Record<string, string> = {
	amp: '&',
	lt: '<',
	gt: '>',
	quot: '"',
	apos: "'"
};

function decodeEntities(value: string): string {
	return value.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (match, entity: string) => {
		if (entity.startsWith('#')) {
			const hexadecimal = entity[1] === 'x' || entity[1] === 'X';
			const code = Number.parseInt(
				hexadecimal ? entity.slice(2) : entity.slice(1),
				hexadecimal ? 16 : 10
			);
			if (!Number.isFinite(code)) return match;
			try {
				return String.fromCodePoint(code);
			} catch {
				return match;
			}
		}
		return NAMED_ENTITIES[entity.toLowerCase()] ?? match;
	});
}

function readTag(fragment: string, tag: string): string | null {
	const match = fragment.match(new RegExp(`<${tag}>([\\s\\S]*?)<\\/${tag}>`));
	if (!match) return null;
	const value = decodeEntities(match[1]).trim();
	return value.length > 0 ? value : null;
}

/** Turns a YouTube playlist Atom feed into the app's video list shape. */
export function parsePlaylistFeed(xml: string): VideoItem[] {
	const items: VideoItem[] = [];
	const seen = new Set<string>();

	for (const match of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
		const entry = match[1];
		const videoId = readTag(entry, 'yt:videoId');
		if (!videoId || !VIDEO_ID.test(videoId) || seen.has(videoId)) continue;

		const author = readTag(entry, 'author');
		const channel = author ? (readTag(author, 'name') ?? 'YouTube') : 'YouTube';
		const title = readTag(entry, 'title') ?? readTag(entry, 'media:title') ?? 'Untitled video';

		seen.add(videoId);
		items.push({
			videoId,
			title,
			channel,
			// The feed does not expose durations; the player fills them in.
			durationMs: 0
		});
	}

	return items;
}

export function playlistFeedUrl(playlistId: string): string {
	return `${FEED_URL}?playlist_id=${encodeURIComponent(playlistId)}`;
}

/** Public playlist page. Unlike the Atom feed, it exposes each video's duration. */
export function playlistPageUrl(playlistId: string): string {
	return `https://www.youtube.com/playlist?list=${encodeURIComponent(playlistId)}`;
}

/** Turns a badge such as `10:27` or `1:02:03` into milliseconds. */
export function parseDurationText(text: string): number {
	const parts = text
		.replace(/\u00a0/g, ' ')
		.trim()
		.split(':');
	if (parts.length < 2 || parts.length > 3) return 0;

	let seconds = 0;
	for (const part of parts) {
		if (!/^\d+$/.test(part)) return 0;
		seconds = seconds * 60 + Number(part);
	}

	return seconds * 1000;
}

/** Reads the embedded `ytInitialData` JSON object out of a YouTube page. */
function extractInitialData(html: string): unknown {
	const assignment = html.search(/(?:ytInitialData|["']ytInitialData["'])\s*\]?\s*=\s*\{/);
	if (assignment === -1) return null;

	const start = html.indexOf('{', assignment);
	if (start === -1) return null;

	let depth = 0;
	let inString = false;
	let escaped = false;

	for (let i = start; i < html.length; i += 1) {
		const char = html[i];
		if (inString) {
			if (escaped) escaped = false;
			else if (char === '\\') escaped = true;
			else if (char === '"') inString = false;
			continue;
		}

		if (char === '"') inString = true;
		else if (char === '{') depth += 1;
		else if (char === '}') {
			depth -= 1;
			if (depth === 0) {
				try {
					return JSON.parse(html.slice(start, i + 1));
				} catch {
					return null;
				}
			}
		}
	}

	return null;
}

function findDurationBadge(node: unknown): string | null {
	if (!node || typeof node !== 'object') return null;

	if (Array.isArray(node)) {
		for (const entry of node) {
			const found = findDurationBadge(entry);
			if (found) return found;
		}
		return null;
	}

	const record = node as Record<string, unknown>;
	const badge = record.thumbnailBadgeViewModel as { text?: unknown } | undefined;
	if (badge && typeof badge.text === 'string') return badge.text;

	for (const value of Object.values(record)) {
		const found = findDurationBadge(value);
		if (found) return found;
	}

	return null;
}

function collectDurations(node: unknown, durations: Map<string, number>): void {
	if (!node || typeof node !== 'object') return;

	if (Array.isArray(node)) {
		for (const entry of node) collectDurations(entry, durations);
		return;
	}

	const record = node as Record<string, unknown>;

	const lockup = record.lockupViewModel as Record<string, unknown> | undefined;
	if (lockup) {
		const id = lockup.contentId;
		if (typeof id === 'string' && VIDEO_ID.test(id)) {
			const text = findDurationBadge(lockup);
			const ms = text ? parseDurationText(text) : 0;
			if (ms > 0) durations.set(id, ms);
		}
	}

	// Older playlist layouts used playlistVideoRenderer with a lengthText label.
	const legacy = record.playlistVideoRenderer as Record<string, unknown> | undefined;
	if (legacy) {
		const id = legacy.videoId;
		if (typeof id === 'string' && VIDEO_ID.test(id)) {
			const lengthText = legacy.lengthText as { simpleText?: unknown } | undefined;
			const text = typeof lengthText?.simpleText === 'string' ? lengthText.simpleText : null;
			const ms = text ? parseDurationText(text) : 0;
			if (ms > 0) durations.set(id, ms);
		}
	}

	for (const value of Object.values(record)) collectDurations(value, durations);
}

/**
 * Extracts video durations from the playlist page HTML. Returns an empty map
 * when the page cannot be read or parsed, so callers can keep the feed as-is.
 */
export function parsePlaylistDurations(html: string): Map<string, number> {
	const durations = new Map<string, number>();
	const data = extractInitialData(html);
	if (data) collectDurations(data, durations);
	return durations;
}

export async function fetchPlaylistVideos(
	playlistId: string,
	fetchFn: typeof fetch = fetch
): Promise<VideoItem[]> {
	const response = await fetchFn(playlistFeedUrl(playlistId), {
		headers: { accept: 'application/atom+xml, application/xml, text/xml' }
	});

	if (!response.ok) {
		throw new Error(`YouTube playlist feed responded with ${response.status}.`);
	}

	const items = parsePlaylistFeed(await response.text());
	if (items.length === 0) {
		throw new Error('YouTube playlist feed returned no videos.');
	}

	return items;
}

/**
 * Reads durations from the public playlist page. Throws when the page cannot
 * be fetched; callers treat that as "no durations known" rather than an error.
 */
export async function fetchPlaylistDurations(
	playlistId: string,
	fetchFn: typeof fetch = fetch
): Promise<Map<string, number>> {
	const response = await fetchFn(playlistPageUrl(playlistId), {
		headers: {
			accept: 'text/html,application/xhtml+xml',
			'accept-language': 'en-US,en;q=0.9'
		}
	});

	if (!response.ok) {
		throw new Error(`YouTube playlist page responded with ${response.status}.`);
	}

	return parsePlaylistDurations(await response.text());
}
