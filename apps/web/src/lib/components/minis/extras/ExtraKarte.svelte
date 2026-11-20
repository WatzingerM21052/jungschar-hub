<script lang="ts">
	import { asset } from '$app/paths';
	import Datumsmarke from '#lib/components/Datumsmarke.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Namensmarke from '#lib/components/Namensmarke.svelte';
	import MinisStatus from '#lib/components/minis/MinisStatus.svelte';
	import { vignetteBild } from '#lib/bilder.ts';
	import { anhangUrl, type ExtraSicht } from '#lib/demo/minisExtras.svelte.ts';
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
	 * `sicht.extra` kann der Zustand selbst sein (`extraBereinigt`): hier wird
	 * nichts daran verändert. Die Rechte prüft die Seite (`darf`).
	 */
	let {
		sicht,
		minis,
		name,
		darf,
		verhindert = () => false,
		fuerKind = false,
		onmelden,
		onzurueckziehen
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
		onmelden: (miniId: string) => void;
		onzurueckziehen: (miniId: string) => void;
	} = $props();

	const uid = $props.id();
	// Svelte kürzt Leerraum am Rand von Blöcken: Trenner als Ausdruck.
	const TRENNER = ' · ';

	const termin = $derived(sicht.termin);
	const extra = $derived(sicht.extra);
	const tag = $derived(termin.start.slice(0, 10));
	const mitName = $derived(fuerKind || minis.length > 1);
	const meldungVon = (miniId: string) => extra.meldungen.find((m) => m.miniId === miniId);
	const eigeneBestaetigt = $derived(minis.some((id) => meldungVon(id)?.bestaetigt));
	const mitBild = $derived(!sicht.abgesagt && !besetzt(extra) && !eigeneBestaetigt);
	// Mehrere „Ich kann“ nebeneinander wären mehrere gefüllte Knöpfe: dann alle als Umriss.
	const anzahlKnoepfe = $derived(minis.filter((id) => !meldungVon(id) && darf(id)).length);
	const url = $derived(extra.anhang ? anhangUrl(termin.id) : undefined);
	const wann = $derived(`${termin.titel}, ${formatTag(termin.start)}`);
	/*
	 * Je eigenem Kind höchstens eine Zeile. Ist der Dienst besetzt und das
	 * Kind weder gemeldet noch verhindert, gibt es nichts zu sagen.
	 */
	type KindZeile = 'dabei' | 'wartet' | 'zu-spaet' | 'kann' | 'verhindert';
	const zeileVon = (mini: string): KindZeile | undefined => {
		const m = meldungVon(mini);
		if (m?.bestaetigt) return 'dabei';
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
	{#if extra.anhang && !sicht.abgesagt}
		{#if url}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- Objekt-URL der Datei im Tab -->
			<a class="anhang" href={url} target="_blank" rel="noopener"
				><Icon name="file-text" groesse={18} />{anhangKnopf(extra.art)}</a
			>
		{:else}
			<p class="leise">Anhang nicht mehr verfügbar</p>
		{/if}
	{/if}

	{#if zeilen.length}
		<ul class="kinder">
			{#each zeilen as { mini, art } (mini)}
				{@const n = name(mini)}
				{#if art === 'dabei'}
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
						<Knopf
							variante="leise"
							aria-label="Zurückziehen: Meldung {mitName ? `von ${n} ` : ''}für {wann}"
							onclick={() => onzurueckziehen(mini)}>Zurückziehen</Knopf
						>
					</li>
				{:else if art === 'kann'}
					{@const text = mitName ? `Ich kann: ${n}` : 'Ich kann'}
					<li class="kind aktion">
						<Knopf
							variante={anzahlKnoepfe > 1 ? 'neben' : 'haupt'}
							aria-label="{text} ({wann})"
							onclick={() => onmelden(mini)}>{text}</Knopf
						>
					</li>
				{:else}
					<li class="kind"><span class="leise">{n} kann an dem Tag nicht</span></li>
				{/if}
			{/each}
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
		overflow-wrap: anywhere;
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
		font-size: 14px;
	}
	/* Die Altarglocke wie bei „Vertretung gesucht“ (64 px auf Petrol 50). */
	.glocke {
		flex: 0 0 64px;
		width: 64px;
		height: 64px;
		object-fit: contain;
		background: var(--farbe-petrol-50);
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
		margin: 0;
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
</style>
