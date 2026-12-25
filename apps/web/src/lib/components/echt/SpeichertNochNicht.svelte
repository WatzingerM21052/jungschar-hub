<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';

	/* Marke auf Seiten, die der Server noch nicht speichert. Fällt mit dem Anschluss des Bereichs weg. */
</script>

<p class="speichert-nicht">
	<Icon name="circle-info" groesse={18} />
	<span
		><strong>Speichert noch nicht.</strong> Was du hier einträgst, ist nach dem Neuladen weg.</span
	>
</p>

<style>
	p {
		display: flex;
		gap: 8px;
		align-items: center;
		width: fit-content;
		max-width: 100%;
		margin: 0 0 var(--abstand-3, 12px);
		padding: 6px 12px;
		border-radius: 999px;
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
		font-size: 0.875rem;
		line-height: 1.35;
	}
	p :global(svg) {
		flex: none;
	}
</style>
