<script lang="ts">
	import { asset } from '$app/paths';
	import Anhaenge from '#lib/components/Anhaenge.svelte';
	import { geraet } from '#lib/testraum/art.ts';
	import Datumsmarke from '#lib/components/Datumsmarke.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Namensmarke from '#lib/components/Namensmarke.svelte';
	import MinisStatus from '#lib/components/minis/MinisStatus.svelte';
	import { vignetteBild } from '#lib/bilder.ts';
	import {
		anhangUrl,
		darfPassen as darfPassenDemo,
		darfZurueckziehen as darfZurueckziehenDemo,
		type ExtraSicht
	} from '#lib/demo/minisExtras.svelte.ts';
	import type { Handlung } from '#lib/echt/minis.svelte.ts';
	import { formatTag } from '#lib/format.ts';
	import { uhrzeit } from '#lib/minis/dran.ts';
	import { anhangKnopf, besetzt, gesuchtText } from '#lib/minis/extras.ts';
	import { zeitAm, zeitFarbe } from '#lib/minis/kirchenjahr.ts';

	/*
	 * Karte eines Extra-Dienstes im Reiter „Gesucht“ (Rework P9f2a, Spez. §2.1),
	 * gestaltet wie die Vertretungs-Karte: Datumsmarke im Ton der Zeit, Titel,
	 * Uhrzeit · Ort, Stand als Marke (Farbe + Icon + Wort), Notiz und Anhang.
	 * Darunter je eigenem Kind „Ich kann“, „wartet auf Bestätigung“ mit
	 * „Zurückziehen“ oder „Du bist dabei“.
	 *
	 * Bild nach Designbild §9.2: Sucht der Dienst noch Minis, ist es dieselbe
	 * Lage wie „Vertretung gesucht“ und trägt dieselbe Altarglocke. Besetzt oder
	 * mit einem eigenen bestätigten Kind gibt es kein Bild.
	 *
	 * Abgesagt (Gesamt-Review I1, nur sichtbar mit eigenem gemeldeten Kind):
	 * Marke „abgesagt“, keine Knöpfe, kein Bild, kein Anhang.
	 *
	 * Nachtrag 20.11. (Spez. §8): abgelehnt → „Diesmal nicht nötig, danke!“
	 * (grau, kein Knopf); von der Leitung eingeteilt → grüne Marke mit „Passt“
	 * und „Geht nicht“; besetzt → einmal der Satz „Alle Plätze sind vergeben …“
	 * für die Kinder ohne Meldung.
	 *
	 * `sicht.extra` kann der Zustand selbst sein (`extraBereinigt`): hier wird
	 * nichts daran verändert. Die Rechte prüft die Seite (`darf`).
	 *
	 * Review W2: Die ErfolgKnöpfe prüfen vor dem Haken (`pruefen`). Solange
	 * einer seinen Haken zeigt, ist der Nachbar derselben Kind-Zeile
	 * („Geht nicht“ neben „Passt“) gesperrt.
	 */
	let {
		sicht,
		minis,
		name,
		darf,
		verhindert = () => false,
		fuerKind = false,
		melden,
		zurueckziehen,
		passt = () => ({ onaktion: () => {} }),
		ongehtnicht = () => {},
		darfPassen = (mini: string) => darfPassenDemo(sicht.termin.id, mini),
		darfZurueckziehen = (mini: string) => darfZurueckziehenDemo(sicht.termin.id, mini)
	}: {
		sicht: ExtraSicht;
		/** Die eigenen Minis des Kontos. */
		minis: readonly string[];
		name: (id: string) => string;
		/** Darf sich dieses eigene Kind melden? (`darfIchMelden`) */
		darf: (miniId: string) => boolean;
		/** Hat dieses Kind am Tag einen Zeitraum „kann nicht“? (`verhindertAm`) */
		verhindert?: (miniId: string) => boolean;
		/** Eltern sprechen über ihr Kind (P9a-Fix W2): dann immer mit Namen. */
		fuerKind?: boolean;
		melden: (miniId: string) => Handlung;
		zurueckziehen: (miniId: string) => Handlung;
		/** Nachtrag F7: Eingeteilt – die Familie sagt „Passt“. */
		passt?: (miniId: string) => Handlung;
		/** Nachtrag F7: Eingeteilt – die Familie sagt „Geht nicht“. */
		ongehtnicht?: (miniId: string) => void;
		/** Prüfung vor dem Haken (Review W2); Standard: die Regeln der Demo. */
		darfPassen?: (miniId: string) => boolean;
		darfZurueckziehen?: (miniId: string) => boolean;
	} = $props();

	const uid = $props.id();
	/** Kind-Zeile, deren ErfolgKnopf gerade den Haken zeigt (Review W2). */
	let laeuft = $state<string | null>(null);
	const laeuftIn = (mini: string) => (an: boolean) => {
		laeuft = an ? mini : laeuft === mini ? null : laeuft;
	};
	// Svelte kürzt Leerraum am Rand von Blöcken: Trenner als Ausdruck.
	const TRENNER = ' · ';

	const termin = $derived(sicht.termin);
	const extra = $derived(sicht.extra);
	const tag = $derived(termin.start.slice(0, 10));
	const mitName = $derived(fuerKind || minis.length > 1);
	const meldungVon = (miniId: string) => extra.meldungen.find((m) => m.miniId === miniId);
	const eigeneBestaetigt = $derived(minis.some((id) => meldungVon(id)?.bestaetigt));
	const mitBild = $derived(!sicht.abgesagt && !besetzt(extra) && !eigeneBestaetigt);
	// Mehrere gefüllte Knöpfe („Ich kann“, „Passt“) wären zu viel: dann alle als Umriss.
	const anzahlKnoepfe = $derived(
		minis.filter((id) => {
			const m = meldungVon(id);
			return m ? !!(m.bestaetigt && m.eingeteilt) : darf(id);
		}).length
	);
	const url = $derived(extra.anhang ? anhangUrl(termin.id) : undefined);
	const wann = $derived(`${termin.titel}, ${formatTag(termin.start)}`);
	/*
	 * Je eigenem Kind höchstens eine Zeile. Ist der Dienst besetzt und das
	 * Kind weder gemeldet noch verhindert, gibt es nichts zu sagen.
	 */
	type KindZeile =
		'abgelehnt' | 'eingeteilt' | 'dabei' | 'wartet' | 'zu-spaet' | 'kann' | 'verhindert';
	const zeileVon = (mini: string): KindZeile | undefined => {
		const m = meldungVon(mini);
		if (m?.abgelehnt) return 'abgelehnt';
		if (m?.bestaetigt) return m.eingeteilt ? 'eingeteilt' : 'dabei';
		if (m) return besetzt(extra) ? 'zu-spaet' : 'wartet';
		if (darf(mini)) return 'kann';
		if (verhindert(mini)) return 'verhindert';
		return undefined;
	};
	const zeilen = $derived(
		minis.flatMap((mini) => {
			if (sicht.abgesagt) return [];
			const art = zeileVon(mini);
			return art ? [{ mini, art }] : [];
		})
	);
	/*
	 * Besetzt (Nachtrag F5): Für eigene Kinder ohne Meldung gibt es keinen
	 * Knopf mehr, nur einmal diesen Satz. Wer verhindert ist, liest „ist an
	 * dem Tag nicht“; dann passt „darf trotzdem dabei sein“ nicht.
	 */
	// Review K3: Der Satz gilt, sobald ein Kind ohne Meldung nicht verhindert ist.
	const alleVergeben = $derived(
		!sicht.abgesagt && besetzt(extra) && minis.some((id) => !meldungVon(id) && !verhindert(id))
	);
