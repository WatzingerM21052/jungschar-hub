<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import FeedbackDialog from '#lib/components/FeedbackDialog.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import FeedbackBriefkasten from '#lib/components/feedback/FeedbackBriefkasten.svelte';
	import FeedbackGespraech from '#lib/components/feedback/FeedbackGespraech.svelte';
	import FeedbackKarten from '#lib/components/feedback/FeedbackKarten.svelte';
	import FeedbackVordrucke from '#lib/components/feedback/FeedbackVordrucke.svelte';
	import { design } from '#lib/darstellung/designs.svelte.ts';
	import type { FeedbackArt } from '#lib/feedback.ts';
	import { ohneBasis } from '#lib/navigation.ts';

	/*
	 * Feedback & Kontakt (Rework P4, Spez. §5): drei Wege, jeder öffnet ein
	 * Formular im Dialog. Die Form wählt das Design `feedback` (13.12.).
	 * Keine Adresse erfinden, nichts speichern. Für „Fehler melden“ merkt sich
	 * die Seite den Pfad, von dem man kam (Ergänzung T4), die URL bleibt sauber. Beim Direktaufruf gilt `/feedback`.
	 */
	let herkunft = $state('/feedback');
	afterNavigate(({ from }) => {
		if (from?.url) herkunft = ohneBasis(from.url.pathname, resolve('/'));
	});

	let art = $state<FeedbackArt>('feedback');
	let offen = $state(false);

	const FORMEN = {
		briefkasten: FeedbackBriefkasten,
		schreibtisch: FeedbackVordrucke,
		gespraech: FeedbackGespraech,
		karten: FeedbackKarten
	};
	const Form = $derived(FORMEN[design('feedback') as keyof typeof FORMEN] ?? FeedbackBriefkasten);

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

<Form onoeffnen={oeffnen} />

<FeedbackDialog {art} bind:offen seite={herkunft} />
