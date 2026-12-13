<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import { feedbackArten, type FeedbackArt } from '#lib/feedback.ts';

	/* Feedback & Kontakt „Karten“: die bisherige Form (Rework P4, bis 13.12.). */
	let { onoeffnen }: { onoeffnen: (art: FeedbackArt) => void } = $props();
</script>

<InfoBox>In der Testversion wird nichts verschickt und nichts gespeichert.</InfoBox>

<ul class="karten">
	{#each feedbackArten as a (a.art)}
		<li>
			<button type="button" class="karte" aria-haspopup="dialog" onclick={() => onoeffnen(a.art)}>
				<span class="icon"><Icon name={a.icon} groesse={24} /></span>
				<span class="text"><strong>{a.titel}</strong><span>{a.hinweis}</span></span>
				<Icon name="chevron-right" groesse={18} />
			</button>
		</li>
	{/each}
</ul>

<style>
	/* Optik wie `UebersichtKarten` (Rework P3), hier als Knöpfe für die Dialoge. */
	.karten {
		list-style: none;
		margin: var(--abstand-4) 0 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-3);
	}
	@media (min-width: 960px) {
		.karten {
			grid-template-columns: repeat(3, minmax(0, 1fr));
			gap: var(--abstand-4);
		}
	}
	.karte {
		width: 100%;
		height: 100%;
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 72px;
		padding: var(--abstand-4);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition:
			background-color 0.15s,
			border-color 0.15s;
	}
	.karte:hover,
	.karte:focus-visible {
		border-color: var(--akzent);
		background: var(--akzent-hell);
	}
	.karte:focus-visible {
		outline: 2px solid var(--akzent);
		outline-offset: 2px;
	}
	.karte > :global(svg:last-child) {
		margin-left: auto;
		flex-shrink: 0;
		color: var(--text-leise);
	}
	.icon {
		width: 44px;
		height: 44px;
		flex-shrink: 0;
		border-radius: var(--radius-mittel);
		background: var(--akzent-hell);
		color: var(--text-stark);
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.text span {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
</style>
