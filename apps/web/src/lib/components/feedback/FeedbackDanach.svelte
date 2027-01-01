<script lang="ts">
	import { nachDemSenden } from '#lib/feedback.ts';

	/* Unter den Feedback-Formen nur, was nach dem Absenden passiert. Keine Antwortzeiten versprechen. */
</script>

<p>{nachDemSenden()}</p>

<style>
	p {
		margin: 0;
		color: var(--text-leise);
		font-size: var(--text-klein);
		text-align: center;
	}
</style>
