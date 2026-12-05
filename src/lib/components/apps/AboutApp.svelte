<script lang="ts">
	import { profile, skills } from '#lib/data/profile';
	import { contactDetails, site, socialLinks } from '#lib/config/site';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import PixelIcon from '#lib/components/ui/PixelIcon.svelte';

	function openProjects() {
		void goto(resolve('/projects'));
	}

	function openBlog() {
		void goto(resolve('/blog'));
	}

	function openCv() {
		void goto(resolve('/cv'));
	}
</script>

<div style="display: flex; height: 100%; min-height: 0; flex-direction: column;">
	<div style="min-height: 0; flex: 1; overflow: auto; padding: 10px;">
		<div style="display: flex; flex-wrap: wrap; gap: 14px; align-items: flex-start;">
			<div class="panel-white" style="flex: 0 0 auto; padding: 3px;">
				<img
					class="pixelated"
					src={profile.photo}
					srcset={`${profile.photoSmall} 256w, ${profile.photo} 512w`}
					sizes="160px"
					width="160"
					height="160"
					alt="Portrait of Ridwan Purwanto"
					style="display: block; width: 160px; height: 160px; object-fit: cover;"
				/>
			</div>

			<div style="min-width: 260px; flex: 1;">
				<h1 style="margin: 0; font-size: 19px; font-weight: 700;">{profile.name}</h1>
				<p style="margin: 1px 0 10px; color: var(--w95-navy); font-weight: 700;">
					{profile.role}
				</p>
				{#each profile.bio as paragraph, index (index)}
					<p style="margin: 0 0 7px;">{paragraph}</p>
				{/each}

				<div style="display: flex; flex-wrap: wrap; gap: 4px; margin-top: 12px;">
					<button class="w95-button" onclick={openProjects}>
						<PixelIcon name="folder" size={16} />
						Projects
					</button>
					<button class="w95-button" onclick={openBlog}>
						<PixelIcon name="blog" size={16} />
						Blog
					</button>
					<button class="w95-button" onclick={openCv}>
						<PixelIcon name="document" size={16} />
						CV
					</button>
				</div>
			</div>
		</div>

		<fieldset class="w95-groupbox">
			<legend>Skills</legend>
			<div style="display: flex; flex-wrap: wrap; gap: 3px;">
				{#each skills as skill (skill)}
					<span class="w95-tag">{skill}</span>
				{/each}
			</div>
		</fieldset>

		<fieldset class="w95-groupbox">
			<legend>Connect</legend>
			<div style="display: flex; flex-wrap: wrap; gap: 4px;">
				{#each contactDetails as contact (contact.id)}
					<a
						class="w95-button"
						href={contact.href}
						target={contact.href.startsWith('mailto:') ? undefined : '_blank'}
						rel="external noopener noreferrer"
						style="text-decoration: none;"
					>
						<PixelIcon name={contact.icon} size={16} />
						{contact.label}
					</a>
				{/each}
			</div>
		</fieldset>

		<div class="hr-etched"></div>
		<p style="margin: 0; font-size: 11px; color: #303030;">
			© {new Date().getFullYear()}
			{site.title}.
			<a
				class="w95-link"
				href={socialLinks.github}
				target="_blank"
				rel="external noopener noreferrer"
			>
				Source on GitHub
			</a>
		</p>
	</div>

	<div class="statusbar">
		<div class="statusbar-cell">5 object(s)</div>
		<div class="statusbar-cell narrow">My Computer</div>
	</div>
</div>
