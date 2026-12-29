<script lang="ts">
	import { randVerlauf } from '#lib/randVerlauf.ts';
	import { asset, resolve } from '$app/paths';
	import { abzeichenBild } from '#lib/bilder.ts';
	import Icon from '#lib/components/Icon.svelte';
	import Namensmarke from '#lib/components/Namensmarke.svelte';
	import Materialkiste from '#lib/components/material/Materialkiste.svelte';
	import TerminDetail from '#lib/components/kalender/TerminDetail.svelte';
	import {
		kistenGruppen,
		kistenGruppeWaehlen,
		kistenInhalt
	} from '#lib/demo/materialkiste.svelte.ts';
	import type { KalenderTermin } from '#lib/demo/termine.ts';
	import { demo, glRechtFehlt } from '#lib/demo/zustand.svelte.ts';
	import { formatUhrzeit, mehrzahl } from '#lib/format.ts';
	import { arbeitsjahrBeginn } from '#lib/gruppe/anwesenheitJahr.ts';
	import {
		geburtstageBald,
		letzteStunden,
		naechsteStunde,
		stundeOhneAnwesenheit,
		zeitstreifen
	} from '#lib/gruppe/ueberblick.ts';
	import { anzeigeNamen } from '#lib/namen.ts';
	import type { GruppenQuelle } from '#lib/gruppe/quelle.ts';

	/*
	 * Überblick der Gruppe als Lagebild (Entwurf 5.12., User: „Überblick
	 * entdoppeln“): Er zeigt, was ansteht, und führt in die Reiter. Keine
	 * Liste, die ein Reiter schon hat (die Kinderliste steht unter „Kinder“,
	 * die Punkte unter „Anwesenheit“, die Abzeichen unter „Abzeichen“).
	 *
	 * - Stundenkarte: nächste Gruppenstunde mit Szene, darin die nächsten zwei
	 *   Wochen als Tagesleiste (Termin öffnet die Details, dort auch Absagen).
	 * - Gerade wichtig: nur wenn etwas ansteht, je Zeile ein Handlungswort.
	 * - Kacheln als Wegweiser, je eine Zahl mit kleiner Grafik. Die Materialkiste
	 *   öffnet als Dialog, gleich mit der Kiste dieser Gruppe.
	 * - Zuletzt in der Gruppe: drei jüngste Ereignisse aus vorhandenen Daten
	 *   (Anwesenheit, Abzeichen, Aufnahmen), Kinder nur mit Vorname + Initial.
	 */
	type Teil = 'anwesenheit' | 'kinder' | 'abzeichen' | 'aufnehmen';
	let {
		quelle,
		heute,
		aufnehmen,
		onteil
	}: {
		quelle: GruppenQuelle;
		heute: string;
		/** Offene Anfragen, nur wenn man die Gruppe verwalten darf (sonst keine Kachel). */
		aufnehmen?: { neu: number; wechsel: number };
		onteil: (teil: Teil) => void;
	} = $props();

	const uid = $props.id();
	const kinder = $derived(quelle.kinder);
	const namen = $derived(anzeigeNamen(kinder));
	const tage = $derived(zeitstreifen(quelle.termine, quelle.id, heute));
	const naechste = $derived(naechsteStunde(quelle.termine, quelle.id, heute));
	const naechsteAbgesagt = $derived(!!naechste && quelle.abgesagt.includes(naechste.id));
	const stunden = $derived(letzteStunden(quelle.termine, quelle.anwesenheit, quelle.id, heute));
	const ohneAnwesenheit = $derived(
		!quelle.darf.abhaken
			? undefined
			: stundeOhneAnwesenheit(quelle.termine, quelle.anwesenheit, quelle.id, heute)
	);
	const geburtstage = $derived(geburtstageBald(kinder, heute));
	const geburtstagsTage = $derived(new Set(geburtstage.map((g) => g.tag)));
	const offen = $derived(aufnehmen ? aufnehmen.neu + aufnehmen.wechsel : 0);
	const wichtig = $derived((ohneAnwesenheit ? 1 : 0) + (offen > 0 ? 1 : 0) + geburtstage.length);

	/* Datum und Text */
	const alsDatum = (tag: string) => new Date(`${tag.slice(0, 10)}T12:00`);
	const tageBis = (tag: string) =>
		Math.round((alsDatum(tag).getTime() - alsDatum(heute).getTime()) / 86_400_000);
	const WOCHENTAGE = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
	const monatKurz = new Intl.DateTimeFormat('de-AT', { month: 'short' });
	const langDatum = new Intl.DateTimeFormat('de-AT', {
		weekday: 'long',
		day: 'numeric',
		month: 'long'
	});
	const kurzDatum = new Intl.DateTimeFormat('de-AT', {
		weekday: 'short',
		day: 'numeric',
		month: 'short'
	});
	function wannText(tag: string): string {
		const t = tageBis(tag);
		if (t === 0) return 'heute';
		if (t === 1) return 'morgen';
		return `in ${t} Tagen`;
	}
	const ohneGruppe = (titel: string) =>
		titel.endsWith(` ${quelle.name}`) ? titel.slice(0, -quelle.name.length - 1) : titel;
	const isoTag = (zeit: number) => {
		const d = new Date(zeit);
		return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
	};
	const kurzName = (voll?: string) => {
		if (!voll) return 'Ein Kind';
		const teile = voll.split(' ');
		const nach = teile.length > 1 ? teile.at(-1) : undefined;
		return nach ? `${teile[0]} ${nach.slice(0, 1)}.` : teile[0];
	};

	/* Kachel Anwesenheit: Kinder je Stunde der letzten (bis zu vier) Stunden. */
	const kinderIds = $derived(new Set(kinder.map((k) => k.id)));
	const proStunde = $derived(
		stunden.map((s) => (quelle.anwesenheit[s.id] ?? []).filter((id) => kinderIds.has(id)).length)
	);
	const schnitt = $derived(
		proStunde.length ? Math.round(proStunde.reduce((a, b) => a + b, 0) / proStunde.length) : 0
	);
	const balkenMax = $derived(Math.max(1, kinder.length, ...proStunde));

	/* Kachel Abzeichen: Arbeitsjahr ab 1. September. */
	const jahrBeginn = $derived(arbeitsjahrBeginn(heute));
	type Vergabe = { id: string; datum: string; n: number };
	const vergaben = $derived.by((): Vergabe[] => {
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- nur für die Rechnung, kein Zustand
		const je = new Map<string, Vergabe>();
		for (const k of kinder)
			for (const a of quelle.abzeichen[k.id] ?? []) {
				if (a.datum < jahrBeginn) continue;
				const schluessel = `${a.id}|${a.datum}`;
				const v = je.get(schluessel) ?? { id: a.id, datum: a.datum, n: 0 };
				v.n++;
				je.set(schluessel, v);
			}
		return [...je.values()].sort((a, b) => b.datum.localeCompare(a.datum));
	});
	const abzeichenSumme = $derived(vergaben.reduce((a, v) => a + v.n, 0));
	const artVon = (id: string) => quelle.katalog.find((x) => x.id === id);
	const letzteArt = $derived(vergaben[0] ? artVon(vergaben[0].id) : undefined);

	/* Zuletzt in der Gruppe: nur Ereignisse mit vorhandenen Daten. */
	type Ereignis = {
		id: string;
		tag: string;
		art: 'anwesenheit' | 'abzeichen' | 'aufnahme';
		titel: string;
		zusatz: string;
	};
	const ereignisse = $derived.by((): Ereignis[] => {
		const liste: Ereignis[] = stunden.map((s, i) => ({
			id: `a-${s.id}`,
			tag: s.start.slice(0, 10),
			art: 'anwesenheit',
			titel: 'Anwesenheit eingetragen',
			zusatz: `${mehrzahl(proStunde[i], 'Kind', 'Kinder')} da`
		}));
		for (const v of vergaben) {
			const art = artVon(v.id);
			if (!art) continue;
			liste.push({
				id: `z-${v.id}-${v.datum}`,
				tag: v.datum,
				art: 'abzeichen',
				titel: art.titel,
				zusatz: `an ${mehrzahl(v.n, 'Kind', 'Kinder')}`
			});
		}
		for (const e of demo.protokoll) {
			const neu = e.aktion === 'anmeldung-bestaetigt' && (e.gruppeIds ?? []).includes(quelle.id);
			const wechsel = e.aktion === 'wechsel-angenommen' && e.gruppeId === quelle.id;
			if (!neu && !wechsel) continue;
			liste.push({
				id: `p-${e.id}`,
				tag: isoTag(e.zeit),
				art: 'aufnahme',
				titel: `${kurzName(e.kindName)} ${neu ? 'aufgenommen' : 'gewechselt'}`,
				zusatz: neu ? 'neu in der Gruppe' : 'aus einer anderen Gruppe'
			});
		}
		return liste
			.filter((e) => e.tag <= heute)
			.sort((a, b) => b.tag.localeCompare(a.tag))
			.slice(0, 3);
	});

	/* Materialkiste: nur, wer sie in der App sehen darf (`kistenGruppen`). */
	const mitKiste = $derived(kistenGruppen().some((g) => g.id === quelle.id));
	const dinge = $derived(kistenInhalt(quelle.id).length);
	let kisteOffen = $state(false);
	function kisteOeffnen() {
		kistenGruppeWaehlen(quelle.id);
		kisteOffen = true;
	}

	/* Termin-Details (dort auch Absagen und Bearbeiten). */
	let detail = $state<KalenderTermin | null>(null);
	let detailOffen = $state(false);
	function oeffnen(t: KalenderTermin) {
		detail = t;
		detailOffen = true;
	}
	const detailAktuell = $derived(
		detail ? (quelle.termine.find((t) => t.id === detail!.id) ?? null) : null
	);
