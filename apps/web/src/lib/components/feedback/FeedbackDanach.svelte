<script lang="ts">
	import { NOCH_NICHTS_VERSCHICKT } from '#lib/feedback.ts';

	/*
	 * „So geht's“ unter den Feedback-Formen (Design-Runde 13.12.). Beschreibt
	 * nur, was die App wirklich macht; keine Antwortzeiten versprechen.
	 */
</script>

<ol class="danach" aria-label="So geht's">
	<li><strong>Worum geht's?</strong> Tipp an, was du uns sagen willst.</li>
	<li>
		<strong>Schreiben</strong> Der Betreff steht schon da. Bei Fehlern kannst du die Seite und dein Gerät
		mitschicken.
	</li>
	<li>
		<strong>Absenden</strong>
		{NOCH_NICHTS_VERSCHICKT}
	</li>
</ol>

<style>
	.danach {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: var(--abstand-3);
		counter-reset: schritt;
	}
	li {
		counter-increment: schritt;
		display: grid;
		grid-template-columns: 28px minmax(0, 1fr);
		column-gap: 10px;
		align-items: start;
		font-size: var(--text-klein);
		line-height: 1.45;
		color: var(--text-leise);
	}
	li::before {
		content: counter(schritt);
		grid-row: 1 / 3;
		width: 28px;
		height: 28px;
		display: grid;
		place-items: center;
		border-radius: 50%;
		background: var(--akzent);
		color: var(--flaeche);
		font-weight: 700;
		font-size: 0.85rem;
	}
	strong {
		display: block;
		color: var(--text);
	}
	@media (max-width: 719px) {
		.danach {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
