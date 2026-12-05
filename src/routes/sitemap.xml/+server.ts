import { getAllPosts } from '#lib/data/posts';
import { projectSlug, projects } from '#lib/data/projects';
import { site } from '#lib/config/site';

export const prerender = true;

function escapeXml(value: string): string {
	return value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&apos;');
}

export function GET() {
	const staticPaths = ['/', '/projects', '/blog', '/certifications', '/contact', '/cv'];
	const staticEntries = staticPaths.map(
		(path) => `\t<url>\n\t\t<loc>${escapeXml(new URL(path, site.url).href)}</loc>\n\t</url>`
	);

	const projectEntries = projects.map(
		(project) =>
			`\t<url>\n\t\t<loc>${escapeXml(new URL(`/projects/${projectSlug(project)}`, site.url).href)}</loc>\n\t</url>`
	);

	const postEntries = getAllPosts().map(
		(post) =>
			`\t<url>\n\t\t<loc>${escapeXml(new URL(`/blog/${post.slug}`, site.url).href)}</loc>\n\t\t<lastmod>${post.publishedAt}</lastmod>\n\t</url>`
	);

	const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...staticEntries, ...projectEntries, ...postEntries].join('\n')}
</urlset>
`;

	return new Response(body, {
		headers: {
			'Content-Type': 'application/xml; charset=utf-8',
			'Cache-Control': 'public, max-age=3600'
		}
	});
}
