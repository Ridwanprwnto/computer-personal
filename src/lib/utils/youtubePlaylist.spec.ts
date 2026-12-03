import { describe, expect, it } from 'vitest';
import { parsePlaylistFeed, playlistFeedUrl } from './youtubePlaylist';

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
