<script lang="ts">
	/* Vorschlag der GL: gilt sofort, wartet auf die Eltern (Spez. §3.2). */
	let { vonName }: { vonName: string } = $props();
</script>

<span class="vorschlag">Vorschlag von {vonName} · gilt schon · wartet auf die Eltern</span>

<style>
	.vorschlag {
		display: inline-block;
		font-size: var(--text-etikett);
		font-weight: 700;
		line-height: 1.35;
		padding: 3px var(--abstand-2);
		border-radius: var(--radius-klein);
		background: var(--vorschlag-flaeche);
		color: var(--vorschlag-text);
		border: 1.5px dashed var(--vorschlag-rand);
	}
</style>