</script>

<div class="karte extra-karte" role="group" aria-labelledby="{uid}-titel">
	<div class="kopf">
		<Datumsmarke datum={tag} ton={zeitFarbe[zeitAm(tag)]} />
		<div class="worte">
			<h2 id="{uid}-titel">{termin.titel}</h2>
			<span class="leise">{uhrzeit(termin.start)}{TRENNER}{termin.ort}</span>
		</div>
		{#if mitBild}
			<img class="glocke" src={asset(vignetteBild('altarglocke'))} alt="" width="64" height="64" />
		{/if}
	</div>

	<div class="stand">
		{#if sicht.abgesagt}
			<MinisStatus ton="abgesagt" text="abgesagt" />
		{:else if besetzt(extra)}
			<MinisStatus ton="gut" text="besetzt" />
		{:else}
			<MinisStatus ton="gesucht" text={gesuchtText(extra)} />
		{/if}
	</div>

	{#if extra.notiz}<p class="notiz">{extra.notiz}</p>{/if}
	{#if geraet.echt && !sicht.abgesagt}
		<Anhaenge sammlung="extras" ziel={termin.id} />
	{:else if extra.anhang && !sicht.abgesagt}
		{#if url}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- Objekt-URL der Datei im Tab -->
			<a class="anhang" href={url} target="_blank" rel="noopener"
				><Icon name="file-text" groesse={18} />{anhangKnopf(extra.art)}</a
			>
		{:else}
			<p class="leise">Anhang nicht mehr verfügbar</p>
		{/if}
	{/if}

	{#if zeilen.length || alleVergeben}
		<ul class="kinder">
			{#each zeilen as { mini, art } (mini)}
				{@const n = name(mini)}
				{#if art === 'abgelehnt'}
					<li class="kind">
						<MinisStatus
							ton="alle"
							text={mitName ? `${n}: diesmal nicht nötig, danke!` : 'Diesmal nicht nötig, danke!'}
						/>
					</li>
				{:else if art === 'eingeteilt'}
					{@const fuer = mitName ? `: ${n}` : ''}
					<li class="kind eingeteilt">
						<MinisStatus
							ton="gut"
							text={mitName
								? `${n}: eingeteilt von den Minis-Verantwortlichen`
								: 'Eingeteilt von den Minis-Verantwortlichen'}
						/>
						<div class="antwort">
							<ErfolgKnopf
								art="passt"
								variante={anzahlKnoepfe > 1 ? 'neben' : 'haupt'}
								aria-label="Passt{fuer} ({wann})"
								ansage="Danke, eingetragen"
								pruefen={() => darfPassen(mini)}
								onlaeuft={laeuftIn(mini)}
								{...passt(mini)}>Passt</ErfolgKnopf
							>
							<Knopf
								variante="leise"
								aria-label="Geht nicht{fuer} ({wann})"
								aria-disabled={laeuft === mini || undefined}
								onclick={() => {
									if (laeuft !== mini) ongehtnicht(mini);
								}}>Geht nicht</Knopf
							>
						</div>
					</li>
				{:else if art === 'dabei'}
					<li class="kind">
						<MinisStatus ton="gut" text={mitName ? `${n} ist dabei` : 'Du bist dabei'} />
					</li>
				{:else if art === 'wartet' || art === 'zu-spaet'}
					<li class="kind">
						{#if mitName}<Namensmarke vorname={n} groesse={24} />{/if}
						{#if art === 'wartet'}
							<MinisStatus ton="wartet" text="wartet auf Bestätigung" />
						{:else}
							<!-- Gemeldet, aber inzwischen von anderen besetzt (Review M8). -->
							<MinisStatus ton="alle" text="Schon besetzt" />
						{/if}
						<ErfolgKnopf
							variante="leise"
							art="zurueckziehen"
							aria-label="Zurückziehen: Meldung {mitName ? `von ${n} ` : ''}für {wann}"
							ansage="Zurückgezogen"
							pruefen={() => darfZurueckziehen(mini)}
							{...zurueckziehen(mini)}>Zurückziehen</ErfolgKnopf
						>
					</li>
				{:else if art === 'kann'}
					{@const text = mitName ? `Ich kann: ${n}` : 'Ich kann'}
					<li class="kind aktion">
						<ErfolgKnopf
							art="zusagen"
							variante={anzahlKnoepfe > 1 ? 'neben' : 'haupt'}
							aria-label="{text} ({wann})"
							ansage="Gemeldet"
							pruefen={() => darf(mini)}
							{...melden(mini)}>{text}</ErfolgKnopf
						>
					</li>
				{:else}
					<li class="kind"><span class="leise">{n} ist an dem Tag abwesend</span></li>
				{/if}
			{/each}
			{#if alleVergeben}
				<li class="kind">
					<p class="leise">Alle Plätze sind vergeben – wer mag, darf trotzdem gern dabei sein.</p>
				</li>
			{/if}
		</ul>
	{/if}
</div>

<style>
	/* Wie `.karte.vertretung-karte` auf /minis: weiße Karte, feine Linie, kein Schatten. */
	.karte {
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		border: 1px solid var(--farbe-linie);
		padding: var(--abstand-4);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		min-width: 0;
	}
	.kopf {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-width: 0;
	}
	.worte {
		flex: 1;
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.15;
		/* Lange Wörter („Pfarrgottesdienst“) mit Trennstrich, nicht mitten im Wort. */
		overflow-wrap: break-word;
		hyphens: auto;
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	/* Die Altarglocke wie bei „Vertretung gesucht“ (64 px auf Petrol 50). */
	.glocke {
		flex: 0 0 64px;
		width: 64px;
		height: 64px;
		object-fit: contain;
		background: var(--flaeche-zart);
		border-radius: var(--radius-mittel);
	}
	.stand {
		display: flex;
	}
	.notiz {
		margin: 0;
		color: var(--text);
		overflow-wrap: anywhere;
	}
	/* Wie `Knopf variante="leise"`, aber ein Link (öffnet die Datei im neuen Tab). */
	.anhang {
		align-self: flex-start;
		min-height: 44px;
		padding: 0 var(--abstand-1);
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		border-radius: var(--radius-knopf);
		color: var(--akzent);
		font-weight: 700;
		text-decoration: underline;
		text-underline-offset: 3px;
		transition: background-color 0.15s;
	}
	.anhang:is(:hover, :active) {
		background: var(--akzent-hell);
	}
	.kinder {
		list-style: none;
		/* Unten auf einer Linie mit den Nachbarkarten (Redesign „Gesucht“ 6.12.). */
		margin: auto 0 0;
		padding: var(--abstand-3) 0 0;
		border-top: 1px solid var(--farbe-linie);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
	}
	.kind {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-1) var(--abstand-3);
		min-width: 0;
	}
	/* Am Handy füllt „Ich kann“ die Breite (wie „Vertretung gesucht“), am PC so breit wie sein Text. */
	.kind.aktion {
		flex-direction: column;
		align-items: stretch;
	}
	@media (min-width: 600px) {
		.kind.aktion {
			align-items: flex-start;
		}
	}
	/* Eingeteilt (Nachtrag F7): Marke oben, darunter „Passt“ und „Geht nicht“. */
	.kind.eingeteilt {
		flex-direction: column;
		align-items: flex-start;
	}
	.antwort {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
</style>
