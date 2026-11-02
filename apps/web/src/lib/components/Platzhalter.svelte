<script lang="ts">
	let { titel, text }: { titel: string; text: string } = $props();
</script>

<section class="platzhalter">
	<h1>{titel}</h1>
	<p>{text}</p>
</section>

<style>
	.platzhalter {
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		padding: var(--abstand-6);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		max-width: 640px;
	}
	h1 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 32px;
	}
	p {
		margin: 0;
		color: var(--text-leise);
	}
</style>
