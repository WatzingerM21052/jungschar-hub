<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import FeedbackDialog from '#lib/components/FeedbackDialog.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { feedbackArten, type FeedbackArt } from '#lib/feedback.ts';
	import { ohneBasis } from '#lib/navigation.ts';

	/*
	 * Feedback & Kontakt (Rework P4, Spez. §5): drei Karten, jede öffnet ein
	 * Formular im Dialog. Keine Adresse erfinden, nichts speichern. Für „Fehler
	 * melden“ merkt sich die Seite den Pfad, von dem man kam (Ergänzung T4),
	 * die URL bleibt sauber. Beim Direktaufruf gilt `/feedback`.
	 */
	let herkunft = $state('/feedback');
	afterNavigate(({ from }) => {
		if (from?.url) herkunft = ohneBasis(from.url.pathname, resolve('/'));
	});

	let art = $state<FeedbackArt>('feedback');
	let offen = $state(false);

	function oeffnen(neu: FeedbackArt) {
		art = neu;
		offen = true;
	}
</script>

<svelte:head><title>Feedback & Kontakt · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	titel="Feedback & Kontakt"
	untertitel="Sag uns, was gut läuft, was hakt oder was du wissen willst."
/>

<InfoBox>In der Testversion wird nichts verschickt und nichts gespeichert.</InfoBox>

<ul class="karten">
	{#each feedbackArten as a (a.art)}
		<li>
			<button type="button" class="karte" aria-haspopup="dialog" onclick={() => oeffnen(a.art)}>
				<span class="icon"><Icon name={a.icon} groesse={24} /></span>
				<span class="text"><strong>{a.titel}</strong><span>{a.hinweis}</span></span>
				<Icon name="chevron-right" groesse={18} />
			</button>
		</li>
	{/each}
</ul>

<FeedbackDialog {art} bind:offen seite={herkunft} />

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
