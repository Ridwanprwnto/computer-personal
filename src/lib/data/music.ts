export interface MusicTrack {
	title: string;
	artist: string;
	durationMs?: number;
	permalinkUrl?: string;
}

export interface MusicConfig {
	/** SoundCloud playlist permalink loaded by the embedded widget. */
	playlistUrl: string;
	/**
	 * Shown when the widget cannot return the playlist sounds
	 * (SoundCloud occasionally truncates getSounds() on some playlists).
	 */
	fallbackTracks: MusicTrack[];
}

export const musicConfig: MusicConfig = {
	// Replace with your own playlist, e.g. https://soundcloud.com/your-name/sets/your-playlist
	playlistUrl: 'https://soundcloud.com/user-917279192/sets/personal-computer',
	fallbackTracks: [
		{
			title: 'Setel playlist SoundCloud Anda di src/lib/data/music.ts',
			artist: 'Ridwan OS 95'
		}
	]
};

export { formatTime } from '#lib/utils/time';
