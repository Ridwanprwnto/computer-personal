import { expect, test, type Page } from '@playwright/test';

async function openDesktop(page: Page, path = '/') {
	await page.goto(path);
	const boot = page.locator('.boot-screen');

	if ((await boot.count()) > 0) {
		await boot.click({ position: { x: 12, y: 12 }, force: true, timeout: 2000 }).catch(() => {});
		await expect(boot).toHaveCount(0);
	}
}

/** Only real Google/YouTube hosts — never the local Vite module named youtube.ts. */
function isYouTubeRequest(url: URL): boolean {
	const host = url.hostname;
	return (
		host === 'youtube.com' ||
		host.endsWith('.youtube.com') ||
		host === 'youtube-nocookie.com' ||
		host.endsWith('.youtube-nocookie.com') ||
		host.endsWith('.ytimg.com') ||
		host.endsWith('.googlevideo.com')
	);
}

/**
 * Fixed playlist response so video tests never depend on the live YouTube
 * feed (or on how many videos happen to be in the real playlist).
 */
const VIDEO_PLAYLIST_FIXTURE = {
	provider: 'youtube',
	playlistUrl: 'https://www.youtube.com/playlist?list=PLN51GbIlXfdU',
	source: 'playlist',
	updatedAt: '2026-12-03T00:00:00.000Z',
	items: [
		{
			videoId: 'goAU0lY64Qk',
			title: 'The Backrooms - The Dark Water Nightmare',
			channel: 'VAPORAMA VISION',
			durationMs: 627000
		},
		{
			videoId: 'LpU_iHQLtpg',
			title: 'The Poolrooms - Lost in the Sunken Purgatory',
			channel: 'VAPORAMA VISION',
			durationMs: 640000
		},
		{
			videoId: 'XEH7hPUEpUY',
			title: 'The Backrooms - The Infinite Playground',
			channel: 'VAPORAMA VISION',
			durationMs: 646000
		}
	]
};

test.beforeEach(async ({ page }) => {
	await page.route('**/api/videos', (route) =>
		route.fulfill({
			status: 200,
			contentType: 'application/json',
			body: JSON.stringify(VIDEO_PLAYLIST_FIXTURE)
		})
	);
});

/**
 * A tiny stand-in for the YouTube IFrame API so playback, progress, and seek
 * can be exercised offline without a network request to Google.
 */
const FAKE_YT_PLAYER = `
	class FakeYTPlayer {
		constructor(element, options) {
			this.state = -1;
			this.time = 0;
			this.duration = 626;
			this.list = [];
			this.index = 0;
			this.currentId = '';
			this.flip = false;
			this.timer = 0;
			this.seekTimer = 0;
			this.options = options || {};
			const events = this.options.events || {};
			window.__fakeYT = this;
			setTimeout(() => {
				if (events.onReady) events.onReady({ target: this });
			}, 0);
		}
		playVideo() {
			if (this.state === 1) return;
			this.state = 1;
			this.emit(1);
			this.start();
		}
		pauseVideo() {
			this.state = 2;
			this.stop();
			this.emit(2);
		}
		stopVideo() {
			this.state = 0;
			this.stop();
			this.emit(0);
		}
		seekTo(seconds) {
			// Simulate a buffered seek: the head only moves once it has caught up.
			const target = Number(seconds) || 0;
			window.clearTimeout(this.seekTimer);
			this.seekTimer = window.setTimeout(() => {
				this.time = target;
			}, 2000);
		}
		setVolume() {}
		getVolume() {
			return 80;
		}
		getDuration() {
			return this.duration;
		}
		getCurrentTime() {
			return this.time;
		}
		getPlayerState() {
			return this.state;
		}
		getPlaylist() {
			return this.list.slice();
		}
		getPlaylistIndex() {
			// Deliberately unstable: the old code read this on every poll and
			// snapped the playhead back to zero whenever it disagreed.
			this.flip = !this.flip;
			return this.flip ? 1 : 0;
		}
		getVideoData() {
			return { video_id: this.currentId };
		}
		loadVideoById(id) {
			this.list = [id];
			this.index = 0;
			this.currentId = id;
			this.time = 0;
		}
		cueVideoById(id) {
			this.list = [id];
			this.index = 0;
			this.currentId = id;
		}
		playVideoAt(index) {
			this.index = index;
			this.currentId = this.list[index] || this.currentId;
			this.time = 0;
			this.playVideo();
		}
		cuePlaylist(list, index) {
			this.list = Array.isArray(list) ? list.slice() : [list];
			this.index = index || 0;
			this.currentId = this.list[this.index] || '';
		}
		loadPlaylist(list, index) {
			this.cuePlaylist(list, index);
			this.playVideo();
		}
		endVideo() {
			this.time = this.duration;
			this.state = 0;
			this.stop();
			this.emit(0);
			if (this.list.length > this.index + 1) {
				this.index += 1;
				this.currentId = this.list[this.index];
				this.time = 0;
				this.state = -1;
				this.playVideo();
			}
		}
		destroy() {
			this.stop();
			window.clearTimeout(this.seekTimer);
		}
		emit(data) {
			const events = this.options.events || {};
			if (events.onStateChange) events.onStateChange({ data: data, target: this });
		}
		start() {
			this.stop();
			this.timer = window.setInterval(() => {
				this.time += 0.25;
			}, 250);
		}
		stop() {
			if (this.timer) {
				window.clearInterval(this.timer);
				this.timer = 0;
			}
		}
	}
	window.YT = { Player: FakeYTPlayer };
`;

