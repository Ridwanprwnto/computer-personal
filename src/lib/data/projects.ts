export type ProjectCategory = 'Web' | 'Mobile' | 'DevOps' | 'Infrastructure' | 'Desktop';

export interface Project {
	title: string;
	year: number;
	description: string;
	url: string;
	tech?: string[];
	category: ProjectCategory;
	internal?: boolean;
}

export const projects: Project[] = [
	{
		title: 'Omnichannel Ready-to-Eat Food Commerce Platform',
		year: 2026,
		description:
			'End-to-end commerce platform serving three sales channels (online store, guest QR table ordering, and POS Cashier on the same product model, price, and inventory',
		url: 'https://dimsummamamertua.com/',
		tech: ['Laravel', 'Bun', 'React Native', 'MySQL', 'Podman'],
		category: 'Infrastructure'
	},
	{
		title: 'WMS Mobile Client (Frontend)',
		year: 2026,
		description: 'Mobile client for the warehouse management system using React Native',
		url: 'https://github.com/Ridwanprwnto/wms-mobile',
		tech: ['React Native', 'JavaScript', 'Zustand', 'Gradle'],
		category: 'Mobile'
	},
	{
		title: 'WMS Client (Frontend)',
		year: 2025,
		description: 'Web client for the warehouse management system using Svelte',
		url: 'https://github.com/Ridwanprwnto/wms-client',
		tech: ['Svelte', 'SvelteKit', 'JavaScript', 'TailwindCSS'],
		category: 'Web'
	},
	{
		title: 'WMS Server (Backend)',
		year: 2025,
		description:
			'REST API for web client and mobile client of warehouse management system using Express.js',
		url: 'https://github.com/Ridwanprwnto/server-wms',
		tech: ['Express.js', 'PostgreSQL', 'JavaScript'],
		category: 'Web'
	},
	{
		title: 'DevOps Implementation for Warehouse Digitalization',
		year: 2025,
		description: 'DevOps implementation for warehouse digitalization project',
		url: '#',
		tech: ['CI/CD', 'Jenkins', 'Linux'],
		category: 'DevOps',
		internal: true
	},
	{
		title: 'DevOps Monitoring',
		year: 2025,
		description: 'DevOps monitoring for warehouse digitalization project',
		url: '#',
		tech: [
			'Kong API Gateway',
			'Grafana Dashboard',
			'Prometheus',
			'Grafana Loki',
			'Fluent Bit',
			'Linux'
		],
		category: 'DevOps',
		internal: true
	},
	{
		title: 'IMS Restful API',
		year: 2025,
		description: 'RESTful API for inventory management system using Bun and the Hono framework',
		url: 'https://github.com/Ridwanprwnto/ims-restfulapi',
		tech: ['Bun', 'Hono'],
		category: 'Web'
	},
	{
		title: 'SOBI (Stock Opname Barang Inventaris)',
		year: 2025,
		description: 'Mobile application for the inventory audit process using React Native',
		url: 'https://github.com/Ridwanprwnto/sobi',
		tech: ['React Native'],
		category: 'Mobile'
	},
	{
		title: 'Virtualization Infrastructure',
		year: 2024,
		description:
			'Building a virtualization infrastructure using Proxmox VE with HA cluster configuration',
		url: '#',
		tech: ['Proxmox VE', 'Linux', 'Networking'],
		category: 'Infrastructure',
		internal: true
	},
	{
		title: 'Workout Program',
		year: 2024,
		description:
			'Final project thesis in academics about mobile-based workout program application using React Native by applying the Forward Chaining method.',
		url: 'https://github.com/Ridwanprwnto/reactnative-workoutprogram',
		tech: ['React Native', 'PHP', 'MySQL'],
		category: 'Mobile'
	},
	{
		title: 'Committee App',
		year: 2023,
		description: 'Desktop application using C# and PostgreSQL',
		url: 'https://github.com/Ridwanprwnto/CommitteeApp',
		tech: ['C#', 'PostgreSQL'],
		category: 'Desktop'
	},
	{
		title: 'IMS (Inventory Management System)',
		year: 2019,
		description: 'Monolithic web application using pure PHP',
		url: 'https://github.com/Ridwanprwnto/phpnative-ims',
		tech: ['PHP', 'JavaScript', 'MySQL'],
		category: 'Web'
	}
];

export const projectCategories = [
	'All',
	'Web',
	'Mobile',
	'DevOps',
	'Infrastructure',
	'Desktop'
] as const;

export type ProjectFilter = (typeof projectCategories)[number];

export function slugify(value: string): string {
	return value
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/&/g, ' and ')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');
}

export function projectSlug(project: Project): string {
	return slugify(project.title);
}

const PROJECTS_BY_SLUG = new Map(projects.map((project) => [projectSlug(project), project]));

export function getProject(slug: string): Project | undefined {
	return PROJECTS_BY_SLUG.get(slug);
}

export function projectSlugs(): string[] {
	return [...PROJECTS_BY_SLUG.keys()];
}
