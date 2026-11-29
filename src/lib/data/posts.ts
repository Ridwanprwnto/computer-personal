import { marked } from 'marked';

marked.setOptions({ gfm: true, breaks: false });

export interface BlogPostMeta {
	slug: string;
	lang?: string;
	title: string;
	publishedAt: string;
	summary: string;
	tags: string[];
	image?: string;
}

export interface BlogPost extends BlogPostMeta {
	content: string;
	html: string;
	readingTime: number;
}

const rawPosts = import.meta.glob<string>('/src/lib/content/posts/*.md', {
	query: '?raw',
	import: 'default',
	eager: true
});

function parseFrontmatter(raw: string): { data: Record<string, string>; content: string } {
	const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(raw);
	if (!match) {
		return { data: {}, content: raw.trim() };
	}

	const data: Record<string, string> = {};
	for (const line of match[1].split(/\r?\n/)) {
		const separator = line.indexOf(':');
		if (separator === -1) continue;
		const key = line.slice(0, separator).trim();
		const value = line
			.slice(separator + 1)
			.trim()
			.replace(/^['"]|['"]$/g, '');
		if (key) data[key] = value;
	}

	return { data, content: raw.slice(match[0].length).trim() };
}

function countWords(text: string): number {
	return text
		.replace(/```[\s\S]*?```/g, ' ')
		.replace(/[#*_>`\-[\]()]/g, ' ')
		.split(/\s+/)
		.filter(Boolean).length;
}

function buildPost(slug: string, raw: string): BlogPost {
	const { data, content } = parseFrontmatter(raw);
	const html = marked.parse(content) as string;
	const words = countWords(content);

	return {
		slug,
		lang: data.lang,
		title: data.title ?? slug,
		publishedAt: data.publishedAt ?? new Date().toISOString().slice(0, 10),
		summary: data.summary ?? '',
		tags: (data.tags ?? '')
			.split(',')
			.map((tag) => tag.trim())
			.filter(Boolean),
		image: data.image,
		content,
		html,
		readingTime: Math.max(1, Math.ceil(words / 200))
	};
}

const posts: BlogPost[] = Object.entries(rawPosts)
	.map(([path, raw]) => {
		const slug = path.split('/').pop()?.replace(/\.md$/, '') ?? path;
		return buildPost(slug, raw);
	})
	.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

export function getAllPosts(): BlogPost[] {
	return posts;
}

export function getPost(slug: string): BlogPost | undefined {
	return posts.find((post) => post.slug === slug);
}

export function formatDate(date: string, includeRelative = false): string {
	const parsed = new Date(date.includes('T') ? date : `${date}T00:00:00`);
	const fullDate = parsed.toLocaleDateString('en-US', {
		month: 'short',
		day: 'numeric',
		year: 'numeric'
	});

	if (!includeRelative) return fullDate;

	const now = new Date();
	const diffDays = Math.floor(
		(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) -
			Date.UTC(parsed.getFullYear(), parsed.getMonth(), parsed.getDate())) /
			86_400_000
	);

	let relative: string;
	if (diffDays < 0) relative = 'Upcoming';
	else if (diffDays === 0) relative = 'Today';
	else if (diffDays >= 365) relative = `${Math.floor(diffDays / 365)}y ago`;
	else if (diffDays >= 30) relative = `${Math.floor(diffDays / 30)}mo ago`;
	else relative = `${diffDays}d ago`;

	return `${fullDate} (${relative})`;
}

export function readingTimeLabel(minutes: number): string {
	return `${minutes} min read`;
}
