<script lang="ts">
	import PassAlbum from '#lib/components/pass/PassAlbum.svelte';
	import PassHeft from '#lib/components/pass/PassHeft.svelte';
	import PassReisepass from '#lib/components/pass/PassReisepass.svelte';
	import PassRucksack from '#lib/components/pass/PassRucksack.svelte';
	import PassSternbildSchlicht from '#lib/components/pass/PassSternbildSchlicht.svelte';
	import PassSternenhimmel from '#lib/components/pass/PassSternenhimmel.svelte';
	import PassTuch from '#lib/components/pass/PassTuch.svelte';
	import DruckDialog from '#lib/components/druck/DruckDialog.svelte';
	import PassDruck from '#lib/components/druck/PassDruck.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { druckWahl } from '#lib/druckwahl.svelte.ts';
	import { jungscharjahr } from '#lib/elternbriefe/platzhalter.ts';
	import { mehrzahl } from '#lib/format.ts';
	import {
		ALLE_JAHRE,
		erlebnisse,
		imZeitraum,
		passJahre,
		passSeiten,
		type PassUmfang
	} from '#lib/pass/druck.ts';
	import type { PassAbzeichen } from '#lib/pass/blaetter.ts';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import Landschaft from '#lib/components/Landschaft.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import PassWanderkarte from '#lib/components/pass/PassWanderkarte.svelte';
	import { eingetragenSeit, familie, gruppenText, seitFuer } from '#lib/demo/familie.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { dabeiSeitVon } from '#lib/meinkind/ausweis.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { passAnsicht } from '#lib/pass/ansicht.svelte.ts';

	/*
	 * Abenteuer-Pass je Kind (Spez. §3.4). Entwurfsrunde 30.11.: Geschwister
	 * über einen Umschalter statt nebeneinander (kein Vergleich auf einen
	 * Blick). Seit dem Pass-Rework 12.12. vier Ansichten, Standard ist das
	 * aufgeklappte Heft.
	 * Die Ansicht wählt man nur in den Einstellungen (Design-Werkstatt, User
	 * 12.12.; hebt Struktur-Audit 30.11. Nr. 4 auf). Der Pass nutzt die ganze
	 * Breite der Seite.
	 */
	function pass(kindId: string): PassAbzeichen[] {
		// Dasselbe Abzeichen kann jedes Jahr wiederkommen: eigene ID je Vergabe.
		const schon: Record<string, number> = {};
		// Katalog einmal nachschlagbar machen: bei Tausenden Abzeichen spürbar schneller.
		const katalog = new Map(demo.abzeichenKatalog.map((a) => [a.id, a]));
		return (demo.abzeichen[kindId] ?? []).flatMap((vergeben) => {
			// Auch aus dem Katalog gelöschte Abzeichen bleiben im Pass (User 30.11.).
			const art = katalog.get(vergeben.id);
			const n = art ? (schon[art.id] ?? 0) : 0;
			if (art) schon[art.id] = n + 1;
			return art
				? [
						{
							id: n ? `${art.id}~${n}` : art.id,
							titel: art.titel,
							datum: vergeben.datum,
							wofuer: art.wofuer,
							beschreibung: art.beschreibung,
							motiv: art.motiv ?? art.id
						}
					]
				: [];
		});
	}

	/** Beitritt: eingetragen, sonst erstes Abzeichen, sonst Start des Jungscharjahrs. */
	function seit(kindId: string, liste: PassAbzeichen[]): string {
		return dabeiSeitVon(
			eingetragenSeit(kindId),
			liste.map((a) => a.datum),
			demoStichtag(tagSchluessel(new Date()))
		);
	}

	let gewaehltId = $state<string | null>(null);
	const kind = $derived(
		familie.kinder.find((k) => k.id === gewaehltId) ?? familie.kinder[0] ?? null
	);
	const abzeichen = $derived(kind ? pass(kind.id) : []);
	const ansicht = $derived(passAnsicht());
	// Beim Sternenhimmel ist auch die Landschaft dahinter Nacht (User 12.12.).
	const NACHT = new Date(2026, 11, 12, 22, 30);
	const nachts = $derived(ansicht === 'sternbild' || ansicht === 'sternbild-schlicht');
	const stichtag = $derived(demoStichtag(tagSchluessel(new Date())));

	/*
	 * Drucken (H8): Standard ist das laufende Jungscharjahr; ist darin noch
	 * nichts, gleich alle Jahre. Beim Wechsel des Kindes beginnt die Wahl neu.
	 */
	let druckenOffen = $state(false);
	let umfang = $state<PassUmfang>('gross');
	const jahre = $derived(passJahre(abzeichen, stichtag));
	let zeitraum = $derived.by(() => {
		const jetzt = jungscharjahr(stichtag);
		return imZeitraum(abzeichen, jetzt).length || !abzeichen.length ? jetzt : ALLE_JAHRE;
	});
	const zuDrucken = $derived(imZeitraum(abzeichen, zeitraum));
	const monat = new Intl.DateTimeFormat('de-AT', { month: 'long', year: 'numeric' });