test('boots into the About window', async ({ page }) => {
	await openDesktop(page);

	await expect(page.getByRole('dialog', { name: /About - Ridwan Purwanto/ })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Ridwan Purwanto' })).toBeVisible();
});

test('opens the CV from the About window', async ({ page }) => {
	await openDesktop(page);

	const about = page.getByRole('dialog', { name: /About - Ridwan Purwanto/ });
	await expect(about.getByRole('button', { name: 'Blog', exact: true })).toBeVisible();
	await about.getByRole('button', { name: 'CV', exact: true }).click();

	await expect(page).toHaveURL(/\/cv$/);
	await expect(page.getByRole('dialog', { name: /WordPad/ })).toBeVisible();
});

test('shows the four-color Start flag as the boot logo', async ({ page }) => {
	await page.goto('/');

	const logo = page.locator('img.boot-logo');
	await expect(logo).toBeVisible();
	await expect(logo).toHaveAttribute('src', '/boot-logo.svg');
	await expect(logo).toHaveCSS('filter', 'none');
	await expect(page.locator('.boot-title')).toHaveText('Ridwan OS 95');
});

test('opens the workout article with its before, after, and closing images', async ({ page }) => {
	await openDesktop(page, '/blog/workout-transformation-2021-2023');

	await expect(page.getByRole('heading', { level: 1, name: /Perjalanan Workout/ })).toBeVisible();
	for (const src of [
		'/images/workout/before.jpg',
		'/images/workout/after.jpg',
		'/images/workout/finaly.jpg'
	]) {
		await expect(page.locator(`.article img[src="${src}"]`)).toBeVisible();
	}
});

test('credits only the developer in the About footer', async ({ page }) => {
	await openDesktop(page);

	const footer = page.locator('p', { hasText: /©/ }).last();
	await expect(footer).toContainText(`© ${new Date().getFullYear()} Ridwan Purwanto.`);
	await expect(footer).not.toContainText('Sirius');
	await expect(footer).not.toContainText('Built with');
});

test('opens the Projects explorer from a desktop icon and filters it', async ({ page }) => {
	await openDesktop(page);

	await page.getByRole('button', { name: 'Open Projects' }).dblclick();
	await expect(page).toHaveURL(/\/projects$/);
	await expect(page.getByRole('button', { name: 'WMS Client' })).toBeVisible();

	await page.getByRole('button', { name: /^Mobile/ }).click();
	await expect(page.getByRole('button', { name: 'SOBI' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'WMS Client' })).toHaveCount(0);
});

test('opens a blog article in the WordPad window', async ({ page }) => {
	await openDesktop(page, '/blog');

	await page
		.getByRole('link', { name: /Digitalisasi Infrastruktur Warehouse/ })
		.first()
		.click();

	await expect(page).toHaveURL(/\/blog\/warehouse-digitalization-infrastructure$/);
	await expect(
		page.getByRole('heading', { level: 1, name: /Digitalisasi Infrastruktur Warehouse/ })
	).toBeVisible();
	await expect(page.locator('.article h2').first()).toBeVisible();
});

test('copies the selected contact instead of the first one', async ({ page, context }) => {
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	await openDesktop(page, '/contact');

	await page.getByRole('button', { name: /LinkedIn/ }).click();
	const copy = page.getByRole('button', { name: 'Copy', exact: true });
	await expect(copy).toBeVisible();
	await copy.click();

	await expect(page.getByRole('button', { name: 'Copied!' })).toBeVisible();
	const clipboard = await page.evaluate(() => navigator.clipboard.readText());
	expect(clipboard).toBe('ridwan-purwanto-9a8749b8');
});

test('shows the Start menu and runs a command', async ({ page }) => {
	await openDesktop(page);

	await page.getByRole('button', { name: 'Start' }).click();
	const startMenu = page.getByRole('menu', { name: 'Start menu' });
	await expect(startMenu).toBeVisible();
	await expect(page.getByRole('menuitem', { name: /Shut Down/ })).toBeVisible();

	await page.getByRole('menuitem', { name: 'Run...' }).click();
	await page.getByLabel('Open:').fill('blog');
	await page.getByRole('button', { name: 'OK' }).click();

	await expect(page).toHaveURL(/\/blog$/);
	await expect(page.getByRole('dialog', { name: /Blog/ })).toBeVisible();
});

test('opens Internet Explorer from the desktop icon and shows the home page', async ({ page }) => {
	await openDesktop(page);

	await page.getByRole('button', { name: 'Open Internet Explorer' }).dblclick();

	const dialog = page.getByRole('dialog', { name: /Internet Explorer/ });
	await expect(dialog).toBeVisible();
	await expect(dialog.getByLabel(/Address/)).toHaveValue('www.ridwan.net');
	await expect(dialog.getByRole('button', { name: 'Back', exact: true })).toBeDisabled();
	await expect(dialog.getByRole('heading', { level: 1, name: "Ridwan's Home Page" })).toBeVisible();
	await expect(dialog.locator('.ie-marquee')).toContainText('Welcome to Ridwan');
	await expect(dialog.locator('.ie-status')).toContainText('Done');
});

test('navigates simulated pages with the address bar, Back, and Forward', async ({ page }) => {
	await openDesktop(page);
	await page.getByRole('button', { name: 'Open Internet Explorer' }).dblclick();

	const dialog = page.getByRole('dialog', { name: /Internet Explorer/ });
	const address = dialog.getByLabel(/Address/);

	await address.fill('www.ridwan.net/guestbook.html');
	await dialog.locator('.ie-address').getByRole('button', { name: 'Go' }).click();

	await expect(dialog.getByRole('heading', { level: 1, name: 'Guestbook' })).toBeVisible();
	await expect(address).toHaveValue('www.ridwan.net/guestbook.html');

	const back = dialog.getByRole('button', { name: 'Back', exact: true });
	await expect(back).toBeEnabled();
	await back.click();
	await expect(dialog.getByRole('heading', { level: 1, name: "Ridwan's Home Page" })).toBeVisible();
	await expect(back).toBeDisabled();

	const forward = dialog.getByRole('button', { name: 'Forward', exact: true });
	await forward.click();
	await expect(dialog.getByRole('heading', { level: 1, name: 'Guestbook' })).toBeVisible();
});

test('shows the classic error page for an unknown address', async ({ page }) => {
	await openDesktop(page);
	await page.getByRole('button', { name: 'Open Internet Explorer' }).dblclick();

	const dialog = page.getByRole('dialog', { name: /Internet Explorer/ });
	await dialog.getByLabel(/Address/).fill('www.ridwan.net/secret.html');
	await dialog.locator('.ie-address').getByRole('button', { name: 'Go' }).click();

	await expect(
		dialog.getByRole('heading', { level: 1, name: 'The page cannot be displayed' })
	).toBeVisible();
	await expect(dialog.locator('.ie-status')).toContainText('The page cannot be displayed');
});

test('adds a favorite and reopens it from the Favorites panel', async ({ page }) => {
	await openDesktop(page);
	await page.getByRole('button', { name: 'Open Internet Explorer' }).dblclick();

	const dialog = page.getByRole('dialog', { name: /Internet Explorer/ });
	const toolbar = dialog.getByRole('toolbar', { name: 'Browser toolbar' });

	await dialog.getByLabel(/Address/).fill('www.ridwan.net/about.html');
	await dialog.locator('.ie-address').getByRole('button', { name: 'Go' }).click();
	await expect(dialog.getByRole('heading', { level: 1, name: 'About Me' })).toBeVisible();

	await dialog.getByRole('menubar').getByRole('button', { name: 'Favorites' }).click();
	await dialog.getByRole('menuitem', { name: 'Add to Favorites' }).click();

	await toolbar.getByRole('button', { name: 'Favorites' }).click();
	await expect(
		dialog.getByRole('menu', { name: 'Favorites' }).getByRole('menuitem', { name: 'About Me' })
	).toBeVisible();

	await dialog.getByLabel(/Address/).fill('www.ridwan.net');
	await dialog.locator('.ie-address').getByRole('button', { name: 'Go' }).click();
	await expect(dialog.getByRole('heading', { level: 1, name: "Ridwan's Home Page" })).toBeVisible();

	await toolbar.getByRole('button', { name: 'Favorites' }).click();
	await dialog
		.getByRole('menu', { name: 'Favorites' })
		.getByRole('menuitem', { name: 'About Me' })
		.click();
	await expect(dialog.getByRole('heading', { level: 1, name: 'About Me' })).toBeVisible();
});

test("keeps Internet Explorer's About Me page aligned with the profile", async ({ page }) => {
	await openDesktop(page);
	await page.getByRole('button', { name: 'Open Internet Explorer' }).dblclick();

	const dialog = page.getByRole('dialog', { name: /Internet Explorer/ });

	await dialog.getByLabel(/Address/).fill('www.ridwan.net/about.html');
	await dialog.locator('.ie-address').getByRole('button', { name: 'Go' }).click();
	await expect(dialog.getByRole('heading', { level: 1, name: 'About Me' })).toBeVisible();

	const content = dialog.locator('.ie-content');
	await expect(content).toContainText('IT Software Developer');
	await expect(content).toContainText(
		'software development, application architecture and infrastructure'
	);
	await expect(content).toContainText('weightlifting');
});

test('searches the simulated web and opens a result', async ({ page }) => {
	await openDesktop(page);
	await page.getByRole('button', { name: 'Open Internet Explorer' }).dblclick();

	const dialog = page.getByRole('dialog', { name: /Internet Explorer/ });
	const toolbar = dialog.getByRole('toolbar', { name: 'Browser toolbar' });

	await toolbar.getByRole('button', { name: 'Search' }).click();
	await expect(dialog.getByRole('heading', { level: 1, name: 'RidwanSeek' })).toBeVisible();

	await dialog.getByLabel('Search RidwanNet:').fill('guestbook');
	await dialog.locator('.ie-search').getByRole('button', { name: 'Search' }).click();

	await expect(dialog.getByLabel(/Address/)).toHaveValue('search.ridwan.net?q=guestbook');
	await expect(dialog.locator('.ie-results')).toBeVisible();
	await dialog.getByRole('button', { name: 'Guestbook', exact: true }).click();
	await expect(dialog.getByRole('heading', { level: 1, name: 'Guestbook' })).toBeVisible();
});

test('confirms before opening an external link in a new window', async ({ page }) => {
	await openDesktop(page);
	await page.getByRole('button', { name: 'Open Internet Explorer' }).dblclick();

	const dialog = page.getByRole('dialog', { name: /Internet Explorer/ });
	await dialog.getByLabel(/Address/).fill('www.ridwan.net/links.html');
	await dialog.locator('.ie-address').getByRole('button', { name: 'Go' }).click();
	await expect(dialog.getByRole('heading', { level: 1, name: 'Cool Links' })).toBeVisible();

	await page.evaluate(() => {
		const store = window as unknown as { __opened: string[] };
		store.__opened = [];
		window.open = ((url: string) => {
			store.__opened.push(url);
			return null;
		}) as typeof window.open;
	});

	await dialog.getByRole('link', { name: 'GitHub - where the code lives' }).click();

	const alert = page.getByRole('dialog', { name: 'Security Alert' });
	await expect(alert).toBeVisible();
	await expect(alert).toContainText('github.com');
	await alert.getByRole('button', { name: 'No' }).click();
	await expect(alert).toHaveCount(0);

	await dialog.getByRole('link', { name: 'GitHub - where the code lives' }).click();
	await page
		.getByRole('dialog', { name: 'Security Alert' })
		.getByRole('button', { name: 'Yes' })
		.click();

	const opened = await page.evaluate(() => (window as unknown as { __opened: string[] }).__opened);
	expect(opened).toEqual(['https://github.com/Ridwanprwnto']);
});

test('opens Internet Explorer from the Run dialog', async ({ page }) => {
	await openDesktop(page);

	await page.getByRole('button', { name: 'Start' }).click();
	await page.getByRole('menuitem', { name: 'Run...' }).click();
	await page.getByLabel('Open:').fill('iexplore');
	await page.getByRole('button', { name: 'OK' }).click();

	await expect(page.getByRole('dialog', { name: /Internet Explorer/ })).toBeVisible();
});

test('opens Internet Explorer from the Start menu Programs list', async ({ page }) => {
	await openDesktop(page);

	await page.getByRole('button', { name: 'Start' }).click();
	await page.getByRole('menuitem', { name: 'Programs' }).click();
	await page.getByRole('menuitem', { name: 'Internet Explorer' }).click();

	await expect(page.getByRole('dialog', { name: /Internet Explorer/ })).toBeVisible();
});

test('opens the Music Player window from the desktop icon', async ({ page }) => {
	await openDesktop(page);

	await page.getByRole('button', { name: 'Open Music Player' }).dblclick();

	const dialog = page.getByRole('dialog', { name: 'Media Player' });
	await expect(dialog).toBeVisible();
	await expect(dialog.getByRole('menubar')).toBeVisible();
	await expect(dialog.locator('.player-playlist')).toBeVisible();
	await expect(dialog.getByRole('toolbar', { name: 'Playback controls' })).toBeVisible();
	await expect(dialog.getByRole('button', { name: 'Play' })).toBeVisible();
});

test('opens the Video Player with a click-to-load facade', async ({ page }) => {
	const youtubeRequests: string[] = [];
	await page.route(
		(url) => isYouTubeRequest(url),
		(route) => {
			youtubeRequests.push(route.request().url());
			return route.continue();
		}
	);

	await openDesktop(page);
	await page.getByRole('button', { name: 'Open Video Player' }).dblclick();

	const dialog = page.getByRole('dialog', { name: 'Video Player' });
	await expect(dialog).toBeVisible();
	await expect(dialog.getByRole('menubar')).toBeVisible();
	await expect(dialog.getByRole('toolbar', { name: 'Playback controls' })).toBeVisible();

	const rows = dialog.locator('.video-playlist .list-row');
	await expect(rows).toHaveCount(3);
	await expect(rows.first()).toContainText('The Backrooms');
	// Rendered from the playlist endpoint, not the static fallback list.
	await expect(rows.nth(2)).toContainText('The Infinite Playground');

	await expect(dialog.locator('.video-facade')).toBeVisible();
	await expect(dialog.locator('.video-stage iframe')).toHaveCount(0);
	await expect(dialog.locator('.statusbar')).toContainText('3 video(s)');

	// Durations come from the endpoint, so every row shows a time on open.
	const times = dialog.locator('.video-playlist .player-col-time');
	await expect(times).toHaveCount(3);
	for (const label of await times.allInnerTexts()) {
		expect(label.trim()).not.toBe('—');
	}
	await expect(dialog.locator('.video-time')).toContainText('10:27');

	// The facade must not talk to Google before the viewer presses Play.
	await page.waitForTimeout(600);
	expect(youtubeRequests).toHaveLength(0);
});

test('selects a video from the playlist', async ({ page }) => {
	await openDesktop(page);
	await page.getByRole('button', { name: 'Open Video Player' }).dblclick();

	const dialog = page.getByRole('dialog', { name: 'Video Player' });
	const rows = dialog.locator('.video-playlist .list-row');
	await expect(rows).toHaveCount(3);

	await rows.nth(1).click();

	await expect(rows.nth(1)).toHaveClass(/open/);
	await expect(rows.nth(0)).not.toHaveClass(/open/);
	await expect(dialog.locator('.video-facade-title')).toContainText('The Poolrooms');
});

test('moves the playlist highlight when the player auto-advances', async ({ page }) => {
	await page.addInitScript({ content: FAKE_YT_PLAYER });

	await openDesktop(page);
	await page.getByRole('button', { name: 'Open Video Player' }).dblclick();

	const dialog = page.getByRole('dialog', { name: 'Video Player' });
	const rows = dialog.locator('.video-playlist .list-row');
	await dialog.locator('.video-play').click();
	await expect(dialog.locator('.statusbar')).toContainText('Ready');
	await expect(rows.nth(0)).toHaveClass(/open/);

	// The embed reports `ended` for the finished video, then starts the next one
	// and reports `playing`; the list must follow the video that actually plays.
	await page.evaluate(() => {
		const player = (window as Window & { __fakeYT?: { endVideo: () => void } }).__fakeYT;
		player?.endVideo();
	});

	await expect(rows.nth(1)).toHaveClass(/open/);
	await expect(rows.nth(0)).not.toHaveClass(/open/);
	await expect(rows.nth(1)).toContainText('The Poolrooms');
	await expect(dialog.locator('.statusbar')).toContainText('Playing');
});

test('advances the progress bar and supports seek while the video plays', async ({ page }) => {
	await page.addInitScript({ content: FAKE_YT_PLAYER });

	await openDesktop(page);
	await page.getByRole('button', { name: 'Open Video Player' }).dblclick();

	const dialog = page.getByRole('dialog', { name: 'Video Player' });
	await dialog.locator('.video-play').click();
	await expect(dialog.locator('.video-facade')).toHaveCount(0);
	await expect(dialog.locator('.statusbar')).toContainText('Ready');

	await dialog.getByRole('button', { name: 'Play', exact: true }).click();

	// Mirrors the real embed: the state event reports Playing even though the
	// playlist index is unstable — the bar must still advance.
	await expect(dialog.locator('.statusbar')).toContainText('Playing');
	await expect(dialog.getByRole('button', { name: 'Pause', exact: true })).toBeEnabled();

	const time = dialog.locator('.video-time');
	await page.waitForTimeout(1200);
	const played = (await time.innerText()).split('/')[0].trim();
	expect(played).not.toBe('0:00');

	const seek = dialog.locator('.player-slider input[type="range"]').first();
	await seek.evaluate((element) => {
		const input = element as HTMLInputElement;
		input.value = '300000';
		input.dispatchEvent(new Event('input', { bubbles: true }));
		input.dispatchEvent(new Event('change', { bubbles: true }));
	});

	// The bar must show the target immediately and must not snap back to the
	// pre-seek time while the player is still buffering the seek (the fake
	// only moves the head after 2s).
	await expect(time).toContainText('5:00', { timeout: 1000 });
	for (let i = 0; i < 5; i += 1) {
		await page.waitForTimeout(200);
		const held = (await time.innerText()).split('/')[0].trim();
		expect(held.startsWith('5:')).toBe(true);
	}

	await page.waitForTimeout(1500);

	const after = (await time.innerText()).split('/')[0].trim();
	expect(after.startsWith('5:')).toBe(true);
	expect(Number(await seek.inputValue())).toBeGreaterThanOrEqual(300000);
});

test('fails gracefully when the YouTube player cannot load', async ({ page }) => {
	await page.route(
		(url) => isYouTubeRequest(url),
		(route) => route.abort()
	);

	await openDesktop(page);
	await page.getByRole('button', { name: 'Open Video Player' }).dblclick();

	const dialog = page.getByRole('dialog', { name: 'Video Player' });
	await dialog.locator('.video-play').click();

	await expect(dialog.locator('.video-error')).toBeVisible();
	await expect(dialog.locator('.video-error')).toContainText('Unable to load the YouTube player.');
	await expect(dialog.getByRole('button', { name: 'Retry' })).toBeVisible();
	await expect(dialog.getByRole('button', { name: 'Watch on YouTube' })).toBeVisible();
});

test('opens the Video Player from the Run dialog', async ({ page }) => {
	await openDesktop(page);

	await page.getByRole('button', { name: 'Start' }).click();
	await page.getByRole('menuitem', { name: 'Run...' }).click();
	await page.getByLabel('Open:').fill('video');
	await page.getByRole('button', { name: 'OK' }).click();

	await expect(page.getByRole('dialog', { name: 'Video Player' })).toBeVisible();
});

test('opens the Game Station and shows the seven-game library', async ({ page }) => {
	await openDesktop(page);

	await page.getByRole('button', { name: 'Open Game Station' }).dblclick();

	const dialog = page.getByRole('dialog', { name: 'Game Station' });
	await expect(dialog).toBeVisible();
	await expect(dialog.locator('.game-tile')).toHaveCount(7);
	await expect(dialog.getByRole('button', { name: 'Minesweeper' })).toBeVisible();
	await expect(dialog.getByRole('button', { name: 'Solitaire' })).toBeVisible();
	await expect(dialog.getByRole('button', { name: 'FreeCell' })).toBeVisible();
	await expect(dialog.getByRole('button', { name: 'Pinball' })).toBeVisible();
	await expect(dialog.getByRole('button', { name: 'Nibbles' })).toBeVisible();
	await expect(dialog.getByRole('button', { name: 'Tetris' })).toBeVisible();
	await expect(dialog.getByRole('button', { name: 'Breakout' })).toBeVisible();
	await expect(dialog.locator('.statusbar')).toContainText('double-click to play');
});

test('plays a Minesweeper turn from the Game Station', async ({ page }) => {
	await openDesktop(page);
	await page.getByRole('button', { name: 'Open Game Station' }).dblclick();

	const dialog = page.getByRole('dialog', { name: 'Game Station' });
	await dialog.getByRole('button', { name: 'Minesweeper' }).dblclick();

	const grid = dialog.locator('.mine-grid');
	await expect(grid).toBeVisible();
	await expect(grid.locator('button')).toHaveCount(81);

	await grid.locator('button').nth(0).click({ button: 'right' });
	await expect(grid.locator('button').nth(0)).toHaveAttribute('aria-label', /flagged/);

	await grid.locator('button').nth(40).click();
	await expect(dialog.locator('.mine-status')).toContainText('Playing');
});

test('switches Minesweeper difficulty from the Game Station', async ({ page }) => {
	await openDesktop(page);
	await page.getByRole('button', { name: 'Open Game Station' }).dblclick();

	const dialog = page.getByRole('dialog', { name: 'Game Station' });
	await dialog.getByRole('button', { name: 'Minesweeper' }).dblclick();

	await dialog.getByRole('button', { name: 'Intermediate' }).click();

	await expect(dialog.locator('.mine-grid button')).toHaveCount(256);
	await expect(dialog.locator('.game-variant-label')).toHaveText('Intermediate');
});

test('deals a Solitaire table from the Game Station', async ({ page }) => {
	await openDesktop(page);
	await page.getByRole('button', { name: 'Open Game Station' }).dblclick();

	const dialog = page.getByRole('dialog', { name: 'Game Station' });
	await dialog.getByRole('button', { name: 'Solitaire' }).dblclick();

	await expect(dialog.locator('.solitaire')).toBeVisible();
	await expect(dialog.locator('.pile-col .sol-card')).toHaveCount(28);
	await expect(dialog.locator('.game-toolbar-title')).toHaveText('Solitaire');

	const stock = dialog.getByRole('button', { name: /Stock, \d+ cards/ });
	await expect(stock).toHaveAccessibleName('Stock, 24 cards');
	await stock.click();
	await expect(dialog.getByRole('button', { name: 'Stock, 23 cards' })).toBeVisible();
});

test('supports draw 3, hints, restart deal, and undo penalties', async ({ page }) => {
	await openDesktop(page);
	await page.getByRole('button', { name: 'Open Game Station' }).dblclick();

	const dialog = page.getByRole('dialog', { name: 'Game Station' });
	await dialog.getByRole('button', { name: 'Solitaire' }).dblclick();
	await dialog.getByLabel('Game mode').selectOption('draw3');

	const board = dialog.locator('.solitaire');
	await expect(dialog.getByRole('button', { name: 'Stock, 24 cards' })).toBeVisible();
	await dialog.getByRole('button', { name: 'Stock, 24 cards' }).click();
	await expect(dialog.getByRole('button', { name: 'Stock, 21 cards' })).toBeVisible();

	await dialog.getByRole('button', { name: 'Hint' }).click();
	await expect(dialog.locator('.sol-hint')).not.toHaveText('');

	const deal = await board.getAttribute('data-deal');
	expect(deal).not.toBeNull();
	await dialog.getByRole('button', { name: 'Restart Deal' }).click();
	expect(await board.getAttribute('data-deal')).toBe(deal);
	await expect(dialog.getByRole('button', { name: 'Stock, 24 cards' })).toBeVisible();
	await expect(dialog.locator('.sol-stat').filter({ hasText: 'Undo:' })).toHaveText('Undo: 0');

	await dialog.getByRole('button', { name: 'Stock, 24 cards' }).click();
	await dialog.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(dialog.getByRole('button', { name: 'Stock, 24 cards' })).toBeVisible();
	await expect(dialog.locator('.sol-stat').filter({ hasText: 'Undo:' })).toHaveText('Undo: 1');
});

test('launches the pinball table with the keyboard', async ({ page }) => {
	await openDesktop(page);
	await page.getByRole('button', { name: 'Open Game Station' }).dblclick();

	const dialog = page.getByRole('dialog', { name: 'Game Station' });
	await dialog.getByRole('button', { name: 'Pinball' }).dblclick();

	const canvas = dialog.locator('.pin-canvas');
	await expect(canvas).toBeVisible();
	await expect(dialog.locator('.pin-status')).toContainText('press Space to launch');

	await canvas.click();
	await expect(canvas).toBeFocused();
	await page.keyboard.press('Space');
	await expect(dialog.locator('.pin-status')).toHaveText('Playing');

	const power = dialog.locator('.pin-power-fill');
	await dialog.locator('.pin-hud').getByRole('button', { name: 'New Game' }).click();
	await expect(dialog.locator('.pin-status')).toHaveText('Ready — press Space to launch');
	await canvas.click();
	await page.keyboard.down('Space');
	await expect(power).toHaveAttribute('style', /width: [1-9]/);
	await page.keyboard.up('Space');
	await expect(dialog.locator('.pin-status')).toHaveText('Playing');

	const canvasBox = await canvas.boundingBox();
	const touchBox = await dialog.locator('.pin-touch').boundingBox();
	expect(canvasBox).not.toBeNull();
	expect(touchBox).not.toBeNull();
	const canvasCentre = canvasBox!.x + canvasBox!.width / 2;
	const touchCentre = touchBox!.x + touchBox!.width / 2;
	expect(Math.abs(canvasCentre - touchCentre)).toBeLessThan(2);
});

test('plays a game of Nibbles from the Game Station', async ({ page }) => {
	await openDesktop(page);
	await page.getByRole('button', { name: 'Open Game Station' }).dblclick();

	const dialog = page.getByRole('dialog', { name: 'Game Station' });
	await dialog.getByRole('button', { name: 'Nibbles' }).dblclick();

	const canvas = dialog.locator('.snake-canvas');
	await expect(canvas).toBeVisible();
	await expect(dialog.locator('.snake-status')).toContainText('Ready');
	await expect(dialog.locator('.snake')).toHaveAttribute('data-score', '0');

	await canvas.click();
	await page.keyboard.press('ArrowRight');
	await expect(dialog.locator('.snake-status')).toContainText('Playing');

	await dialog.getByLabel('Game mode').selectOption('wrap');
	await expect(dialog.locator('.game-variant-label')).toHaveText('Wrap');
	await expect(dialog.locator('.snake-status')).toContainText('Ready');

	await canvas.click();
	await page.keyboard.press('ArrowDown');
	await expect(dialog.locator('.snake-status')).toContainText('Playing');

	await dialog.getByRole('button', { name: 'Pause' }).click();
	await expect(dialog.locator('.game-paused')).toBeVisible();
	await dialog.getByRole('button', { name: 'Resume' }).click();

	await dialog.getByRole('button', { name: 'New Game' }).click();
	await expect(dialog.locator('.snake-status')).toContainText('Ready');
});

test('plays a game of Breakout from the Game Station', async ({ page }) => {
	await openDesktop(page);
	await page.getByRole('button', { name: 'Open Game Station' }).dblclick();

	const dialog = page.getByRole('dialog', { name: 'Game Station' });
	await dialog.getByRole('button', { name: 'Breakout' }).dblclick();

	const canvas = dialog.locator('.breakout-canvas');
	await expect(canvas).toBeVisible();
	await expect(dialog.locator('.breakout-status')).toContainText('Ready');
	await expect(dialog.locator('.breakout')).toHaveAttribute('data-lives', '3');

	await canvas.click();
	await expect(dialog.locator('.breakout-status')).toContainText('Playing');

	const board = dialog.locator('.breakout');
	const before = Number(await board.getAttribute('data-paddle'));
	await page.keyboard.down('ArrowLeft');
	await expect
		.poll(async () => Number(await board.getAttribute('data-paddle')))
		.toBeLessThan(before);
	await page.keyboard.up('ArrowLeft');

	await dialog.getByRole('button', { name: 'New Game' }).click();
	await expect(dialog.locator('.breakout-status')).toContainText('Ready');
	await expect(dialog.locator('.breakout')).toHaveAttribute('data-lives', '3');

	await canvas.focus();
	await page.keyboard.press('Space');
	await expect(dialog.locator('.breakout-status')).toContainText('Playing');
});

test('plays a game of Tetris from the Game Station', async ({ page }) => {
	await openDesktop(page);
	await page.getByRole('button', { name: 'Open Game Station' }).dblclick();

	const dialog = page.getByRole('dialog', { name: 'Game Station' });
	await dialog.getByRole('button', { name: 'Tetris' }).dblclick();

	const canvas = dialog.locator('.tetris-canvas');
	await expect(canvas).toBeVisible();
	await expect(dialog.locator('.tetris-status')).toContainText('Ready');

	const board = dialog.locator('.tetris');
	await expect(board).toHaveAttribute('data-lines', '0');
	await expect(dialog.locator('.tetris-next')).toBeVisible();
	await expect(board).toHaveAttribute('data-next', /^[IOTSZJL]$/);

	await canvas.click();
	await page.keyboard.press('ArrowLeft');
	await expect(dialog.locator('.tetris-status')).toContainText('Playing');

	await page.keyboard.press('Space');
	await expect.poll(async () => Number(await board.getAttribute('data-score'))).toBeGreaterThan(0);
	await expect(board).toHaveAttribute('data-next', /^[IOTSZJL]$/);

	await dialog.getByRole('button', { name: 'New Game' }).click();
	await expect(dialog.locator('.tetris-status')).toContainText('Ready');
	await expect(board).toHaveAttribute('data-score', '0');
});

test('plays a game of FreeCell from the Game Station', async ({ page }) => {
	await openDesktop(page);
	await page.getByRole('button', { name: 'Open Game Station' }).dblclick();

	const dialog = page.getByRole('dialog', { name: 'Game Station' });
	await dialog.getByRole('button', { name: 'FreeCell' }).dblclick();

	const board = dialog.locator('.freecell');
	await expect(board).toBeVisible();
	await expect(board).toHaveAttribute('data-moves', '0');
	await expect(dialog.locator('.pile-col')).toHaveCount(8);

	// Move the top card of the first column into free cell 1, then undo it.
	await dialog.locator('.pile-col').first().locator('.sol-card').last().click();
	await dialog.locator('[data-drop-cell="0"]').click();
	await expect(board).toHaveAttribute('data-moves', '1');

	await dialog.getByRole('button', { name: 'Undo' }).click();
	await expect(board).toHaveAttribute('data-moves', '0');
});

test('opens the Game Station from the Run dialog', async ({ page }) => {
	await openDesktop(page);

	await page.getByRole('button', { name: 'Start' }).click();
	await page.getByRole('menuitem', { name: 'Run...' }).click();
	await page.getByLabel('Open:').fill('gamestation');
	await page.getByRole('button', { name: 'OK' }).click();

	await expect(page.getByRole('dialog', { name: 'Game Station' })).toBeVisible();
});

test('opens the MS-DOS Prompt from the desktop icon and shows the boot banner', async ({
	page
}) => {
	await openDesktop(page);

	await page.getByRole('button', { name: 'Open MS-DOS Prompt' }).dblclick();

	const dialog = page.getByRole('dialog', { name: 'MS-DOS Prompt' });
	await expect(dialog).toBeVisible();
	await expect(dialog.getByRole('img', { name: 'Ridwan OS 95' })).toBeVisible();
	await expect(dialog.getByLabel('Terminal command')).toBeFocused();
});

test('runs slash commands in the MS-DOS Prompt', async ({ page }) => {
	await openDesktop(page);
	await page.getByRole('button', { name: 'Open MS-DOS Prompt' }).dblclick();

	const dialog = page.getByRole('dialog', { name: 'MS-DOS Prompt' });
	const input = dialog.getByLabel('Terminal command');
	const log = dialog.getByRole('log', { name: 'Terminal output' });

	await input.fill('/help');
	await input.press('Enter');
	await expect(log).toContainText('Available commands:');
	await expect(log).toContainText('/projects');

	await input.fill('/echo hello from 1998');
	await input.press('Enter');
	await expect(log).toContainText('hello from 1998');

	await input.fill('/nope');
	await input.press('Enter');
	await expect(log).toContainText('Bad command or file name: /nope');

	await input.fill('/about');
	await input.press('Enter');
	await expect(log).toContainText('IT Software Developer');
	await expect(log).toContainText('weightlifting');
});

test('clears the terminal and recalls history with the arrow keys', async ({ page }) => {
	await openDesktop(page);
	await page.getByRole('button', { name: 'Open MS-DOS Prompt' }).dblclick();

	const dialog = page.getByRole('dialog', { name: 'MS-DOS Prompt' });
	const input = dialog.getByLabel('Terminal command');
	const log = dialog.getByRole('log', { name: 'Terminal output' });

	await input.fill('/info');
	await input.press('Enter');
	await expect(log).toContainText('Ridwan OS 95');

	await input.fill('/clear');
	await input.press('Enter');
	await expect(log).toHaveText('');

	await input.press('ArrowUp');
	await expect(input).toHaveValue('/clear');
	await input.press('ArrowUp');
	await expect(input).toHaveValue('/info');
	await input.press('ArrowDown');
	await expect(input).toHaveValue('/clear');
	await input.press('ArrowDown');
	await expect(input).toHaveValue('');
});

test('launches apps from the terminal with /open', async ({ page }) => {
	await openDesktop(page);
	await page.getByRole('button', { name: 'Open MS-DOS Prompt' }).dblclick();

	const dialog = page.getByRole('dialog', { name: 'MS-DOS Prompt' });
	const input = dialog.getByLabel('Terminal command');

	await input.fill('/open games');
	await input.press('Enter');
	await expect(page.getByRole('dialog', { name: 'Game Station' })).toBeVisible();
});

test('opens the MS-DOS Prompt from the Run dialog', async ({ page }) => {
	await openDesktop(page);

	await page.getByRole('button', { name: 'Start' }).click();
	await page.getByRole('menuitem', { name: 'Run...' }).click();
	await page.getByLabel('Open:').fill('cmd');
	await page.getByRole('button', { name: 'OK' }).click();

	await expect(page.getByRole('dialog', { name: 'MS-DOS Prompt' })).toBeVisible();
});

test('opens the MS-DOS Prompt from the Start menu Programs list', async ({ page }) => {
	await openDesktop(page);

	await page.getByRole('button', { name: 'Start' }).click();
	await page.getByRole('menuitem', { name: 'Programs' }).click();
	await page.getByRole('menuitem', { name: 'MS-DOS Prompt' }).click();

	await expect(page.getByRole('dialog', { name: 'MS-DOS Prompt' })).toBeVisible();
});

test('keeps the Programs submenu within the desktop viewport', async ({ page }) => {
	await openDesktop(page);

	await page.getByRole('button', { name: 'Start' }).click();
	await page.getByRole('menuitem', { name: 'Programs' }).click();

	const submenu = page.getByRole('menu', { name: 'Programs' });
	await expect(submenu).toBeVisible();

	const box = await submenu.boundingBox();
	const taskbar = await page.locator('.taskbar').boundingBox();
	expect(box).not.toBeNull();
	expect(taskbar).not.toBeNull();
	expect(box!.y).toBeGreaterThanOrEqual(0);
	expect(box!.y + box!.height).toBeLessThanOrEqual(taskbar!.y);

	await expect(page.getByRole('menuitem', { name: 'Recycle Bin' })).toBeVisible();
});

test('unlocks the first-boot achievement and shows it in Trophies', async ({ page }) => {
	await openDesktop(page);

	const toast = page.getByTestId('achievement-toast');
	await expect(toast).toContainText('Achievement unlocked');
	await expect(toast).toContainText('Hello, world');

	await page.getByRole('button', { name: 'Start' }).click();
	await page.getByRole('menuitem', { name: 'Programs' }).click();
	await page.getByRole('menuitem', { name: 'Trophies' }).click();

	const dialog = page.getByRole('dialog', { name: 'Trophies' });
	await expect(dialog).toBeVisible();
	await expect(dialog.getByTestId('trophy-first-boot')).toContainText('Done');
	await expect(dialog.getByText(/achievements unlocked/)).toBeVisible();
});

test('computes 2 + 2 in the Calculator', async ({ page }) => {
	await openDesktop(page);

	await page.getByRole('button', { name: 'Start' }).click();
	await page.getByRole('menuitem', { name: 'Programs' }).click();
	await page.getByRole('menuitem', { name: 'Calculator' }).click();

	const dialog = page.getByRole('dialog', { name: 'Calculator' });
	await expect(dialog).toBeVisible();

	await dialog.getByRole('button', { name: '2', exact: true }).click();
	await dialog.getByRole('button', { name: '+', exact: true }).click();
	await dialog.getByRole('button', { name: '2', exact: true }).click();
	await dialog.getByRole('button', { name: '=', exact: true }).click();

	await expect(dialog.getByTestId('calc-display')).toHaveText('4');
});

test('autosaves Notepad notes across a reload', async ({ page }) => {
	await openDesktop(page);

	await page.getByRole('button', { name: 'Start' }).click();
	await page.getByRole('menuitem', { name: 'Programs' }).click();
	await page.getByRole('menuitem', { name: 'Notepad' }).click();

	const dialog = page.getByRole('dialog', { name: /Notepad/ });
	const textarea = dialog.getByLabel('Notepad document');
	await textarea.fill('hello from 1998');
	await expect(dialog.locator('.statusbar-cell').first()).toContainText('3 words');

	await expect
		.poll(() => page.evaluate(() => window.localStorage.getItem('ridwan-os-notepad')))
		.toContain('hello from 1998');

	await openDesktop(page);

	await page.getByRole('button', { name: 'Start' }).click();
	await page.getByRole('menuitem', { name: 'Programs' }).click();
	await page.getByRole('menuitem', { name: 'Notepad' }).click();

	await expect(
		page.getByRole('dialog', { name: /Notepad/ }).getByLabel('Notepad document')
	).toHaveValue('hello from 1998');
});

test('opens Paint and exposes its toolbar', async ({ page }) => {
	await openDesktop(page);

	await page.getByRole('button', { name: 'Start' }).click();
	await page.getByRole('menuitem', { name: 'Programs' }).click();
	await page.getByRole('menuitem', { name: 'Paint' }).click();

	const dialog = page.getByRole('dialog', { name: /Paint/ });
	await expect(dialog).toBeVisible();

	const canvas = dialog.getByTestId('paint-canvas');
	await expect(canvas).toBeVisible();
	await canvas.click({ position: { x: 40, y: 40 } });
	await dialog.getByRole('button', { name: 'Clear', exact: true }).click();
	await expect(dialog.getByRole('button', { name: 'Save PNG' })).toBeVisible();
});

test('opens a project case study and returns to the list', async ({ page }) => {
	const title = 'Omnichannel Ready-to-Eat Food Commerce Platform';
	await openDesktop(page, '/projects');

	await page.getByRole('button', { name: title }).click();

	await expect(page).toHaveURL(/\/projects\/omnichannel/);
	const dialog = page.getByRole('dialog', { name: new RegExp(title) });
	await expect(dialog).toBeVisible();
	await expect(dialog).toContainText('C:\\Projects');
	await expect(dialog.locator('.w95-tag').first()).toBeVisible();

	await dialog.getByRole('button', { name: 'All projects' }).click();
	await expect(page).toHaveURL(/\/projects$/);
	await expect(page.getByRole('button', { name: title })).toBeVisible();
});

test('shows the printable CV and can trigger print', async ({ page }) => {
	await page.addInitScript(() => {
		window.print = () => {
			(window as unknown as { __printed: boolean }).__printed = true;
		};
	});

	await openDesktop(page, '/cv');

	const dialog = page.getByRole('dialog', { name: /WordPad/ });
	await expect(dialog).toBeVisible();
	await expect(dialog).toContainText('Curriculum Vitae');
	await expect(dialog.getByRole('heading', { level: 1, name: 'Ridwan Purwanto' })).toBeVisible();

	for (const heading of [
		'Education',
		'Experience',
		'Projects',
		'Certifications',
		'Technical Skills'
	]) {
		await expect(dialog.getByRole('heading', { level: 2, name: heading })).toBeVisible();
	}

	await expect(dialog.getByRole('link', { name: /Download PDF/ })).toHaveAttribute(
		'href',
		/\/document\/Resume\.pdf$/
	);

	await page.emulateMedia({ media: 'print' });
	await expect(dialog.locator('.cv-toolbar')).toBeHidden();
	await page.emulateMedia({ media: 'screen' });

	await dialog.getByRole('button', { name: 'Print / Save as PDF' }).click();
	expect(await page.evaluate(() => (window as unknown as { __printed: boolean }).__printed)).toBe(
		true
	);
});

test('keeps the CV paper as tall as its content', async ({ page }) => {
	await openDesktop(page, '/cv');

	const dialog = page.getByRole('dialog', { name: /WordPad/ });
	const stage = dialog.locator('.cv-stage');
	const paper = dialog.locator('.cv-document');
	const lastSection = dialog.locator('.cv-section').last();

	const stageBox = await stage.boundingBox();
	const paperBox = await paper.boundingBox();
	const sectionBox = await lastSection.boundingBox();
	expect(stageBox).not.toBeNull();
	expect(paperBox).not.toBeNull();
	expect(sectionBox).not.toBeNull();

	expect(paperBox!.height).toBeGreaterThan(stageBox!.height);
	expect(paperBox!.y + paperBox!.height).toBeGreaterThanOrEqual(sectionBox!.y + sectionBox!.height);

	await stage.evaluate((element) => {
		element.scrollTop = element.scrollHeight;
	});
	await expect(lastSection).toBeVisible();
	await expect(dialog.getByRole('heading', { level: 2, name: 'Technical Skills' })).toBeVisible();
});

test('fits the Display Properties settings tab', async ({ page }) => {
	await openDesktop(page);
	await page.getByRole('button', { name: 'Start' }).click();
	await page.getByRole('menuitem', { name: 'Settings' }).click();
	await page.getByRole('menuitem', { name: 'Display Properties' }).click();

	const dialog = page.getByRole('dialog', { name: 'Display Properties' });
	await expect(dialog).toBeVisible();
	await dialog.getByRole('tab', { name: 'Settings' }).click();

	await expect(dialog.getByRole('button', { name: 'Preview' })).toBeVisible();

	const body = dialog.locator('.window-body');
	const overflow = await body.evaluate((element) => element.scrollHeight - element.clientHeight);
	expect(overflow).toBeLessThanOrEqual(1);

	const box = await dialog.boundingBox();
	expect(box).not.toBeNull();
	expect(box!.width).toBeGreaterThanOrEqual(500);
});

test('unlocks the secret with the Konami code', async ({ page }) => {
	await openDesktop(page);

	const keys = [
		'ArrowUp',
		'ArrowUp',
		'ArrowDown',
		'ArrowDown',
		'ArrowLeft',
		'ArrowRight',
		'ArrowLeft',
		'ArrowRight',
		'b',
		'a'
	];
	for (const key of keys) await page.keyboard.press(key);

	const dialog = page.getByRole('dialog', { name: 'Secret unlocked' });
	await expect(dialog).toBeVisible();
	await expect(dialog).toContainText('Konami code');
});

test('previews and dismisses the screensaver', async ({ page }) => {
	await openDesktop(page);

	await page.getByRole('button', { name: 'Start' }).click();
	await page.getByRole('menuitem', { name: 'Settings' }).click();
	await page.getByRole('menuitem', { name: 'Display Properties' }).click();

	const props = page.getByRole('dialog', { name: 'Display Properties' });
	await expect(props).toBeVisible();
	await props.getByRole('tab', { name: 'Settings' }).click();
	await props.getByRole('button', { name: 'Preview' }).click();

	const screensaver = page.getByTestId('screensaver');
	await expect(screensaver).toBeVisible();
	await expect(screensaver.locator('canvas')).toBeVisible();

	await page.keyboard.press('Escape');
	await expect(screensaver).toHaveCount(0);
});

test('supports hidden terminal commands', async ({ page }) => {
	await openDesktop(page);
	await page.getByRole('button', { name: 'Open MS-DOS Prompt' }).dblclick();

	const dialog = page.getByRole('dialog', { name: 'MS-DOS Prompt' });
	const input = dialog.getByLabel('Terminal command');
	const log = dialog.getByRole('log', { name: 'Terminal output' });

	await input.fill('/matrix');
	await input.press('Enter');
	await expect(log).toContainText('Wake up, Neo');

	await input.fill('/iddqd');
	await input.press('Enter');
	await expect(page.getByTestId('achievement-toast')).toContainText('Area 51');
});

test.describe('mobile layout', () => {
	test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

	test('uses the neutral taskbar color and keeps Start submenus on screen', async ({ page }) => {
		await openDesktop(page);

		await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#c0c0c0');
		await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(192, 192, 192)');

		await page.getByRole('button', { name: 'Start' }).tap();
		const programs = page.getByRole('menuitem', { name: 'Programs' });
		await programs.tap();

		const submenu = page.getByRole('menu', { name: 'Programs' });
		await expect(submenu).toBeVisible();
		await expect(programs).toHaveAttribute('aria-expanded', 'true');

		const box = await submenu.boundingBox();
		expect(box).not.toBeNull();
		expect(box!.x).toBeGreaterThanOrEqual(0);
		expect(box!.x + box!.width).toBeLessThanOrEqual(390);

		await programs.tap();
		await expect(submenu).toHaveCount(0);
		await expect(programs).toHaveAttribute('aria-expanded', 'false');
	});

	test('positions the desktop context menu at the touch point', async ({ page }) => {
		await openDesktop(page);

		await page.evaluate(() => {
			const desktop = document.querySelector('.w95-desktop');
			if (!desktop) throw new Error('desktop not found');
			desktop.dispatchEvent(
				new PointerEvent('pointerdown', {
					bubbles: true,
					clientX: 120,
					clientY: 300,
					pointerType: 'touch'
				})
			);
			desktop.dispatchEvent(
				new PointerEvent('contextmenu', {
					bubbles: true,
					cancelable: true,
					clientX: 0,
					clientY: 0,
					pointerType: 'touch'
				})
			);
		});

		const menu = page.getByRole('menu', { name: 'Desktop menu' });
		await expect(menu).toBeVisible();

		const box = await menu.boundingBox();
		expect(box).not.toBeNull();
		expect(box!.x).toBeCloseTo(120, 0);
		expect(box!.y).toBeCloseTo(300, 0);
		expect(box!.x + box!.width).toBeLessThanOrEqual(390);
		expect(box!.y + box!.height).toBeLessThanOrEqual(844);
	});

	test('keeps explorer filters and contact layouts usable', async ({ page }) => {
		await openDesktop(page, '/projects');

		const sidebar = page.locator('.explorer-sidebar');
		await expect(sidebar).toBeVisible();
		await sidebar.getByRole('button', { name: /^Mobile/ }).tap();
		await expect(page.getByRole('button', { name: 'SOBI' })).toBeVisible();

		await page.goto('/contact');
		await expect(page.locator('.contact-layout')).toHaveCSS('flex-direction', 'column');
		await expect(page.locator('.contact-list')).toBeVisible();
	});

	test('fits the pinball HUD and launch controls on a phone', async ({ page }) => {
		await openDesktop(page);
		await page.getByRole('button', { name: 'Start' }).tap();
		await page.getByRole('menuitem', { name: 'Run...' }).tap();
		await page.getByLabel('Open:').fill('gamestation');
		await page.getByRole('button', { name: 'OK' }).tap();

		const dialog = page.getByRole('dialog', { name: 'Game Station' });
		await dialog.getByRole('button', { name: /^Pinball/ }).tap();
		await expect(dialog.locator('.pin-canvas')).toBeVisible();
		await expect(dialog.locator('.pin-stats')).toBeVisible();
		await expect(dialog.getByRole('button', { name: /Launch ball/ })).toBeVisible();
		await expect(dialog.locator('.pin-power-bar')).toBeVisible();

		const hudBox = await dialog.locator('.pin-hud').boundingBox();
		const dialogBox = await dialog.boundingBox();
		expect(hudBox).not.toBeNull();
		expect(dialogBox).not.toBeNull();
		expect(hudBox!.x).toBeGreaterThanOrEqual(dialogBox!.x);
		expect(hudBox!.x + hudBox!.width).toBeLessThanOrEqual(dialogBox!.x + dialogBox!.width);
	});

	test('keeps Internet Explorer usable on a phone', async ({ page }) => {
		await openDesktop(page);
		await page.getByRole('button', { name: 'Start' }).tap();
		await page.getByRole('menuitem', { name: 'Run...' }).tap();
		await page.getByLabel('Open:').fill('internet');
		await page.getByRole('button', { name: 'OK' }).tap();

		const dialog = page.getByRole('dialog', { name: /Internet Explorer/ });
		await expect(dialog.getByLabel(/Address/)).toBeVisible();
		await expect(
			dialog.getByRole('heading', { level: 1, name: "Ridwan's Home Page" })
		).toBeVisible();

		const box = await dialog.boundingBox();
		expect(box).not.toBeNull();
		expect(box!.x).toBeGreaterThanOrEqual(0);
		expect(box!.y).toBeGreaterThanOrEqual(0);
		expect(box!.x + box!.width).toBeLessThanOrEqual(390);
		expect(box!.y + box!.height).toBeLessThanOrEqual(844);
	});

	test('keeps the MS-DOS Prompt usable on a phone', async ({ page }) => {
		await openDesktop(page);
		await page.getByRole('button', { name: 'Start' }).tap();
		await page.getByRole('menuitem', { name: 'Run...' }).tap();
		await page.getByLabel('Open:').fill('cmd');
		await page.getByRole('button', { name: 'OK' }).tap();

		const dialog = page.getByRole('dialog', { name: 'MS-DOS Prompt' });
		await expect(dialog.getByLabel('Terminal command')).toBeVisible();
		await expect(dialog.getByRole('img', { name: 'Ridwan OS 95' })).toBeVisible();

		const box = await dialog.boundingBox();
		expect(box).not.toBeNull();
		expect(box!.x).toBeGreaterThanOrEqual(0);
		expect(box!.y).toBeGreaterThanOrEqual(0);
		expect(box!.x + box!.width).toBeLessThanOrEqual(390);
		expect(box!.y + box!.height).toBeLessThanOrEqual(844);
	});

	test('keeps the Video Player usable on a phone', async ({ page }) => {
		await openDesktop(page);
		await page.getByRole('button', { name: 'Start' }).tap();
		await page.getByRole('menuitem', { name: 'Run...' }).tap();
		await page.getByLabel('Open:').fill('video');
		await page.getByRole('button', { name: 'OK' }).tap();

		const dialog = page.getByRole('dialog', { name: 'Video Player' });
		await expect(dialog.locator('.video-stage')).toBeVisible();
		await expect(dialog.locator('.video-play')).toBeVisible();
		await expect(dialog.locator('.video-playlist .list-row')).toHaveCount(3);

		const stage = await dialog.locator('.video-stage').boundingBox();
		expect(stage).not.toBeNull();
		expect(stage!.x).toBeGreaterThanOrEqual(0);
		expect(stage!.width).toBeLessThanOrEqual(390);

		const box = await dialog.boundingBox();
		expect(box).not.toBeNull();
		expect(box!.x).toBeGreaterThanOrEqual(0);
		expect(box!.y).toBeGreaterThanOrEqual(0);
		expect(box!.x + box!.width).toBeLessThanOrEqual(390);
		expect(box!.y + box!.height).toBeLessThanOrEqual(844);
	});

	test('keeps game boards scrollable and dialogs inside the viewport', async ({ page }) => {
		await openDesktop(page);
		await page.getByRole('button', { name: 'Start' }).tap();
		await page.getByRole('menuitem', { name: 'Run...' }).tap();
		await page.getByLabel('Open:').fill('gamestation');
		await page.getByRole('button', { name: 'OK' }).tap();

		const dialog = page.getByRole('dialog', { name: 'Game Station' });
		await dialog.getByRole('button', { name: 'Minesweeper' }).click();
		await dialog.getByRole('button', { name: 'Expert' }).tap();

		const stage = dialog.locator('.game-stage');
		const scrollable = await stage.evaluate((element) => element.scrollWidth > element.clientWidth);
		expect(scrollable).toBe(true);

		const box = await dialog.boundingBox();
		expect(box).not.toBeNull();
		expect(box!.x).toBeGreaterThanOrEqual(0);
		expect(box!.y).toBeGreaterThanOrEqual(0);
		expect(box!.x + box!.width).toBeLessThanOrEqual(390);
		expect(box!.y + box!.height).toBeLessThanOrEqual(844);
	});

	test('steers Nibbles with the on-screen pad on a phone', async ({ page }) => {
		await openDesktop(page);
		await page.getByRole('button', { name: 'Start' }).tap();
		await page.getByRole('menuitem', { name: 'Run...' }).tap();
		await page.getByLabel('Open:').fill('gamestation');
		await page.getByRole('button', { name: 'OK' }).tap();

		const dialog = page.getByRole('dialog', { name: 'Game Station' });
		await dialog.getByRole('button', { name: 'Nibbles' }).tap();

		await expect(dialog.locator('.snake-canvas')).toBeVisible();
		await dialog.getByRole('button', { name: 'Move right' }).tap();
		await expect(dialog.locator('.snake-status')).toContainText('Playing');

		const box = await dialog.boundingBox();
		expect(box).not.toBeNull();
		expect(box!.x).toBeGreaterThanOrEqual(0);
		expect(box!.y).toBeGreaterThanOrEqual(0);
		expect(box!.x + box!.width).toBeLessThanOrEqual(390);
		expect(box!.y + box!.height).toBeLessThanOrEqual(844);
	});

	test('slides the Breakout paddle with the touch buttons on a phone', async ({ page }) => {
		await openDesktop(page);
		await page.getByRole('button', { name: 'Start' }).tap();
		await page.getByRole('menuitem', { name: 'Run...' }).tap();
		await page.getByLabel('Open:').fill('gamestation');
		await page.getByRole('button', { name: 'OK' }).tap();

		const dialog = page.getByRole('dialog', { name: 'Game Station' });
		await dialog.getByRole('button', { name: 'Breakout' }).tap();

		await expect(dialog.locator('.breakout-canvas')).toBeVisible();
		await dialog.getByRole('button', { name: 'Launch ball' }).tap();
		await expect(dialog.locator('.breakout-status')).toContainText('Playing');

		const board = dialog.locator('.breakout');
		const before = Number(await board.getAttribute('data-paddle'));
		await dialog.getByRole('button', { name: 'Move paddle left' }).dispatchEvent('pointerdown');
		await expect
			.poll(async () => Number(await board.getAttribute('data-paddle')))
			.toBeLessThan(before);
		await dialog.getByRole('button', { name: 'Move paddle left' }).dispatchEvent('pointerup');

		const box = await dialog.boundingBox();
		expect(box).not.toBeNull();
		expect(box!.x).toBeGreaterThanOrEqual(0);
		expect(box!.y).toBeGreaterThanOrEqual(0);
		expect(box!.x + box!.width).toBeLessThanOrEqual(390);
		expect(box!.y + box!.height).toBeLessThanOrEqual(844);
	});

	test('hard-drops a Tetris piece with the touch pad on a phone', async ({ page }) => {
		await openDesktop(page);
		await page.getByRole('button', { name: 'Start' }).tap();
		await page.getByRole('menuitem', { name: 'Run...' }).tap();
		await page.getByLabel('Open:').fill('gamestation');
		await page.getByRole('button', { name: 'OK' }).tap();

		const dialog = page.getByRole('dialog', { name: 'Game Station' });
		await dialog.getByRole('button', { name: 'Tetris' }).tap();

		await expect(dialog.locator('.tetris-canvas')).toBeVisible();
		await expect(dialog.locator('.tetris-next')).toBeVisible();
		await dialog.getByRole('button', { name: 'Rotate piece' }).tap();
		await expect(dialog.locator('.tetris-status')).toContainText('Playing');

		await dialog.getByRole('button', { name: 'Hard drop' }).tap();
		await expect
			.poll(async () => Number(await dialog.locator('.tetris').getAttribute('data-score')))
			.toBeGreaterThan(0);

		const box = await dialog.boundingBox();
		expect(box).not.toBeNull();
		expect(box!.x).toBeGreaterThanOrEqual(0);
		expect(box!.y).toBeGreaterThanOrEqual(0);
		expect(box!.x + box!.width).toBeLessThanOrEqual(390);
		expect(box!.y + box!.height).toBeLessThanOrEqual(844);
	});

	test('moves a FreeCell card with taps on a phone', async ({ page }) => {
		await openDesktop(page);
		await page.getByRole('button', { name: 'Start' }).tap();
		await page.getByRole('menuitem', { name: 'Run...' }).tap();
		await page.getByLabel('Open:').fill('gamestation');
		await page.getByRole('button', { name: 'OK' }).tap();

		const dialog = page.getByRole('dialog', { name: 'Game Station' });
		await dialog.getByRole('button', { name: 'FreeCell' }).tap();

		const board = dialog.locator('.freecell');
		await expect(board).toBeVisible();
		await expect(board).toHaveAttribute('data-moves', '0');

		await dialog.locator('.pile-col').first().locator('.sol-card').last().tap();
		await dialog.locator('[data-drop-cell="0"]').tap();
		await expect(board).toHaveAttribute('data-moves', '1');

		const box = await dialog.boundingBox();
		expect(box).not.toBeNull();
		expect(box!.x).toBeGreaterThanOrEqual(0);
		expect(box!.y).toBeGreaterThanOrEqual(0);
		expect(box!.x + box!.width).toBeLessThanOrEqual(390);
		expect(box!.y + box!.height).toBeLessThanOrEqual(844);
	});

	test('opens Calculator and computes on a phone', async ({ page }) => {
		await openDesktop(page);
		await page.getByRole('button', { name: 'Start' }).tap();
		await page.getByRole('menuitem', { name: 'Programs' }).tap();
		await page.getByRole('menuitem', { name: 'Calculator' }).tap();

		const dialog = page.getByRole('dialog', { name: 'Calculator' });
		await expect(dialog).toBeVisible();
		await dialog.getByRole('button', { name: '7', exact: true }).tap();
		await dialog.getByRole('button', { name: '÷', exact: true }).tap();
		await dialog.getByRole('button', { name: '2', exact: true }).tap();
		await dialog.getByRole('button', { name: '=', exact: true }).tap();
		await expect(dialog.getByTestId('calc-display')).toHaveText('3.5');
	});
});

test.describe('small mobile layout', () => {
	test.use({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true });

	test('keeps the Start menu and address book inside a 320px viewport', async ({ page }) => {
		await openDesktop(page);

		await page.getByRole('button', { name: 'Start' }).tap();
		const programs = page.getByRole('menuitem', { name: 'Programs' });
		await programs.tap();

		const submenu = page.getByRole('menu', { name: 'Programs' });
		const startMenu = page.getByRole('menu', { name: 'Start menu' });
		const menuBox = await startMenu.boundingBox();
		const submenuBox = await submenu.boundingBox();
		expect(menuBox).not.toBeNull();
		expect(submenuBox).not.toBeNull();
		expect(menuBox!.x).toBeGreaterThanOrEqual(0);
		expect(menuBox!.y).toBeGreaterThanOrEqual(0);
		expect(menuBox!.x + menuBox!.width).toBeLessThanOrEqual(320);
		expect(menuBox!.y + menuBox!.height).toBeLessThanOrEqual(568);
		expect(submenuBox!.x).toBeGreaterThanOrEqual(0);
		expect(submenuBox!.x + submenuBox!.width).toBeLessThanOrEqual(320);

		await page.goto('/contact');
		const listBox = await page.locator('.contact-list').boundingBox();
		expect(listBox).not.toBeNull();
		expect(listBox!.x).toBeGreaterThanOrEqual(0);
		expect(listBox!.x + listBox!.width).toBeLessThanOrEqual(320);
		await expect(page.locator('.contact-layout')).toHaveCSS('flex-direction', 'column');
	});
});
