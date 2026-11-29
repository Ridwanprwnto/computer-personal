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
