<script lang="ts">
	let { titel, text }: { titel: string; text?: string } = $props();
</script>

<div class="leer" role="status">
	<span class="kreis" aria-hidden="true"></span>
	<strong>{titel}</strong>
	{#if text}<p>{text}</p>{/if}
</div>

<style>
	.leer {
		background: var(--flaeche);
		border: 1.5px dashed var(--farbe-linie);
		border-radius: var(--radius-karte);
		padding: 28px 20px;
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
		gap: 6px;
	}
	.kreis {
		width: 44px;
		height: 44px;
		border-radius: 50%;
		background: var(--akzent-hell);
		margin-bottom: 4px;
	}
	p {
		margin: 0;
		color: var(--text-leise);
		font-size: 14px;
	}
</style>
