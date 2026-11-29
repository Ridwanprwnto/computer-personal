export function jsonLdScript(json: string): string {
	return `<script type="application/ld+json">${json}</script>`;
}
