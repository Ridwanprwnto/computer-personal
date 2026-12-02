const focus = 'software development, application architecture and infrastructure';

export const profile = {
	name: 'Ridwan Purwanto',
	role: 'IT Software Developer',
	focus,
	summary: `IT Software Developer focused on ${focus}.`,
	bio: [
		`IT professional with a focus on ${focus}.`,
		'I combine technical expertise with analytical thinking to create effective solutions.',
		'Outside of coding, I stay active through fitness and coach others in weightlifting, and I sharpen my perspective through philosophical-scientific discussions with fellow professionals.'
	],
	photo: '/profile.webp',
	photoSmall: '/profile-256.webp'
} as const;

export const skills = [
	'Full-Stack Development',
	'IT Infrastructure',
	'IT Network Systems Administration',
	'DevOps Engineer',
	'Database Administrator',
	'Technical Support',
	'IT Support',
	'Android Development',
	'Desktop Software Development'
] as const;
