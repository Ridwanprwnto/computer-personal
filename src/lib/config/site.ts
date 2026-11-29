const siteUrl = String(
	import.meta.env.VITE_SITE_URL || 'https://ridwanpurwanto-blog.vercel.app'
).replace(/\/+$/, '');

export const site = {
	title: 'Ridwan Purwanto',
	name: 'Ridwan Purwanto',
	url: siteUrl,
	os: 'Ridwan OS 95',
	description:
		'Portfolio and personal blog of Ridwan Purwanto — IT professional focused on software development, database design, and application architecture.',
	ogImage: '/og.png',
	locale: 'en_US'
} as const;

export const socialLinks = {
	github: 'https://github.com/Ridwanprwnto',
	instagram: 'https://instagram.com/ridwanprwnto',
	linkedin: 'https://www.linkedin.com/in/ridwan-purwanto-9a8749b8',
	email: 'mailto:ridwanprwanto@gmail.com',
	whatsapp: 'https://wa.me/628988480084'
} as const;

export const contactDetails = [
	{
		id: 'email',
		label: 'Email',
		value: 'ridwanprwanto@gmail.com',
		href: socialLinks.email,
		icon: 'mail',
		hint: 'Send me an email'
	},
	{
		id: 'linkedin',
		label: 'LinkedIn',
		value: 'ridwan-purwanto-9a8749b8',
		href: socialLinks.linkedin,
		icon: 'contact',
		hint: "Let's connect professionally"
	},
	{
		id: 'github',
		label: 'GitHub',
		value: 'Ridwanprwnto',
		href: socialLinks.github,
		icon: 'network',
		hint: 'Check out my code'
	},
	{
		id: 'instagram',
		label: 'Instagram',
		value: '@ridwanprwnto',
		href: socialLinks.instagram,
		icon: 'document',
		hint: 'Follow my updates'
	},
	{
		id: 'whatsapp',
		label: 'WhatsApp',
		value: '+62 898 848 0084',
		href: socialLinks.whatsapp,
		icon: 'speaker',
		hint: 'Chat on WhatsApp'
	}
] as const;
