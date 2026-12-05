import { describe, expect, it, vi } from 'vitest';
import {
	fetchPlaylistDurations,
	parseDurationText,
	parsePlaylistDurations,
	parsePlaylistFeed,
	playlistFeedUrl,
	playlistPageUrl
} from './youtubePlaylist';

const FEED = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/" xmlns="http://www.w3.org/2005/Atom">
 <entry>
  <yt:videoId>goAU0lY64Qk</yt:videoId>
  <title>The Backrooms &#39;89 &amp; The Dark Water</title>
  <author><name>VAPORAMA VISION</name><uri>https://www.youtube.com/channel/UC</uri></author>
  <media:group><media:title>ignored media title</media:title></media:group>
 </entry>
 <entry>
  <yt:videoId>LpU_iHQLtpg</yt:videoId>
  <title></title>
  <author><name>VAPORAMA VISION</name></author>
 </entry>
 <entry>
  <yt:videoId>goAU0lY64Qk</yt:videoId>
  <title>Duplicate should be skipped</title>
  <author><name>Someone</name></author>
 </entry>
 <entry>
  <yt:videoId>short</yt:videoId>
  <title>Invalid id</title>
  <author><name>Someone</name></author>
 </entry>
</feed>`;

describe('youtubePlaylist - parsePlaylistFeed', () => {
	it('maps entries to videos in playlist order', () => {
		const videos = parsePlaylistFeed(FEED);

		expect(videos).toHaveLength(2);
		expect(videos[0]).toEqual({
			videoId: 'goAU0lY64Qk',
			title: "The Backrooms '89 & The Dark Water",
			channel: 'VAPORAMA VISION',
			durationMs: 0
		});
		expect(videos[1]).toMatchObject({
			videoId: 'LpU_iHQLtpg',
			title: 'Untitled video',
			channel: 'VAPORAMA VISION'
		});
	});

	it('returns an empty list when there are no entries', () => {
		expect(parsePlaylistFeed('<feed></feed>')).toEqual([]);
	});
});

describe('youtubePlaylist - playlistFeedUrl', () => {
	it('points at the public playlist feed', () => {
		expect(playlistFeedUrl('PLN51GbIlXfdU')).toBe(
			'https://www.youtube.com/feeds/videos.xml?playlist_id=PLN51GbIlXfdU'
		);
	});
});

describe('youtubePlaylist - playlistPageUrl', () => {
	it('points at the public playlist page', () => {
		expect(playlistPageUrl('PLN51GbIlXfdU')).toBe(
			'https://www.youtube.com/playlist?list=PLN51GbIlXfdU'
		);
	});
});

describe('youtubePlaylist - parseDurationText', () => {
	it('parses minutes and seconds', () => {
		expect(parseDurationText('10:27')).toBe(627000);
		expect(parseDurationText('0:05')).toBe(5000);
	});

	it('parses hours, minutes and seconds', () => {
		expect(parseDurationText('1:02:03')).toBe(3723000);
	});

	it('returns zero for labels that are not durations', () => {
		expect(parseDurationText('LIVE')).toBe(0);
		expect(parseDurationText('')).toBe(0);
		expect(parseDurationText('1:2:3:4')).toBe(0);
		expect(parseDurationText('abc')).toBe(0);
	});
});

describe('youtubePlaylist - parsePlaylistDurations', () => {
	const PAGE = `<html><body><script>
var ytInitialData = ${JSON.stringify({
		contents: {
			sectionListRenderer: {
				contents: [
					{
						itemSectionRenderer: {
							contents: [
								{
									lockupViewModel: {
										contentId: 'goAU0lY64Qk',
										contentImage: {
											thumbnailViewModel: {
												overlays: [
													{
														thumbnailBottomOverlayViewModel: {
															badges: [{ thumbnailBadgeViewModel: { text: '10:27' } }]
														}
													}
												]
											}
										}
									}
								},
								{
									lockupViewModel: {
										contentId: 'LpU_iHQLtpg',
										contentImage: {
											thumbnailViewModel: {
												overlays: [
													{
														thumbnailBottomOverlayViewModel: {
															badges: [{ thumbnailBadgeViewModel: { text: '1:02:03' } }]
														}
													}
												]
											}
										}
									}
								},
								{
									lockupViewModel: {
										contentId: 'invalid-id',
										contentImage: {
											thumbnailViewModel: {
												overlays: [
													{
														thumbnailBottomOverlayViewModel: {
															badges: [{ thumbnailBadgeViewModel: { text: '5:00' } }]
														}
													}
												]
											}
										}
									}
								}
							]
						}
					}
				]
			}
		}
	})};
</script></body></html>`;

	it('reads durations keyed by video id', () => {
		const durations = parsePlaylistDurations(PAGE);

		expect(durations.size).toBe(2);
		expect(durations.get('goAU0lY64Qk')).toBe(627000);
		expect(durations.get('LpU_iHQLtpg')).toBe(3723000);
	});

	it('returns an empty map when the page has no usable data', () => {
		expect(parsePlaylistDurations('<html><body>no data</body></html>').size).toBe(0);
		expect(parsePlaylistDurations('<script>var ytInitialData = {broken;</script>').size).toBe(0);
	});
});

describe('youtubePlaylist - fetchPlaylistDurations', () => {
	const PAGE =
		'<script>var ytInitialData = {"a":{"lockupViewModel":{"contentId":"goAU0lY64Qk","contentImage":{"thumbnailViewModel":{"overlays":[{"thumbnailBottomOverlayViewModel":{"badges":[{"thumbnailBadgeViewModel":{"text":"10:27"}}]}}]}}}}};</script>';

	it('requests the playlist page and parses durations', async () => {
		const fetchMock = vi.fn(
			() => new Response(PAGE, { status: 200, headers: { 'content-type': 'text/html' } })
		);

		const durations = await fetchPlaylistDurations(
			'PLN51GbIlXfdU',
			fetchMock as unknown as typeof fetch
		);

		expect(fetchMock).toHaveBeenCalledWith(
			'https://www.youtube.com/playlist?list=PLN51GbIlXfdU',
			expect.anything()
		);
		expect(durations.get('goAU0lY64Qk')).toBe(627000);
	});

	it('throws when the playlist page cannot be read', async () => {
		const fetchMock = vi.fn(() => new Response('nope', { status: 503 }));

		await expect(
			fetchPlaylistDurations('PLN51GbIlXfdU', fetchMock as unknown as typeof fetch)
		).rejects.toThrow('503');
	});
});
