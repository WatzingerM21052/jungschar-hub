<script lang="ts">
	/* Jede selbst gebaute Funktion verweist auf das offizielle Jungschar-Angebot (Konzept Kap. 3). */
	let { name, url }: { name: string; url: string } = $props();
</script>

<p class="offiziell">
	Lieber das offizielle Angebot?
	<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- externer Link -->
	<a href={url} target="_blank" rel="noopener noreferrer">{name} ↗</a>
</p>

<style>
	.offiziell {
		margin: 0;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	a {
		font-weight: 700;
	}
</style>