</script>

<div class="raum">
	<section class="held" aria-labelledby="held-{uid}">
		<div class="held-oben">
			<svg
				class="szene"
				viewBox="0 0 760 170"
				preserveAspectRatio="xMaxYMax slice"
				aria-hidden="true"
			>
				<path
					class="sterne"
					d="M406.2 12.6h0M478.2 15.9h0M329.9 31.7h0M713.1 57.2h0M644.3 20.2h0M541.5 23.7h0M377.7 12.8h0M396.5 65.4h0M673.0 57.6h0M660.2 18.4h0M439.4 46.1h0M629.4 60.7h0M696.0 11.5h0M572.6 49.0h0M527.7 17.4h0M513.1 11.7h0M720.6 61.4h0M546.4 25.2h0M709.0 42.6h0M697.0 60.3h0M528.8 32.5h0M569.5 33.6h0M372.6 25.5h0M665.7 8.8h0M320.8 46.1h0M426.2 40.2h0"
				/>
				<circle class="hof" cx="650" cy="40" r="34" />
				<circle class="gestirn" cx="650" cy="40" r="17" />
				<path class="krater" d="M644 36h0M656 44h0M651 32h0M646 47h0" />
				<path class="huegel-0" d="M0 118C140 92 260 108 380 96S620 80 760 100V170H0z" />
				<path
					class="fernwald"
					d="M300 109.4l2.8-9.3 2.8 9.3zM309 108.8l3.9-13.0 3.9 13.0zM318 108.8l2.7-8.9 2.7 8.9zM327 109.1l3.1-10.4 3.1 10.4zM336 111.0l2.5-8.5 2.5 8.5zM345 110.2l2.5-8.2 2.5 8.2zM354 108.4l3.7-12.3 3.7 12.3zM363 108.9l1.9-6.4 1.9 6.4zM372 110.5l3.4-11.4 3.4 11.4zM381 109.3l2.3-7.7 2.3 7.7zM390 109.8l2.2-7.2 2.2 7.2zM399 110.8l1.9-6.3 1.9 6.3zM408 111.8l3.7-12.3 3.7 12.3zM417 111.8l3.3-11.1 3.3 11.1zM426 109.2l1.8-6.1 1.8 6.1zM435 111.1l3.8-12.8 3.8 12.8zM444 111.8l2.7-8.9 2.7 8.9zM453 111.3l3.1-10.3 3.1 10.3zM462 108.8l2.4-8.1 2.4 8.1zM471 108.5l2.7-9.1 2.7 9.1zM480 111.8l2.6-8.7 2.6 8.7zM489 108.0l2.5-8.3 2.5 8.3zM498 108.7l1.9-6.3 1.9 6.3zM507 109.5l3.4-11.5 3.4 11.5zM516 108.4l2.4-8.0 2.4 8.0zM525 109.7l3.9-12.9 3.9 12.9zM534 108.2l2.2-7.5 2.2 7.5zM543 108.7l1.9-6.4 1.9 6.4zM552 108.6l3.2-10.7 3.2 10.7zM561 110.0l1.9-6.3 1.9 6.3zM570 112.0l2.3-7.7 2.3 7.7zM579 110.1l2.1-6.9 2.1 6.9zM588 109.6l3.4-11.4 3.4 11.4zM597 109.9l3.9-12.9 3.9 12.9zM606 109.6l2.3-7.7 2.3 7.7zM615 109.7l1.9-6.3 1.9 6.3zM624 111.6l2.3-7.7 2.3 7.7zM633 110.0l3.5-11.8 3.5 11.8zM642 109.0l1.9-6.2 1.9 6.2zM651 108.8l2.3-7.7 2.3 7.7zM660 111.5l2.3-7.6 2.3 7.6zM669 108.2l2.1-7.0 2.1 7.0zM678 110.3l3.8-12.5 3.8 12.5zM687 109.6l3.9-12.9 3.9 12.9zM696 110.6l3.7-12.3 3.7 12.3zM705 111.0l3.4-11.5 3.4 11.5zM714 108.4l2.9-9.5 2.9 9.5zM723 111.5l2.2-7.5 2.2 7.5zM732 111.7l3.7-12.3 3.7 12.3zM741 110.6l2.5-8.4 2.5 8.4zM750 110.6l3.5-11.6 3.5 11.6zM759 110.1l3.5-11.7 3.5 11.7z"
				/>
				<path class="huegel-1" d="M0 128 C120 100 230 118 340 104 S560 100 760 114 V170 H0z" />
				<!-- Jungscharheim am Abend: Ziegeldach, Putz, Sockel, Licht in den Fenstern -->
				<path class="wand" d="M526 80h100v54H526z" />
				<path class="wandschatten" d="M526 80h100v7H526zM606 80h20v54h-20z" />
				<path class="sockel" d="M524 126h104v8H524z" />
				<path class="dach" d="M514 82l14-34h96l14 34z" />
				<path
					class="ziegel"
					d="M526.0 52q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0M524.5 58q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0M523.0 64q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0M521.5 70q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0M520.0 76q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0q3 3 6 0"
				/>
				<path class="first" d="M527 48.5h98M513 82h126" />
				<path class="dach" d="M598 50V30h12v20z" />
				<path class="first" d="M596 30h16" />
				<path class="rauch" d="M604 26c-5-7 6-9 1-17" />
				<rect class="rahmen" x="534.5" y="90.5" width="17" height="19" rx="1.5" /><rect
					class="licht"
					x="536"
					y="92"
					width="14"
					height="16"
				/>
				<rect class="rahmen" x="592.5" y="90.5" width="17" height="19" rx="1.5" /><rect
					class="licht"
					x="594"
					y="92"
					width="14"
					height="16"
				/>
				<path class="kreuz" d="M543 92v16M536 100h14M601 92v16M594 100h14" />
				<path class="tuer" d="M562 134V96q10-8 20 0v38z" />
				<path class="licht" d="M565 134V98q7-6 14 0v36z" />
				<path
					class="schein"
					d="M560 134h24l26 36h-84zM530 134h26l-6 14h-32zM588 134h26l12 14h-32z"
				/>
				<path
					class="stamm"
					d="M422.5 128h3v8h-3zM446.5 131h3v8h-3zM472.5 128h3v8h-3zM674.5 127h3v8h-3zM698.5 130h3v8h-3zM726.5 128h3v8h-3zM746.5 132h3v8h-3z"
				/>
				<path
					class="baum"
					d="M424 88L428.4 96.6L426.4 94.6L430.8 105.1L427.7 103.1L433.2 113.7L429.0 111.7L435.6 122.2L430.4 120.2L438.0 130.8L431.7 128.8L424 130ZM448 75L453.2 86.5L450.9 84.5L456.4 98.1L452.6 96.1L459.7 109.6L454.4 107.6L462.9 121.1L456.2 119.1L466.1 132.7L458.0 130.7L448 133ZM474 94L478.1 101.4L476.2 99.4L480.2 108.9L477.4 106.9L482.2 116.3L478.5 114.3L484.3 123.8L479.7 121.8L486.4 131.2L480.8 129.2L474 130ZM676 77L680.9 87.4L678.7 85.4L683.8 97.8L680.3 95.8L686.7 108.2L681.9 106.2L689.6 118.7L683.5 116.7L692.6 129.1L685.1 127.1L676 129ZM700 64L705.7 77.4L703.2 75.4L709.5 90.8L705.2 88.8L713.2 104.2L707.3 102.2L717.0 117.6L709.3 115.6L720.7 131.0L711.4 129.0L700 132ZM728 84L732.6 93.3L730.5 91.3L735.2 102.6L732.0 100.6L737.8 111.9L733.4 109.9L740.4 121.2L734.8 119.2L743.0 130.5L736.2 128.5L728 130ZM748 74L753.3 85.9L750.9 83.9L756.7 97.8L752.8 95.8L760.0 109.7L754.6 107.7L763.3 121.6L756.4 119.6L766.6 133.5L758.3 131.5L748 134Z"
				/>
				<path
					class="baumlicht"
					d="M424 88L419.6 96.6L421.6 94.6L417.2 105.1L420.3 103.1L414.8 113.7L419.0 111.7L412.4 122.2L417.6 120.2L410.0 130.8L416.3 128.8L424 130ZM448 75L442.8 86.5L445.1 84.5L439.6 98.1L443.4 96.1L436.3 109.6L441.6 107.6L433.1 121.1L439.8 119.1L429.9 132.7L438.0 130.7L448 133ZM474 94L469.9 101.4L471.8 99.4L467.8 108.9L470.6 106.9L465.8 116.3L469.5 114.3L463.7 123.8L468.3 121.8L461.6 131.2L467.2 129.2L474 130ZM676 77L671.1 87.4L673.3 85.4L668.2 97.8L671.7 95.8L665.3 108.2L670.1 106.2L662.4 118.7L668.5 116.7L659.4 129.1L666.9 127.1L676 129ZM700 64L694.3 77.4L696.8 75.4L690.5 90.8L694.8 88.8L686.8 104.2L692.7 102.2L683.0 117.6L690.7 115.6L679.3 131.0L688.6 129.0L700 132ZM728 84L723.4 93.3L725.5 91.3L720.8 102.6L724.0 100.6L718.2 111.9L722.6 109.9L715.6 121.2L721.2 119.2L713.0 130.5L719.8 128.5L728 130ZM748 74L742.7 85.9L745.1 83.9L739.3 97.8L743.2 95.8L736.0 109.7L741.4 107.7L732.7 121.6L739.6 119.6L729.4 133.5L737.7 131.5L748 134Z"
				/>
				<path class="huegel-2" d="M0 146 C150 130 300 142 450 138 S650 130 760 140 V170 H0z" />
				<path class="weg" d="M561 135q-6 16-40 35h62q12-20-1-35z" />
				<path
					class="zaun"
					d="M636 140v-13M652 139v-13M668 139v-13M684 139v-13M632 130h58M632 135h58"
				/>
				<path
					class="halme"
					d="M497.6 157.8q0-3 -0.9-6.8M726.8 141.9q0-3 1.9-6.9M507.9 141.2q0-3 1.6-4.4M736.1 157.3q0-3 -1.8-4.5M482.7 154.8q0-3 1.0-6.8M166.1 140.1q0-3 1.7-4.0M666.1 143.0q0-3 1.2-6.3M667.2 154.3q0-3 1.5-4.6M510.3 148.6q0-3 1.6-6.3M358.3 153.7q0-3 -1.9-4.1M451.8 152.7q0-3 1.5-5.8M105.5 149.4q0-3 1.1-5.6M8.0 161.8q0-3 1.3-4.3M413.0 149.9q0-3 1.1-4.9M177.6 152.7q0-3 1.9-4.3M87.0 156.1q0-3 1.5-5.5M329.8 162.3q0-3 1.1-4.2M669.8 145.1q0-3 -0.8-6.5M321.1 160.8q0-3 -1.3-6.6M134.0 143.9q0-3 -0.0-5.0M411.8 163.5q0-3 0.8-4.0M237.0 154.2q0-3 -0.1-6.1M368.0 142.0q0-3 -1.0-6.5M271.2 159.9q0-3 1.9-5.9M514.3 155.8q0-3 -0.7-6.7M354.9 163.7q0-3 -0.8-6.6M598.0 155.9q0-3 -0.2-4.4M586.0 149.4q0-3 0.6-4.4M62.7 143.7q0-3 1.2-4.5M685.5 149.7q0-3 0.3-5.1M471.8 142.4q0-3 -0.4-6.8M136.6 157.0q0-3 -0.7-4.9M17.6 140.5q0-3 1.8-6.5M608.8 161.0q0-3 1.8-4.5M444.0 152.9q0-3 0.3-6.8M577.8 165.2q0-3 -1.5-6.0M513.3 159.4q0-3 0.5-6.5M230.2 164.1q0-3 -0.4-5.8M681.6 158.3q0-3 -0.8-4.7M248.2 156.3q0-3 2.0-6.7M304.2 150.4q0-3 1.3-4.9M312.8 140.3q0-3 -1.3-5.6M526.9 156.0q0-3 -0.5-6.9M473.7 144.1q0-3 -1.7-6.9M750.7 163.9q0-3 0.4-4.9M69.4 146.7q0-3 -1.1-6.8M678.3 160.2q0-3 -1.4-4.7M227.4 164.6q0-3 -1.3-6.4M517.3 154.2q0-3 1.8-4.8M398.5 144.1q0-3 -1.6-4.1M240.6 143.2q0-3 -1.8-7.0M219.7 163.1q0-3 0.8-6.2M497.9 164.8q0-3 1.5-6.2M425.6 158.0q0-3 0.9-5.7M381.9 144.0q0-3 1.4-5.5M51.5 144.4q0-3 1.5-4.8M297.4 157.7q0-3 1.4-5.0M294.0 151.0q0-3 -1.9-6.6M14.4 165.0q0-3 -1.4-4.5M644.9 161.4q0-3 -1.1-5.7M362.3 158.7q0-3 -1.3-6.5M757.3 158.4q0-3 1.7-6.8M288.4 162.0q0-3 1.3-5.8M81.4 156.1q0-3 1.6-4.9M491.6 163.3q0-3 0.4-4.1M480.3 146.6q0-3 1.4-6.0M233.6 163.3q0-3 0.5-5.0M634.0 163.2q0-3 1.6-6.6M500.3 158.2q0-3 0.4-5.6M750.5 149.2q0-3 -1.7-6.1M378.5 154.2q0-3 0.4-4.7M152.6 141.9q0-3 1.1-6.7M529.5 143.0q0-3 1.9-6.5M387.1 140.0q0-3 1.4-5.9M472.9 140.5q0-3 0.9-4.1M363.3 143.8q0-3 -0.6-6.7M568.8 161.2q0-3 -0.8-5.2M459.7 140.9q0-3 -0.4-6.9M573.1 162.4q0-3 -0.8-6.1M599.5 158.3q0-3 -0.3-4.5M13.6 163.1q0-3 1.7-4.8M574.4 150.6q0-3 0.5-6.5M244.1 156.1q0-3 -1.0-5.5M22.9 146.9q0-3 -0.9-6.7M100.6 159.7q0-3 -1.7-7.0M126.2 142.4q0-3 -1.2-6.8M508.3 163.2q0-3 -0.0-4.3M258.8 151.8q0-3 2.0-4.5M185.6 161.9q0-3 -1.5-6.9M225.4 154.7q0-3 0.6-6.7M57.5 162.0q0-3 -1.3-6.2M20.7 159.9q0-3 -1.3-4.6M26.5 148.4q0-3 -0.7-6.9M461.2 149.5q0-3 2.0-4.5M163.4 164.9q0-3 1.8-6.1M743.8 141.5q0-3 1.6-6.1M507.7 161.9q0-3 -1.6-4.6M104.7 152.4q0-3 0.2-5.6M275.3 159.3q0-3 1.4-6.3M28.8 144.0q0-3 -1.1-4.7M436.1 145.1q0-3 0.5-5.0M276.4 158.4q0-3 1.8-4.6M264.7 165.5q0-3 -1.1-4.1M145.3 161.5q0-3 0.9-6.8M378.0 141.1q0-3 -0.8-6.2M298.5 143.6q0-3 -0.5-5.4M270.5 151.6q0-3 -1.5-4.1M595.6 159.0q0-3 -0.3-4.3M224.6 154.5q0-3 1.6-5.4M740.0 153.7q0-3 -1.3-5.8M456.1 155.6q0-3 0.9-4.1M332.1 160.8q0-3 -1.4-4.1M139.1 147.4q0-3 -0.3-4.9M482.1 144.4q0-3 -0.6-6.0M413.7 164.9q0-3 1.7-4.8M254.7 154.0q0-3 0.2-5.1M655.6 145.1q0-3 -0.1-4.4M671.1 155.5q0-3 2.0-4.4M540.4 155.5q0-3 -1.8-6.5M664.4 142.1q0-3 1.8-6.4"
				/>
				<!-- Kinder kommen zur Gruppenstunde (24.12.): `tools/bildwelt/einzelszenen.mjs` -->
				<image href={asset('bilder/szenen/gruppenstunde.svg')} width="760" height="170" />
			</svg>
			<div class="held-kopf">
				{#if naechste}
					<span class="kalenderblatt" aria-hidden="true">
						<span class="kb-wt">{WOCHENTAGE[alsDatum(naechste.start).getDay()]}</span>
						<span class="kb-zahl">{Number(naechste.start.slice(8, 10))}</span>
						<span class="kb-monat">{monatKurz.format(alsDatum(naechste.start))}</span>
					</span>
					<div class="held-text">
						<h2 class="ueberzeile" id="held-{uid}">
							{tageBis(naechste.start) === 0
								? 'Heute Gruppenstunde'
								: `Nächste Gruppenstunde\u00a0· ${wannText(naechste.start)}`}
						</h2>
						{#if quelle.darf.termine}
							<button
								type="button"
								class="held-titel"
								aria-haspopup="dialog"
								onclick={() => oeffnen(naechste)}>{naechste.titel}</button
							>
						{:else}
							<p class="held-titel">{naechste.titel}</p>
						{/if}
						<p class="held-info">
							<span class="unsichtbar">{langDatum.format(alsDatum(naechste.start))}, </span>
							{formatUhrzeit(naechste.start)}{naechste.ende
								? `–${formatUhrzeit(naechste.ende)}`
								: ''} ·
							{naechste.ort}{naechste.hinweis ? ` · ${naechste.hinweis}` : ''}
						</p>
						{#if naechsteAbgesagt}<span class="abgesagt">Abgesagt</span>{/if}
					</div>
				{:else}
					<div class="held-text">
						<h2 class="ueberzeile" id="held-{uid}">Nächste Gruppenstunde</h2>
						<p class="held-titel ruhig-titel">Noch nichts geplant</p>
					</div>
				{/if}
			</div>
			<div class="held-knoepfe">
				{#if naechste && quelle.darf.termine}
					<button type="button" class="held-knopf haupt" onclick={() => oeffnen(naechste)}
						>Termin öffnen</button
					>
				{/if}
				{#if quelle.darf.termine && !glRechtFehlt('planen')}
					<a class="held-knopf" href="{resolve('/kalender')}?neu">Termin anlegen</a>
				{/if}
			</div>
		</div>

		<div class="leiste">
			<div class="leiste-kopf">
				<h3 id="leiste-{uid}">Die nächsten zwei Wochen</h3>
				<span class="legende" aria-hidden="true">
					<span><i class="l-stunde"></i>Termin</span>
					<span><i class="l-feiertag"></i>Feiertag</span>
					{#if geburtstage.length}<span><i class="l-geburtstag"></i>Geburtstag</span>{/if}
				</span>
			</div>
			<ol {@attach randVerlauf} class="tage" aria-label="Die nächsten {tage.length} Tage">
				{#each tage as t (t.tag)}
					{@const erster = t.termine[0]}
					{@const datum = alsDatum(t.tag)}
					{@const istHeute = t.tag === heute}
					<li
						class="tag"
						class:heute={istHeute}
						class:wochenende={[0, 6].includes(datum.getDay())}
						aria-current={istHeute ? 'date' : undefined}
					>
						<span class="wt" aria-hidden="true"
							>{istHeute
								? 'heute'
								: t.monatsbeginn
									? monatKurz.format(datum)
									: WOCHENTAGE[datum.getDay()]}</span
						>
						{#if erster}
							<button
								type="button"
								class="zahl mit"
								class:naechste={erster.id === naechste?.id}
								class:abgesagt={quelle.abgesagt.includes(erster.id)}
								disabled={!quelle.darf.termine}
								aria-haspopup="dialog"
								aria-label="{ohneGruppe(erster.titel)} um {formatUhrzeit(
									erster.start
								)}, {langDatum.format(datum)}{t.termine.length > 1
									? ` und ${t.termine.length - 1} weitere`
									: ''}"
								onclick={() => oeffnen(erster)}>{datum.getDate()}</button
							>
						{:else}
							<span class="zahl" class:feiertag={!!t.feiertag} title={t.feiertag}
								>{datum.getDate()}</span
							>
						{/if}
						{#if geburtstagsTage.has(t.tag)}<i class="punkt-geburtstag" aria-hidden="true"></i>{/if}
						<span class="unsichtbar"
							>{istHeute ? 'Heute, ' : ''}{langDatum.format(datum)}{t.feiertag
								? `, ${t.feiertag}`
								: ''}{erster ? '' : ', nichts geplant'}{geburtstagsTage.has(t.tag)
								? ', Geburtstag'
								: ''}</span
						>
					</li>
				{/each}
			</ol>
		</div>
	</section>

	{#if wichtig > 0}
		<section class="wichtig" aria-labelledby="wichtig-{uid}">
			<div class="titelzeile">
				<h2 id="wichtig-{uid}">Gerade wichtig</h2>
				<span class="leise">{mehrzahl(wichtig, 'Sache', 'Sachen')}</span>
			</div>
			<ul class="wichtig-liste">
				{#if ohneAnwesenheit}
					<li>
						<button type="button" class="wichtig-zeile rot" onclick={() => onteil('anwesenheit')}>
							<span class="symbol" aria-hidden="true"
								><Icon name="clipboard-list" groesse={20} /></span
							>
							<span class="wz-text"
								><b>Anwesenheit fehlt</b><span class="leise"
									>{ohneGruppe(ohneAnwesenheit.titel)}, {kurzDatum.format(
										alsDatum(ohneAnwesenheit.start)
									)}</span
								></span
							>
							<span class="tun">Eintragen</span>
						</button>
					</li>
				{/if}
				{#if aufnehmen && offen > 0}
					<li>
						<button type="button" class="wichtig-zeile ocker" onclick={() => onteil('aufnehmen')}>
							<span class="symbol" aria-hidden="true"><Icon name="mail" groesse={20} /></span>
							<span class="wz-text"
								><b>{mehrzahl(offen, 'Anfrage', 'Anfragen')}</b><span class="leise"
									>{offen === 1 ? 'wartet' : 'warten'} auf euch</span
								></span
							>
							<span class="tun">Ansehen</span>
						</button>
					</li>
				{/if}
				{#each geburtstage as g (g.kindId)}
					<li class="wichtig-zeile petrol still">
						<span class="symbol" aria-hidden="true"><Icon name="sparkles" groesse={20} /></span>
						<span class="wz-text"
							><b>{namen.get(g.kindId)} wird {g.alter}</b><span class="leise"
								>{g.tag === heute ? 'heute' : `am ${langDatum.format(alsDatum(g.tag))}`}</span
							></span
						>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	<section class="kacheln" aria-label="Die Gruppe auf einen Blick">
		<button type="button" class="kachel" onclick={() => onteil('kinder')}>
			<span class="k-titel">Kinder</span>
			<span class="k-zahl">{kinder.length}</span>
			<span class="k-bild stapel" aria-hidden="true">
				{#each kinder.slice(0, 4) as k, i (k.id)}
					<Namensmarke
						vorname={namen.get(k.id) ?? k.vorname}
						farbe="var(--farbe-kind-{(i % 3) + 1})"
						groesse={26}
						mitName={false}
					/>
				{/each}
				{#if kinder.length > 4}<span class="mehr">+{kinder.length - 4}</span>{/if}
			</span>
			<span class="k-weiter">Kinder <Icon name="chevron-right" groesse="1em" /></span>
		</button>

		<button type="button" class="kachel" onclick={() => onteil('anwesenheit')}>
			<span class="k-titel">Anwesenheit</span>
			{#if proStunde.length}
				<span class="k-zahl"
					>{schnitt}<small>{` von ${kinder.length}`}</small><span class="unsichtbar">
						im Schnitt</span
					></span
				>
				{#if proStunde.length > 1}<span
						class="k-bild balken"
						role="img"
						aria-label="Letzte {mehrzahl(
							proStunde.length,
							'Gruppenstunde',
							'Gruppenstunden'
						)}: {proStunde.join(', ')} Kinder da"
					>
						{#each proStunde as n, i (stunden[i].id)}
							<i
								class:letzte={i === proStunde.length - 1}
								style:height="{Math.max(12, (n / balkenMax) * 100)}%"
							></i>
						{/each}
					</span>{:else}<span class="k-bild leise klein">aus einer Stunde</span>{/if}
			{:else}
				<span class="k-zahl leer">–</span>
				<span class="k-bild leise klein">noch nichts eingetragen</span>
			{/if}
			<span class="k-weiter">Anwesenheit <Icon name="chevron-right" groesse="1em" /></span>
		</button>

		<button type="button" class="kachel" onclick={() => onteil('abzeichen')}>
			<span class="k-titel">Abzeichen</span>
			<span class="k-zahl">{abzeichenSumme}<small>&#32;vergeben</small></span>
			<span class="k-bild">
				{#if letzteArt}
					<img
						src={asset(abzeichenBild(letzteArt.motiv ?? letzteArt.id))}
						alt=""
						width="28"
						height="28"
					/>
					<span class="leise klein">zuletzt {letzteArt.titel}</span>
				{:else}
					<span class="leise klein">seit September noch keine</span>
				{/if}
			</span>
			<span class="k-weiter">Abzeichen <Icon name="chevron-right" groesse="1em" /></span>
		</button>

		{#if mitKiste}
			<button type="button" class="kachel" aria-haspopup="dialog" onclick={kisteOeffnen}>
				<span class="k-titel">Material</span>
				<span class="k-zahl">{dinge}<small>{dinge === 1 ? ' Ding' : ' Dinge'}</small></span>
				<span class="k-bild leise klein"
					>{dinge ? 'in eurer Kiste' : 'noch nichts eingetragen'}</span
				>
				<span class="k-weiter">Materialkiste <Icon name="chevron-right" groesse="1em" /></span>
			</button>
		{/if}

		{#if aufnehmen}
			<button
				type="button"
				class="kachel"
				class:offen={offen > 0}
				onclick={() => onteil('aufnehmen')}
			>
				<span class="k-titel">Aufnehmen</span>
				<span class="k-zahl">{offen}<small>{offen === 1 ? ' wartet' : ' warten'}</small></span>
				<span class="k-bild">
					{#if offen}
						{#if aufnehmen.neu}<span class="marke ocker">{aufnehmen.neu} neu</span>{/if}
						{#if aufnehmen.wechsel}<span class="marke petrol">{aufnehmen.wechsel} Wechsel</span
							>{/if}
					{:else}
						<span class="leise klein">alles erledigt</span>
					{/if}
				</span>
				<span class="k-weiter">Aufnehmen <Icon name="chevron-right" groesse="1em" /></span>
			</button>
		{/if}
	</section>

	{#if ereignisse.length}
		<section class="zuletzt" aria-labelledby="zuletzt-{uid}">
			<h3 id="zuletzt-{uid}">Zuletzt in der Gruppe</h3>
			<ul>
				{#each ereignisse as e (e.id)}
					<li>
						<span class="z-symbol {e.art}" aria-hidden="true"
							><Icon
								name={e.art === 'anwesenheit'
									? 'check'
									: e.art === 'abzeichen'
										? 'bookmark'
										: 'user-check'}
								groesse={16}
							/></span
						>
						<span class="z-text"
							><b>{e.titel}</b><span class="leise"
								>{kurzDatum.format(alsDatum(e.tag))} · {e.zusatz}</span
							></span
						>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
</div>

{#if mitKiste}<Materialkiste bind:offen={kisteOffen} />{/if}

{#if detailAktuell}
	{#key detailAktuell.id}
		<TerminDetail bind:offen={detailOffen} termin={detailAktuell} {heute} />
	{/key}
{/if}

<style>
	.raum {
		display: grid;
		gap: var(--abstand-4);
		min-width: 0;
		grid-template-areas: 'held' 'wichtig' 'kacheln' 'zuletzt';
	}
	@media (min-width: 960px) {
		.raum {
			grid-template-columns: minmax(0, 1.6fr) minmax(280px, 1fr);
			grid-template-areas:
				'held wichtig'
				'held zuletzt'
				'kacheln zuletzt';
			grid-template-rows: auto auto 1fr;
			align-items: start;
			column-gap: var(--abstand-5);
		}
		.wichtig {
			align-self: start;
		}
	}
	.held {
		grid-area: held;
	}
	.wichtig {
		grid-area: wichtig;
	}
	.kacheln {
		grid-area: kacheln;
	}
	.zuletzt {
		grid-area: zuletzt;
	}
	section {
		min-width: 0;
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h3);
	}
	h3 {
		margin: 0;
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.leise {
		color: var(--text-leise);
	}
	.klein {
		font-size: var(--text-klein);
	}

	/* Stundenkarte: Petrol mit Szene (Fenster und Gestirn folgen der Tageszeit). */
	.held {
		position: relative;
		isolation: isolate;
		overflow: hidden;
		display: grid;
		padding: var(--abstand-5) var(--abstand-5) var(--abstand-3);
		border-radius: calc(var(--radius-gross) + 6px);
		background: var(--navigation);
		color: var(--navigation-text);
	}
	.held-oben {
		position: relative;
		isolation: isolate;
		display: grid;
		gap: var(--abstand-3);
		padding-bottom: 78px;
	}
	/* Szene hinter Kopf und Knöpfen, die Hügel laufen bis an die Tagesleiste. */
	.szene {
		position: absolute;
		left: calc(var(--abstand-5) * -1);
		bottom: -6px;
		width: calc(100% + 2 * var(--abstand-5));
		height: 170px;
		z-index: -1;
	}
	.gestirn {
		fill: var(--szene-gestirn);
		opacity: 0.9;
	}
	.huegel-1 {
		fill: color-mix(in srgb, var(--navigation) 82%, #fff);
	}
	.huegel-2 {
		fill: color-mix(in srgb, var(--navigation) 72%, #fff);
	}
	/* Alles aus der Navigationsfarbe gemischt, damit es in jedem Theme passt. */
	.huegel-0 {
		fill: color-mix(in srgb, var(--navigation) 88%, #fff);
	}
	.fernwald {
		fill: color-mix(in srgb, var(--navigation) 86%, #000);
	}
	.sterne,
	.krater {
		fill: none;
		stroke-linecap: round;
	}
	.sterne {
		stroke: #fff;
		stroke-width: 1.8;
		opacity: 0.6;
	}
	.krater {
		stroke: #6b5a2a;
		stroke-width: 4;
		opacity: 0.16;
	}
	.hof {
		fill: var(--szene-gestirn);
		opacity: 0.12;
	}
	.wand {
		fill: color-mix(in srgb, var(--navigation) 38%, #e9d9b8);
	}
	.wandschatten {
		fill: #000;
		opacity: 0.18;
	}
	.sockel {
		fill: color-mix(in srgb, var(--navigation) 60%, #8d8370);
	}
	.dach {
		fill: color-mix(in srgb, var(--navigation) 42%, #9a4a35);
	}
	.ziegel,
	.first,
	.kreuz,
	.zaun,
	.halme,
	.rauch {
		fill: none;
		stroke-linecap: round;
	}
	.ziegel {
		stroke: #000;
		stroke-width: 0.8;
		opacity: 0.28;
	}
	.first {
		stroke: color-mix(in srgb, var(--navigation) 55%, #5b2a1e);
		stroke-width: 2.6;
	}
	.rauch {
		stroke: #fff;
		stroke-width: 2.6;
		opacity: 0.2;
	}
	.rahmen,
	.tuer {
		fill: color-mix(in srgb, var(--navigation) 45%, #5b3d22);
	}
	.licht {
		fill: var(--szene-fenster);
	}
	.kreuz {
		stroke: color-mix(in srgb, var(--navigation) 45%, #5b3d22);
		stroke-width: 1.4;
	}
	.schein {
		fill: var(--szene-fenster);
		opacity: 0.2;
	}
	.stamm {
		fill: #2a1d10;
	}
	.baum {
		fill: color-mix(in srgb, var(--navigation) 62%, #000);
	}
	.baumlicht {
		fill: color-mix(in srgb, var(--navigation) 86%, #2c6b4c);
	}
	.weg {
		fill: color-mix(in srgb, var(--navigation) 45%, #d9c08c);
		opacity: 0.75;
	}
	.zaun {
		stroke: color-mix(in srgb, var(--navigation) 45%, #a17d49);
		stroke-width: 2;
	}
	.halme {
		stroke: color-mix(in srgb, var(--navigation) 50%, #bfe0a8);
		stroke-width: 0.9;
		opacity: 0.55;
	}
	.held-kopf {
		display: flex;
		gap: var(--abstand-4);
		align-items: center;
	}
	.kalenderblatt {
		flex: none;
		width: 80px;
		height: 88px;
		border-radius: var(--radius-gross);
		background: var(--hintergrund);
		color: var(--text-stark);
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		box-shadow: 0 10px 24px -14px rgb(0 0 0 / 0.6);
	}
	.kb-wt {
		font-size: var(--text-klein);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--farbe-ocker-dunkel);
	}
	.kb-zahl {
		font-family: var(--schrift-anzeige);
		font-size: 40px;
		line-height: 1;
	}
	.kb-monat {
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.held-text {
		display: grid;
		gap: 4px;
		min-width: 0;
		justify-items: start;
	}
	.ueberzeile {
		font-family: var(--schrift-text);
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--farbe-ocker-hell);
	}
	.held-titel {
		margin: 0;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font-family: var(--schrift-anzeige);
		font-size: clamp(24px, 3vw, 32px);
		line-height: 1.15;
		text-align: left;
		cursor: pointer;
		text-decoration: underline;
		text-decoration-color: transparent;
		text-underline-offset: 5px;
	}
	button.held-titel:hover {
		text-decoration-color: currentColor;
	}
	.ruhig-titel {
		cursor: default;
	}
	.held-titel:focus-visible,
	.held-knopf:focus-visible,
	.zahl.mit:focus-visible {
		outline: 3px solid var(--farbe-ocker-hell);
		outline-offset: 3px;
	}
	.held-info {
		margin: 0;
		color: var(--navigation-leise);
	}
	.abgesagt {
		padding: 2px 10px;
		border-radius: var(--radius-pille);
		background: var(--warnung-flaeche);
		color: var(--warnung);
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.held-knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.held-knopf {
		min-height: 44px;
		display: inline-flex;
		align-items: center;
		padding: 0 var(--abstand-4);
		border-radius: var(--radius-knopf);
		border: 1.5px solid color-mix(in srgb, var(--navigation-text) 45%, transparent);
		background: transparent;
		color: var(--navigation-text);
		font: inherit;
		font-weight: 700;
		text-decoration: none;
		cursor: pointer;
	}
	.held-knopf:hover {
		background: color-mix(in srgb, var(--navigation-text) 12%, transparent);
	}
	.held-knopf.haupt {
		border-color: transparent;
		background: var(--farbe-ocker-hell);
		color: var(--text-stark);
	}
	.held-knopf.haupt:hover {
		background: color-mix(in srgb, var(--farbe-ocker-hell) 60%, var(--papier));
	}

	/* Tagesleiste: zwei Wochen, am Handy seitlich wischbar (nie die Seite). */
	.leiste {
		position: relative;
		margin: -10px calc(var(--abstand-3) * -1) 0;
		padding: var(--abstand-3);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
		color: var(--text);
		display: grid;
		gap: var(--abstand-2);
	}
	.leiste-kopf {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: var(--abstand-1) var(--abstand-3);
		align-items: baseline;
	}
	.legende {
		display: flex;
		gap: var(--abstand-3);
		font-size: var(--text-etikett);
		color: var(--text-leise);
	}
	.legende span {
		display: inline-flex;
		align-items: center;
		gap: 5px;
	}
	.legende i {
		width: 10px;
		height: 10px;
		border-radius: 50%;
		box-sizing: border-box;
	}
	.l-stunde {
		background: var(--farbe-ocker);
	}
	.l-feiertag {
		border: 2px solid var(--liturgie-rot);
	}
	.l-geburtstag {
		width: 8px !important;
		height: 8px !important;
		background: var(--akzent);
	}
	.tage {
		list-style: none;
		margin: 0;
		padding: 2px 0 4px;
		display: grid;
		grid-template-columns: repeat(14, minmax(36px, 1fr));
		gap: 2px;
		overflow-x: auto;
	}
	.tag {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 3px;
		font-size: var(--text-etikett);
	}
	.wt {
		color: var(--text-leise);
		white-space: nowrap;
	}
	.tag.heute .wt {
		color: var(--akzent);
		font-weight: 700;
	}
	.zahl {
		width: 34px;
		height: 34px;
		box-sizing: border-box;
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		font: inherit;
		font-size: var(--text-mittel);
		border: 0;
		background: none;
		color: var(--text);
	}
	.wochenende .zahl {
		color: var(--text-leise);
	}
	.heute .zahl {
		background: var(--akzent);
		color: var(--akzent-text);
		font-weight: 700;
	}
	.zahl.mit {
		background: var(--farbe-ocker-hell);
		color: var(--farbe-ocker-dunkel);
		font-weight: 700;
		box-shadow: inset 0 0 0 1.5px var(--farbe-ocker);
		cursor: pointer;
	}
	.zahl.mit:hover {
		/* Etwas dunkler als --farbe-ocker (Pfarrlogo), damit Weiß 4,7:1 erreicht (vorher 3,8:1). */
		background: #8f6e3d;
		color: #fff;
	}
	.zahl.mit.naechste {
		box-shadow:
			inset 0 0 0 1.5px var(--farbe-ocker),
			0 0 0 3px var(--flaeche),
			0 0 0 5px var(--farbe-ocker-dunkel);
	}
	.zahl.mit.abgesagt {
		text-decoration: line-through;
		opacity: 0.6;
	}
	.zahl.feiertag {
		border: 2px solid var(--liturgie-rot);
		color: var(--liturgie-rot);
		font-weight: 700;
	}
	.punkt-geburtstag {
		position: absolute;
		top: 18px;
		right: calc(50% - 19px);
		width: 9px;
		height: 9px;
		border-radius: 50%;
		background: var(--akzent);
		box-shadow: 0 0 0 2px var(--flaeche);
	}

	/* Gerade wichtig */
	.wichtig {
		display: grid;
		gap: var(--abstand-3);
		padding: var(--abstand-4);
		border-radius: calc(var(--radius-gross) + 6px);
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
	}
	.titelzeile {
		display: flex;
		align-items: baseline;
		gap: var(--abstand-2);
		justify-content: space-between;
	}
	.titelzeile .leise {
		font-size: var(--text-klein);
	}
	.wichtig-liste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-2);
	}
	.wichtig-zeile {
		width: 100%;
		min-height: 44px;
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		padding: var(--abstand-3);
		border: 0;
		border-radius: var(--radius-gross);
		background: var(--zeile, var(--akzent-hell));
		color: var(--text);
		font: inherit;
		text-align: left;
	}
	button.wichtig-zeile {
		cursor: pointer;
	}
	button.wichtig-zeile:hover {
		box-shadow: inset 0 0 0 1.5px var(--ton);
	}
	button.wichtig-zeile:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.wichtig-zeile.rot {
		--ton: var(--warnung);
		--zeile: var(--warnung-flaeche);
	}
	.wichtig-zeile.ocker {
		--ton: var(--farbe-ocker-dunkel);
		--zeile: var(--farbe-ocker-hell);
	}
	.wichtig-zeile.petrol {
		--ton: var(--akzent);
		--zeile: var(--akzent-hell);
	}
	.symbol {
		flex: none;
		width: 40px;
		height: 40px;
		border-radius: var(--radius-mittel);
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--ton);
		color: var(--akzent-text);
	}
	.wz-text {
		flex: 1;
		display: grid;
		min-width: 0;
	}
	.wz-text .leise {
		font-size: var(--text-klein);
	}
	.tun {
		font-weight: 700;
		color: var(--ton);
		white-space: nowrap;
	}

	/* Kacheln als Wegweiser */
	.kacheln {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--abstand-3);
	}
	@media (min-width: 1200px) {
		.kacheln:has(> :nth-child(4)) {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
		.kacheln:has(> :nth-child(5)),
		.kacheln:not(:has(> :nth-child(4))) {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
	.kachel {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: var(--abstand-4);
		border-radius: var(--radius-gross);
		border: 1px solid var(--farbe-linie);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.kachel:hover {
		border-color: var(--akzent);
	}
	.kachel:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.kachel.offen {
		background: color-mix(in srgb, var(--farbe-ocker-hell) 55%, var(--flaeche));
		border-color: var(--farbe-ocker);
	}
	.k-titel {
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.kachel.offen .k-titel,
	.kachel.offen .k-weiter {
		color: var(--farbe-ocker-dunkel);
	}
	.k-zahl {
		font-family: var(--schrift-anzeige);
		font-size: 36px;
		line-height: 1;
	}
	.k-zahl small {
		font-family: var(--schrift-text);
		font-size: var(--text-lesen);
		color: var(--text-leise);
	}
	.k-zahl.leer {
		color: var(--text-leise);
	}
	.k-bild {
		min-height: 28px;
		display: flex;
		align-items: center;
		gap: var(--abstand-1);
		flex-wrap: wrap;
	}
	.stapel {
		gap: 0;
	}
	.stapel > :global(*) {
		margin-left: -6px;
		border-radius: 50%;
		box-shadow: 0 0 0 2px var(--flaeche);
	}
	.stapel > :global(:first-child) {
		margin-left: 0;
	}
	.mehr {
		width: 26px;
		height: 26px;
		border-radius: 50%;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		background: var(--flaeche-zart);
		color: var(--text-leise);
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.balken {
		height: 28px;
		align-items: flex-end;
		gap: 5px;
	}
	.balken i {
		width: 14px;
		border-radius: 4px 4px 2px 2px;
		background: var(--farbe-petrol-100);
	}
	.balken i.letzte {
		background: var(--akzent);
	}
	.k-bild img {
		border-radius: 50%;
	}
	.marke {
		padding: 3px 8px;
		border-radius: 7px;
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.marke.ocker {
		background: var(--farbe-ocker-hell);
		color: var(--farbe-ocker-dunkel);
	}
	.marke.petrol {
		background: var(--akzent-hell);
		color: var(--text-stark);
	}
	.k-weiter {
		margin-top: auto;
		display: inline-flex;
		align-items: center;
		gap: 2px;
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--akzent);
	}

	/* Zuletzt in der Gruppe */
	.zuletzt {
		display: grid;
		gap: var(--abstand-3);
		padding: var(--abstand-4);
		border-radius: var(--radius-gross);
		background: color-mix(in srgb, var(--flaeche) 92%, transparent);
		border: 1px solid var(--farbe-linie);
	}
	.zuletzt ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-3);
	}
	@media (min-width: 700px) and (max-width: 959px) {
		.zuletzt ul {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
	.zuletzt li {
		display: flex;
		gap: var(--abstand-2);
		align-items: flex-start;
		min-width: 0;
	}
	.z-symbol {
		flex: none;
		width: 32px;
		height: 32px;
		border-radius: var(--radius-mittel);
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--akzent-hell);
		color: var(--akzent);
	}
	.z-symbol.abzeichen {
		background: var(--warnung-flaeche);
		color: var(--warnung);
	}
	.z-symbol.aufnahme {
		background: var(--farbe-ocker-hell);
		color: var(--farbe-ocker-dunkel);
	}
	.z-text {
		display: grid;
		min-width: 0;
		font-size: 14px;
	}
	.z-text .leise {
		font-size: var(--text-klein);
	}

	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	@media (max-width: 520px) {
		/* Das Heim steht am Handy frei unter den Knöpfen, nicht hinter der Schrift. */
		.held-oben {
			padding-bottom: 104px;
		}
		.szene {
			left: calc(var(--abstand-4) * -1);
			width: calc(100% + 2 * var(--abstand-4));
			bottom: 4px;
			height: 104px;
		}
		.held {
			padding: var(--abstand-4) var(--abstand-4) var(--abstand-3);
		}
		.kalenderblatt {
			width: 64px;
			height: 72px;
		}
		.kb-zahl {
			font-size: 32px;
		}
		.held-knopf {
			flex: 1 1 auto;
			justify-content: center;
		}
		.legende {
			display: none;
		}
	}
	/*
	 * Hell ist Tag (24.12.): Himmel, Sonne und grüne Hügel statt Nacht. Die
	 * Schrift steht dunkel auf hellem Himmel, der Himmel nimmt den Akzent des Themes auf.
	 */
	:global(:root:not([data-modus='dunkel'])) .held {
		--wiese: color-mix(in srgb, var(--navigation) 10%, #9cc06e);
		background: linear-gradient(
			to top,
			var(--wiese) 130px,
			color-mix(in srgb, var(--akzent) 10%, #eef7fb) 131px,
			color-mix(in srgb, var(--akzent) 22%, #d6ebf6)
		);
		color: var(--text-stark);

		.ueberzeile {
			color: var(--akzent-dunkel);
		}
		.held-info {
			color: var(--text);
		}
		.held-knopf {
			border-color: var(--farbe-linie);
			background: var(--flaeche);
			color: var(--text);
		}
		.held-knopf:hover {
			border-color: var(--akzent);
		}
		.held-knopf.haupt {
			border-color: transparent;
			background: var(--akzent);
			color: var(--akzent-text);
		}
		.held-knopf.haupt:hover {
			background: var(--akzent-dunkel);
		}
		.held-titel:focus-visible,
		.held-knopf:focus-visible {
			outline-color: var(--akzent);
		}
		.sterne,
		.krater,
		.schein,
		.rauch {
			display: none;
		}
		.gestirn {
			fill: #ffd970;
			opacity: 1;
		}
		.hof {
			fill: #ffe9a8;
			opacity: 0.55;
		}
		.huegel-0 {
			fill: color-mix(in srgb, var(--navigation) 14%, #bcd6bd);
		}
		.fernwald {
			fill: color-mix(in srgb, var(--navigation) 24%, #7fa886);
		}
		.huegel-1 {
			fill: color-mix(in srgb, var(--navigation) 10%, #b4d18a);
		}
		.huegel-2 {
			fill: var(--wiese);
		}
		.wand {
			fill: #f5e8cd;
		}
		.wandschatten {
			opacity: 0.09;
		}
		.sockel {
			fill: #b8aa93;
		}
		.dach {
			fill: #b9583e;
		}
		.first {
			stroke: #83392a;
		}
		.licht {
			fill: #cde5ee;
		}
		.rahmen,
		.tuer,
		.kreuz {
			fill: #7a5232;
			stroke: #7a5232;
		}
		.stamm {
			fill: #6b4a2c;
		}
		.baum {
			fill: color-mix(in srgb, var(--navigation) 20%, #3f7a52);
		}
		.baumlicht {
			fill: color-mix(in srgb, var(--navigation) 10%, #61a06c);
		}
		.weg {
			fill: #ead6a8;
			opacity: 1;
		}
		.zaun {
			stroke: #a17d49;
		}
		.halme {
			stroke: #6d9647;
		}
	}
	/* Dunkel (Runde 7.12.): auf der dunklen Heldenfläche bleibt das helle Ocker. */
	:global(:root[data-modus='dunkel']) .ueberzeile {
		color: #f1e7d2;
	}
</style>
