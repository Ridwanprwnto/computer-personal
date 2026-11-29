import { error } from '@sveltejs/kit';
import { getPost } from '#lib/data/posts';

export function load({ params }: { params: { slug: string } }) {
	const post = getPost(params.slug);

	if (!post) {
		error(404, 'Article not found');
	}

	return { post };
}
