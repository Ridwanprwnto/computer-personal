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
