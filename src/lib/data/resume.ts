import { socialLinks } from '#lib/config/site';

export interface ResumeLink {
	label: string;
	display: string;
	href: string;
}

export interface ResumeEducation {
	school: string;
	degree: string;
	location: string;
	period: string;
	coursework: string;
}

export interface ResumeExperience {
	role: string;
	company: string;
	location: string;
	period: string;
	bullets: readonly string[];
}

export interface ResumeProject {
	title: string;
	tech: readonly string[];
	period: string;
	bullets: readonly string[];
}

export interface ResumeCertification {
	name: string;
	issuer: string;
	year: string;
}

export interface ResumeSkillGroup {
	label: string;
	items: readonly string[];
}

export const resume = {
	name: 'Ridwan Purwanto',
	links: [
		{
			label: 'Website',
			display: 'ridwanpurwanto-blog.vercel.app',
			href: 'https://ridwanpurwanto-blog.vercel.app'
		},
		{
			label: 'Email',
			display: 'ridwanprwanto@gmail.com',
			href: socialLinks.email
		},
		{
			label: 'LinkedIn',
			display: 'linkedin.com/in/ridwan-purwanto',
			href: socialLinks.linkedin
		},
		{
			label: 'GitHub',
			display: 'github.com/ridwanprwnto',
			href: socialLinks.github
		}
	] as readonly ResumeLink[],
	education: [
		{
			school: 'Binaniaga University',
			degree: "Bachelor's Degree in Informatics Engineering",
			location: 'Bogor, Indonesia',
			period: '2018 - 2024',
			coursework:
				'Software Engineering, Database Systems, Network Infrastructure, System Architecture'
		}
	] as readonly ResumeEducation[],
	experience: [
		{
			role: 'Senior Technical Support Specialist',
			company: 'Indomaret Group - PT. Indomaco Prismatama',
			location: 'Bogor, Indonesia',
			period: 'Jul. 2023 - Present',
			bullets: [
				'Led implementation projects such as digital planogram mapping, system integration with inventory tracking tools, and hardware rollouts across multiple warehouse sites.',
				'Maintained critical IT infrastructure including .NET applications, handheld devices, and automated systems supporting warehouse operations with 99.9% uptime.',
				'Managed IT asset lifecycles, software licensing, and electrical infrastructure budgeting while mentoring junior staff and establishing SOPs.'
			]
		},
		{
			role: 'Technical Support Staff',
			company: 'Indomaret Group - PT. Indomaco Prismatama',
			location: 'Bogor, Indonesia',
			period: 'Apr. 2015 - Jun. 2023',
			bullets: [
				'Provided first-level technical support for hardware, software, and network issues while maintaining IT asset inventory and conducting routine equipment checks.',
				'Installed and configured desktops, printers, digital display picking systems, and managed user account setups supporting warehouse operational accuracy.'
			]
		}
	] as readonly ResumeExperience[],
	projects: [
		{
			title: 'Omnichannel Ready-to-Eat Food Commerce Platform',
			tech: ['Laravel', 'Bun', 'React Native', 'MySQL', 'Podman'],
			period: '2026',
			bullets: [
				'Architected an end-to-end commerce platform serving three sales channels (online storefront, guest QR table ordering, and a React Native Android POS) on one shared product, pricing, and inventory model, so sales reporting stays consistent without manual reconciliation.',
				'Built the core backend in Laravel (PHP 8.3) with Midtrans, Lalamove, and Google Maps integrations; implemented a payment-method rule matrix per fulfillment type and a scheduler-driven auto-cancellation job (every 5 minutes) with per-store payment deadlines and verification grace periods that releases held stock.',
				'Designed a standalone POS service on Bun + Hono behind a versioned public API (/pos/api/v1) with an OpenAPI contract for client code generation; enforced least-privilege access at the database level (read-only on domain tables, write access only to device and auth tables) and kept pricing server-authoritative.',
				'Implemented device trust and money-handling invariants: admin-approved POS device registry, Telegram-delivered one-time activation codes (10-minute expiry, lockout after five failed attempts), per-outlet sequential receipt numbering, split payments that must equal the total, tax computed after discounts, and a single rounding step.',
				'Containerized the stack with rootless Podman (Nginx, PHP-FPM, MySQL, Redis, Bun) with health checks and Supervisor-managed queue worker and scheduler; hardened the VPS (UFW, Fail2ban, key-only SSH, Cloudflare origin TLS) and automated systemd start-up, daily database and upload backups, and Telegram webhook notifications with fail-closed secret validation.'
			]
		},
		{
			title: 'Warehouse Management System (WMS)',
			tech: ['Svelte', 'React Native', 'Express.js', 'PostgreSQL'],
			period: '2025 - Present',
			bullets: [
				'Developing a comprehensive full-stack WMS featuring a modular architecture and containerized infrastructure that supports planogram mapping as well as web and mobile service integration for distribution center operations.',
				'Building a Node.js/Express backend with a multi-module service architecture for web and mobile frontends, featuring a database, JWT authentication, and comprehensive logging.',
				'Developing a web SPA frontend using the Svelte framework for real-time planogram stock management, and handling interfaces across various service modules within a microservices ecosystem.',
				'Developing an Android mobile application using React Native for use by warehouse staff to place items into various planogram shelf locations.'
			]
		},
		{
			title: 'Network Topology Manager',
			tech: ['jQuery', 'Express.js', 'MongoDB'],
			period: '2024',
			bullets: [
				'Built web application for managing distributed switch data and tracking port device utilization with centralized database management.'
			]
		},
		{
			title: 'Warehouse Digital Infrastructure',
			tech: ['Proxmox VE', 'Jenkins', 'MariaDB', 'PostgreSQL', 'Linux'],
			period: '2022 - Present',
			bullets: [
				'Designed and maintained virtualized infrastructure supporting multiple business applications with NAS, database services, and 99.9% uptime across warehouse operations.',
				'Implemented Jenkins CI/CD pipeline automating application builds, tests, and deployments to production environments, reducing manual deployment time by 80%.',
				'Configured Jenkins jobs with Git webhooks for automated triggering on code commits, enabling continuous integration and rapid iteration cycles.',
				'Established deployment automation scripts for containerized applications, database migrations, and service orchestration on Proxmox VE infrastructure.'
			]
		},
		{
			title: 'Enterprise Inventory Management System (IMS)',
			tech: ['PHP', 'Bun', 'Hono', 'React Native', 'Kong'],
			period: '2020 - Present',
			bullets: [
				'Architected full-stack inventory system from monolith to microservices, digitizing manual processes and achieving 100% inventory digitalization.',
				'Built high-performance REST API with Bun + Hono integrated with a React Native mobile app for real-time stock operations with photo documentation.',
				'Implemented enterprise infrastructure with Kong API Gateway, Prometheus + Grafana monitoring, and Fluent Bit + Loki logging on Proxmox VE.'
			]
		}
	] as readonly ResumeProject[],
	certifications: [
		{
			name: 'CCNA: Introduction to Networks',
			issuer: 'Cisco Networking Academy',
			year: '2022'
		},
		{
			name: 'AWS Cloud Practitioner Essentials',
			issuer: 'AWS x IDS Digital College',
			year: '2025'
		}
	] as readonly ResumeCertification[],
	skillGroups: [
		{
			label: 'Languages',
			items: ['PHP', 'JavaScript', 'TypeScript', 'Node.js', 'Bun', 'C#', 'Python', 'Rust']
		},
		{
			label: 'Frameworks',
			items: ['Express.js', 'Hono', 'Laravel', 'React.js', 'Svelte', 'React Native']
		},
		{
			label: 'Databases',
			items: ['MySQL', 'PostgreSQL', 'MongoDB', 'MariaDB']
		},
		{
			label: 'DevOps & Infrastructure',
			items: [
				'Proxmox VE',
				'Jenkins',
				'Docker',
				'Podman',
				'Kong API Gateway',
				'Prometheus',
				'Grafana',
				'Grafana Loki',
				'Fluent Bit'
			]
		},
		{
			label: 'Development Roles',
			items: [
				'Full-Stack Developer',
				'Backend Developer',
				'DevOps Engineer',
				'Mobile Developer',
				'IT Support Specialist'
			]
		}
	] as readonly ResumeSkillGroup[]
} as const;