</script>

<svelte:head><title>Abenteuer-Pass · Jungschar-Hub</title></svelte:head>

{#snippet kinderwahl()}
	<!-- Ab fünf Kindern eine Klappliste, damit die Schilder nie überlaufen (User 12.12.). -->
	{#if kind && familie.kinder.length > 4}
		<div class="kinder viele" style:--kind={kind.farbe}>
			<span class="initiale" aria-hidden="true">{kind.vorname[0]}</span>
			<Klappwahl
				wert={kind.id}
				optionen={familie.kinder.map((k) => ({ wert: k.id, text: k.vorname }))}
				aria-label="Pass von"
				onwahl={(id) => (gewaehltId = id)}
			/>
		</div>
	{:else if kind && familie.kinder.length > 1}
		<div class="kinder" role="group" aria-label="Pass von">
			{#each familie.kinder as k (k.id)}
				<button
					type="button"
					aria-pressed={k.id === kind.id}
					style:--kind={k.farbe}
					onclick={() => (gewaehltId = k.id)}
				>
					<span class="initiale" aria-hidden="true">{k.vorname[0]}</span>
					{k.vorname}
				</button>
			{/each}
		</div>
	{/if}
{/snippet}

{#snippet kopfAktionen()}
	{@render kinderwahl()}
	{#if kind}<Knopf
			class="nur-symbol-schmal"
			aria-label="Drucken"
			title="Drucken"
			onclick={() => (druckenOffen = true)}
			><Icon name="printer" groesse={18} /><span class="knopf-text">Drucken</span></Knopf
		>{/if}
{/snippet}

{#if kind && demo.rolle === 'eltern'}
	<DruckDialog
		bind:offen={druckenOffen}
		umfang={[
			{ wert: 'gross', text: 'Schön groß', icon: 'star', hinweis: 'viel Platz je Erlebnis' },
			{
				wert: 'eine-seite',
				text: 'Alles auf einer Seite',
				icon: 'file-text',
				hinweis: 'spart Papier'
			}
		]}
		wert={umfang}
		onumfang={(w) => (umfang = w)}
	>
		{#snippet extra(was)}
			{@const seiten = passSeiten(zuDrucken, was ?? umfang).length}
			<div class="zeitraum">
				<label for="pass-zeitraum">Zeitraum</label>
				<Klappwahl
					id="pass-zeitraum"
					art="feld"
					wert={zeitraum}
					optionen={[
						...jahre.map((j) => ({ wert: j, text: `Jungscharjahr ${j}` })),
						{ wert: ALLE_JAHRE, text: 'Alle Jahre' }
					]}
					onwahl={(w) => (zeitraum = w)}
				/>
				<p aria-live="polite">
					{erlebnisse(zuDrucken.length)}, {mehrzahl(seiten, 'Seite', 'Seiten')}
				</p>
			</div>
		{/snippet}
	</DruckDialog>
	<PassDruck
		vorname={kind.vorname}
		unter="Bei der Jungschar seit {monat.format(
			new Date(`${seit(kind.id, abzeichen).slice(0, 10)}T12:00:00`)
		)} · {gruppenText(kind)}"
		abzeichen={zuDrucken}
		{zeitraum}
		{umfang}
		bunt={druckWahl.farbe === 'bunt'}
	/>
{/if}

<!-- Alle Ansichten liegen auf der Landschaft der Startseite (User 12.12.). -->
<div class="pass-welt welt" class:nachts>
	<Landschaft
		jetzt={nachts ? NACHT : undefined}
		horizont={ansicht === 'sternbild' ? 'var(--pass-horizont)' : undefined}
	/>
	<div class="vorne">
		<SeitenKopf
			titel="Abenteuer-Pass"
			untertitel="Abzeichen gibt es für Erlebnisse, nicht für Fleißpunkte."
			aktionen={demo.rolle === 'eltern' ? kopfAktionen : undefined}
		/>

		{#if demo.rolle !== 'eltern' || !kind}
			<Leer titel="Kein Abenteuer-Pass" text="Den Pass gibt es für Kinder der Jungschar." />
		{:else}
			<div class={['buehne', 'volle-breite', ansicht]}>
				{#key kind.id}
					{@const daten = {
						kind: { vorname: kind.vorname, farbe: kind.farbe, gruppen: gruppenText(kind) },
						angaben: seitFuer(
							kind.id,
							abzeichen.map((a) => a.datum),
							stichtag
						),
						seit: seit(kind.id, abzeichen),
						abzeichen
					}}
					{#if ansicht === 'tuch'}
						<PassTuch {...daten} />
					{:else if ansicht === 'karte'}
						<PassWanderkarte {...daten} />
					{:else if ansicht === 'reisepass'}
						<PassReisepass {...daten} />
					{:else if ansicht === 'sternbild'}
						<PassSternenhimmel {...daten} />
					{:else if ansicht === 'sternbild-schlicht'}
						<PassSternbildSchlicht {...daten} />
					{:else if ansicht === 'rucksack'}
						<PassRucksack {...daten} />
					{:else if ansicht === 'album'}
						<PassAlbum {...daten} />
					{:else}
						<PassHeft {...daten} />
					{/if}
				{/key}
			</div>
		{/if}
	</div>
</div>

<style>
	/* Die Seite ist eine Szene: Landschaft hinten, davor Kopf, Kinder und der Pass. */
	.pass-welt {
		/* Sternkarte: so viel Himmel, dass die Hügel erst unter der Karte beginnen. */
		--pass-horizont: calc(clamp(520px, 74vh, 760px) + 190px);
		--rand: clamp(16px, 3vw, 40px);
		position: relative;
		isolation: isolate;
		display: flex;
		flex-direction: column;
		/* Hereinwehendes startet auch neben dem Fenster: nie seitlich scrollen. */
		overflow-x: clip;
	}
	.vorne {
		position: relative;
		z-index: 1;
		flex: 1;
		display: flex;
		flex-direction: column;
		padding: var(--abstand-4) var(--rand) 0;
	}
	.buehne {
		flex: 1;
		display: flex;
		flex-direction: column;
		margin-top: var(--abstand-4);
	}
	/* Der Picknicktisch steht auf der Wiese und reicht bis unter die Fußzeile. */
	.welt .buehne.heft,
	.welt .buehne.tuch,
	.welt .buehne.album,
	.welt .buehne.karte,
	.welt .buehne.reisepass,
	.welt .buehne.sternbild,
	.welt .buehne.sternbild-schlicht,
	.welt .buehne.rucksack {
		margin-inline: calc(-1 * var(--rand));
		margin-top: var(--abstand-2);
	}
	/* Abends, nachts und immer beim Sternenhimmel steht der Titel auf dunklem Himmel.
	   Nur der Text: Knöpfe daneben haben ihre eigene helle Fläche. */
	.welt.nachts .vorne > :global(.seitenkopf > .text),
	:global(:root[data-tageszeit='abend']) .welt .vorne > :global(.seitenkopf > .text),
	:global(:root[data-tageszeit='nacht']) .welt .vorne > :global(.seitenkopf > .text) {
		color: #fff;
		--text: #fff;
		--text-leise: #e4ecef;
		text-shadow: 0 1px 8px rgb(0 0 0 / 0.45);
	}

	/* Der Mond rückt aus dem Weg der Kinderwahl. */
	.welt :global(.landschaft .mond) {
		right: 30%;
	}
	/* Am Handy gilt die Lage aus der Landschaft (neben dem Titel). */
	@media (max-width: 639px) {
		.welt :global(.landschaft .mond) {
			right: 5%;
		}
	}

	.zeitraum {
		display: grid;
		gap: var(--abstand-1);
	}
	.zeitraum label {
		font-weight: 700;
	}
	.zeitraum p {
		margin: 0;
		font-weight: 700;
	}

	/* Kinderwahl: Namensschilder aus Glas auf dem Himmel. */
	.kinder {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 6px;
		padding: 5px;
		border-radius: var(--radius-pille);
		background: rgb(255 255 255 / 0.78);
		box-shadow:
			inset 0 0 0 1px rgb(255 255 255 / 0.6),
			0 8px 24px -12px rgb(0 0 0 / 0.35);
		backdrop-filter: blur(10px) saturate(1.3);
	}
	.kinder button {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		min-height: 46px;
		padding: 0 18px 0 6px;
		border: 0;
		border-radius: var(--radius-pille);
		background: transparent;
		color: #15282a;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.15s,
			box-shadow 0.15s;
	}
	.kinder button:hover {
		background: rgb(255 255 255 / 0.6);
	}
	.kinder button[aria-pressed='true'] {
		background: #fff;
		box-shadow:
			0 0 0 2px var(--kind),
			0 4px 12px -4px rgb(0 0 0 / 0.3);
	}
	.kinder.viele {
		align-items: center;
		gap: 4px;
		padding: 5px 5px 5px 6px;
		--klapp-feld: transparent;
		--klapp-rahmen: transparent;
		--klapp-hoehe: 40px;
		--klapp-rand: transparent;
		--klapp-tinte: #15282a;
		/* Fest, sonst käme abends die helle Himmelsschrift des Kopfs durch. */
		--klapp-leise: #4c5c5d;
		--klapp-hover: rgb(255 255 255 / 0.6);
		--klapp-liste: #fffdf6;
		font-weight: 700;
	}
	/* Dunkel: Schilder aus dunklem Glas, sonst leuchten sie als einziges weiß. */
	:global(:root[data-modus='dunkel']) .kinder {
		background: rgb(16 30 44 / 0.78);
		box-shadow:
			inset 0 0 0 1px rgb(255 255 255 / 0.22),
			0 8px 24px -12px rgb(0 0 0 / 0.6);
		--klapp-tinte: #f2f6f7;
		--klapp-leise: #c3d0d6;
		--klapp-hover: rgb(255 255 255 / 0.12);
		--klapp-liste: #16262f;
	}
	:global(:root[data-modus='dunkel']) .kinder button {
		color: #f2f6f7;
	}
	:global(:root[data-modus='dunkel']) .kinder button:hover {
		background: rgb(255 255 255 / 0.12);
	}
	:global(:root[data-modus='dunkel']) .kinder button[aria-pressed='true'] {
		background: rgb(255 255 255 / 0.2);
		box-shadow: 0 0 0 2px #f2f6f7;
	}
	.kinder button:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.initiale {
		display: grid;
		place-items: center;
		width: 34px;
		height: 34px;
		border-radius: 50%;
		background:
			radial-gradient(circle at 30% 25%, rgb(255 255 255 / 0.35), transparent 60%), var(--kind);
		color: #fff;
		font-size: var(--text-lesen);
		box-shadow: 0 0 0 2px #fff;
	}
</style>
