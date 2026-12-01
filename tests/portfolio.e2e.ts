import { expect, test, type Page } from '@playwright/test';

async function openDesktop(page: Page, path = '/') {
	await page.goto(path);
	const boot = page.locator('.boot-screen');

	if ((await boot.count()) > 0) {
		await boot.click({ position: { x: 12, y: 12 }, force: true, timeout: 2000 }).catch(() => {});
		await expect(boot).toHaveCount(0);
	}
}

test('boots into the About window', async ({ page }) => {
	await openDesktop(page);

	await expect(page.getByRole('dialog', { name: /About - Ridwan Purwanto/ })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Ridwan Purwanto' })).toBeVisible();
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
	await expect(page.getByRole('link', { name: 'WMS Client' })).toBeVisible();

	await page.getByRole('button', { name: /^Mobile/ }).click();
	await expect(page.getByRole('link', { name: 'SOBI' })).toBeVisible();
	await expect(page.getByRole('link', { name: 'WMS Client' })).toHaveCount(0);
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

test('opens the Game Station and shows the three-game library', async ({ page }) => {
	await openDesktop(page);

	await page.getByRole('button', { name: 'Open Game Station' }).dblclick();

	const dialog = page.getByRole('dialog', { name: 'Game Station' });
	await expect(dialog).toBeVisible();
	await expect(dialog.locator('.game-tile')).toHaveCount(3);
	await expect(dialog.getByRole('button', { name: 'Minesweeper' })).toBeVisible();
	await expect(dialog.getByRole('button', { name: 'Solitaire' })).toBeVisible();
	await expect(dialog.getByRole('button', { name: 'Pinball' })).toBeVisible();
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
});

test('opens the Game Station from the Run dialog', async ({ page }) => {
	await openDesktop(page);

	await page.getByRole('button', { name: 'Start' }).click();
	await page.getByRole('menuitem', { name: 'Run...' }).click();
	await page.getByLabel('Open:').fill('gamestation');
	await page.getByRole('button', { name: 'OK' }).click();

	await expect(page.getByRole('dialog', { name: 'Game Station' })).toBeVisible();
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

	test('keeps explorer filters and contact layouts usable', async ({ page }) => {
		await openDesktop(page, '/projects');

		const sidebar = page.locator('.explorer-sidebar');
		await expect(sidebar).toBeVisible();
		await sidebar.getByRole('button', { name: /^Mobile/ }).tap();
		await expect(page.getByRole('link', { name: 'SOBI' })).toBeVisible();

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
});

test.describe('small mobile layout', () => {
	test.use({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true });

	test('keeps the Start menu and address book inside a 320px viewport', async ({ page }) => {
		await openDesktop(page);

		await page.getByRole('button', { name: 'Start' }).tap();
		const programs = page.getByRole('menuitem', { name: 'Programs' });
		await programs.tap();

		const submenu = page.getByRole('menu', { name: 'Programs' });
		const submenuBox = await submenu.boundingBox();
		expect(submenuBox).not.toBeNull();
		expect(submenuBox!.x).toBeGreaterThanOrEqual(0);
		expect(submenuBox!.y).toBeGreaterThanOrEqual(0);
		expect(submenuBox!.x + submenuBox!.width).toBeLessThanOrEqual(320);
		expect(submenuBox!.y + submenuBox!.height).toBeLessThanOrEqual(568);

		await page.goto('/contact');
		const listBox = await page.locator('.contact-list').boundingBox();
		expect(listBox).not.toBeNull();
		expect(listBox!.x).toBeGreaterThanOrEqual(0);
		expect(listBox!.x + listBox!.width).toBeLessThanOrEqual(320);
		await expect(page.locator('.contact-layout')).toHaveCSS('flex-direction', 'column');
	});
});
