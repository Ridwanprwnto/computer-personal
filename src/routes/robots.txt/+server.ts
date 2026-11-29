import { site } from '#lib/config/site';

export const prerender = true;

export function GET() {
	const body = `User-agent: *
Allow: /

Sitemap: ${new URL('/sitemap.xml', site.url).href}
`;

	return new Response(body, {
		headers: {
			'Content-Type': 'text/plain; charset=utf-8',
			'Cache-Control': 'public, max-age=3600'
		}
	});
}
