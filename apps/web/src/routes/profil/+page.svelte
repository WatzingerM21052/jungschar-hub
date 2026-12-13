<script lang="ts">
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import ProfilSeitenWege from '#lib/components/ProfilSeitenWege.svelte';
	import ProfilAusweis from '#lib/components/profil/ProfilAusweis.svelte';
	import ProfilKarten from '#lib/components/profil/ProfilKarten.svelte';
	import ProfilSteckbrief from '#lib/components/profil/ProfilSteckbrief.svelte';
	import ProfilTuerschild from '#lib/components/profil/ProfilTuerschild.svelte';
	import { design } from '#lib/darstellung/designs.svelte.ts';
	import { eigeneGruppen, sichtbareGruppen } from '#lib/demo/auswahl.svelte.ts';
	import { kontoSicht, navRolle } from '#lib/demo/bereich.svelte.ts';
	import { familie, gruppenText } from '#lib/demo/familie.svelte.ts';
	import { ansichtVon, konten } from '#lib/demo/konten.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import type { ProfilDaten, ProfilZeile } from '#lib/profil.ts';

	/*
	 * Profil (Rework P4, Spez. §5): wer man ist, in welchen Gruppen, und die
	 * Familie. Keine doppelte Datenanzeige: Nur Namen und Gruppen, die
	 * Stammblätter werden verlinkt. „Deine Bereiche“ ist seit dem Struktur-Audit
	 * 30.11. (Nr. 7) weg: Dieselben Ziele stehen schon im Menü. Die Form wählt
	 * das Design `profil` (13.12.); berechnet wird hier, angezeigt in der Form.
	 */
	const konto = $derived(konten[ansichtVon(demo.hauptrolle, demo.ichId, demo.kontoId)]);
	// Nach Hauptrolle und Konto, nie nach der wirkenden Rolle (#79), wie die Navigation.
	const rolle = $derived(navRolle());
	const sicht = $derived(kontoSicht());
	const leitung = $derived(rolle === 'leitung' && sicht.leitung);
	// Leitung: die eigenen Gruppen; Verantwortliche ohne eigene Gruppe sehen alle.
	const gruppen = $derived.by((): ProfilZeile => {
		const eigene = eigeneGruppen().map((g) => g.name);
		if (eigene.length) return { titel: 'Gruppen', wert: eigene.join(', '), liste: eigene };
		const alle = sichtbareGruppen().map((g) => g.name);
		return alle.length
			? { titel: 'Gruppen', wert: `alle: ${alle.join(', ')}`, liste: alle }
			: { titel: 'Gruppen', wert: 'keine eigene Gruppe' };
	});
	// Jugendliche und Mitglieder ab 18 sind selbst das „Kind“ ihres Kontos.
	const selbst = $derived(rolle === 'jugend' ? familie.kinder[0] : undefined);
	const familienName = $derived(sicht.elternKonto?.name ?? familie.name);
	const mitFamilie = $derived(rolle !== 'jugend' && familie.kinder.length > 0);

	const daten = $derived<ProfilDaten>({
		name: konto.name,
		initialen: konto.initialen,
		farbe: konto.farbe,
		kontoart: konto.titel,
		zeilen: [
			{ titel: 'Kontoart', wert: konto.titel },
			...(leitung ? [gruppen] : selbst ? [{ titel: 'Gruppe', wert: gruppenText(selbst) }] : []),
			{ titel: 'E-Mail', wert: konto.email }
		],
		familienName: mitFamilie ? familienName : undefined,
		kinder: mitFamilie ? familie.kinder : []
	});

	const FORMEN = {
		ausweis: ProfilAusweis,
		tuerschild: ProfilTuerschild,
		steckbrief: ProfilSteckbrief,
		karten: ProfilKarten
	};
	const Form = $derived(FORMEN[design('profil') as keyof typeof FORMEN] ?? ProfilAusweis);
</script>

<svelte:head><title>Profil · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	titel="Profil"
	untertitel="Wer du im Jungschar-Hub bist, deine Gruppen und deine Familie."
/>
<ProfilSeitenWege aktuell="profil" />

<Form {daten} />
