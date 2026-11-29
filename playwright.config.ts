import { defineConfig } from '@playwright/test';

export default defineConfig({
	webServer: {
		command: 'bun run dev',
		port: 5173,
		reuseExistingServer: !process.env.CI,
		timeout: 120_000
	},
	use: {
		baseURL: 'http://localhost:5173'
	},
	testMatch: '**/*.e2e.{ts,js}'
});
