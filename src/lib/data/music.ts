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

export function formatTime(ms: number): string {
	if (!Number.isFinite(ms) || ms <= 0) return '0:00';
	const totalSeconds = Math.floor(ms / 1000);
	const minutes = Math.floor(totalSeconds / 60);
	const seconds = totalSeconds % 60;
	return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
