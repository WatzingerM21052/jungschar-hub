<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import FeedbackDialog from '#lib/components/FeedbackDialog.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import FeedbackBriefkasten from '#lib/components/feedback/FeedbackBriefkasten.svelte';
	import FeedbackGespraech from '#lib/components/feedback/FeedbackGespraech.svelte';
	import FeedbackKarten from '#lib/components/feedback/FeedbackKarten.svelte';
	import FeedbackVordrucke from '#lib/components/feedback/FeedbackVordrucke.svelte';
	import { design } from '#lib/darstellung/designs.svelte.ts';
	import type { FeedbackArt } from '#lib/feedback.ts';

	/*
	 * Feedback & Kontakt (Rework P4, Spez. §5): drei Wege, jeder öffnet ein
	 * Formular im Dialog. Die Form wählt das Design `feedback` (13.12.).
	 * Für „Fehler melden“ merkt sich die Seite, von wo man kam (Ergänzung T4),
	 * als Muster ohne Kennungen, z. B. `/leitung/gruppe/[kind]`. Beim
	 * Direktaufruf gilt `/feedback`.
	 */
	let herkunft = $state('/feedback');
	afterNavigate(({ from }) => {
		if (from?.route.id) herkunft = from.route.id;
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
