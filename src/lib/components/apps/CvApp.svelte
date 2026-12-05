<script lang="ts">
	import { resume } from '#lib/data/resume';
	import PixelIcon from '#lib/components/ui/PixelIcon.svelte';
	import { resolve } from '$app/paths';

	function printCv() {
		window.print();
	}
</script>

<div class="cv">
	<div class="cv-toolbar">
		<button class="w95-button" onclick={printCv}>
			<PixelIcon name="document" size={16} />
			Print / Save as PDF
		</button>
		<a
			class="w95-button cv-download"
			href={resolve('/document/Resume.pdf' as '/')}
			download="Ridwan-Purwanto-Resume.pdf"
		>
			<PixelIcon name="document" size={16} />
			Download PDF
		</a>
		<span class="cv-hint">Tip: choose “Save as PDF” in the print dialog.</span>
	</div>

	<div class="cv-stage scroll-thin">
		<article class="cv-document">
			<header class="cv-header">
				<h1>{resume.name}</h1>
				<p class="cv-contact">
					{#each resume.links as link (link.label)}
						<a href={link.href} target="_blank" rel="external noopener noreferrer">
							{link.display}
						</a>
					{/each}
				</p>
			</header>

			<section class="cv-section">
				<h2>Education</h2>
				{#each resume.education as item (item.school)}
					<div class="cv-entry">
						<div class="cv-entry-head">
							<strong>{item.school}</strong>
							<span>{item.period}</span>
						</div>
						<div class="cv-entry-sub">
							<span>{item.degree}</span>
							<span>{item.location}</span>
						</div>
						<p class="cv-entry-note">Coursework: {item.coursework}</p>
					</div>
				{/each}
			</section>

			<section class="cv-section">
				<h2>Experience</h2>
				{#each resume.experience as item (item.role)}
					<div class="cv-entry">
						<div class="cv-entry-head">
							<strong>{item.role}</strong>
							<span>{item.period}</span>
						</div>
						<div class="cv-entry-sub">
							<span>{item.company}</span>
							<span>{item.location}</span>
						</div>
						<ul class="cv-bullets">
							{#each item.bullets as bullet (bullet)}
								<li>{bullet}</li>
							{/each}
						</ul>
					</div>
				{/each}
			</section>

			<section class="cv-section">
				<h2>Projects</h2>
				{#each resume.projects as project (project.title)}
					<div class="cv-entry">
						<div class="cv-entry-head">
							<strong>{project.title}</strong>
							<span>{project.period}</span>
						</div>
						<p class="cv-tech">{project.tech.join(', ')}</p>
						<ul class="cv-bullets">
							{#each project.bullets as bullet (bullet)}
								<li>{bullet}</li>
							{/each}
						</ul>
					</div>
				{/each}
			</section>

			<section class="cv-section">
				<h2>Certifications</h2>
				{#each resume.certifications as certification (certification.name)}
					<div class="cv-entry">
						<div class="cv-entry-head">
							<strong>{certification.name}</strong>
							<span>{certification.year}</span>
						</div>
						<p class="cv-entry-note">{certification.issuer}</p>
					</div>
				{/each}
			</section>

			<section class="cv-section">
				<h2>Technical Skills</h2>
				{#each resume.skillGroups as group (group.label)}
					<p class="cv-skill-row">
						<strong>{group.label}:</strong>
						{group.items.join(', ')}
					</p>
				{/each}
			</section>
		</article>
	</div>

	<div class="statusbar">
		<div class="statusbar-cell">Curriculum Vitae</div>
		<div class="statusbar-cell narrow">{resume.name}</div>
	</div>
</div>
