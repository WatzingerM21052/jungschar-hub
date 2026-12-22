<script lang="ts">
	import type { Snippet } from 'svelte';
	import Datumsmarke from '#lib/components/Datumsmarke.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import KlappPfeil from '#lib/components/KlappPfeil.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Zeile from '#lib/components/Zeile.svelte';
	import MinisStatus from '#lib/components/minis/MinisStatus.svelte';
	import type { PlanGottesdienst } from '#lib/demo/minis.ts';
	import { probeAntwort, type ExtraSicht, type ProbeSicht } from '#lib/demo/minisExtras.svelte.ts';
	import { formatTag, mehrzahl } from '#lib/format.ts';
	import { gottesdiensteDerWoche, wochenEnde, type Dienstwoche } from '#lib/minis/dienstwochen.ts';
	import { uhrzeit } from '#lib/minis/dran.ts';
	import { artWortNoetig, PROBE_WORT, wartetAufAntwort } from '#lib/minis/extras.ts';
	import { zeitAm, zeitDerWoche, zeitFarbe, zeitKurz } from '#lib/minis/kirchenjahr.ts';

	/*
	 * „Danach“ auf /minis, Reiter „Meine Wochen“ (P9f2a, Spez. §2.2; P9f2b
	 * §0b.3): eine Zeile je Woche, bestätigtem Extra-Dienst oder Probe mit
	 * Antwort, nach Datum. Wochen klappen auf (dort „… kann nicht“), rechts
	 * der Abstand als Chip („in 3 Wo.“) bzw. „alle“. Sichtbar bis zur zweiten
	 * Woche, der Rest unter „Alle weiteren Wochen (n)“; n zählt nur Wochen.
	 * Offene Wochen, „Alle weiteren“ und die Überschrift (Fokusziel) liegen in
	 * der Seite.
	 */
	let {
		wochen,
		extrasDabei,
		proben,
		minis,
		gottesdienste,
		fuerKind,
		name,
		titel,
		abstand,
		woche,
		onaendern,
		onganzerPlan,
		offeneWochen = $bindable([]),
		alleWeiteren = $bindable(false),
		kopf = $bindable()
	}: {
		/** Kommende eigene Wochen nach der Dienst-Karte (ohne „Weitere Kinder“). */
		wochen: Dienstwoche[];
		/** Kommende Extra-Dienste, bei denen ein eigenes Kind bestätigt ist. */
		extrasDabei: ExtraSicht[];
		/** Kommende Proben und Mini-Stunden. */
		proben: ProbeSicht[];
		/** Die eigenen aktiven Minis. */
		minis: string[];
		gottesdienste: PlanGottesdienst[];
		fuerKind: boolean;
		name: (id: string | undefined) => string;
		/** Titel einer Woche (Zeitraum, bei mehreren Kindern mit Namen). */
		titel: (w: Dienstwoche) => string;
		/** Abstand bis zum Beginn als Chip-Text. */
		abstand: (beginn: string) => string;
		/** Gottesdienste einer aufgeklappten Woche. */
		woche: Snippet<[Dienstwoche, boolean]>;
		onaendern: (terminId: string) => void;
		onganzerPlan: () => void;
		offeneWochen?: string[];
		alleWeiteren?: boolean;
		kopf?: HTMLElement;
	} = $props();

	function wocheUmschalten(id: string) {
		offeneWochen = offeneWochen.includes(id)
			? offeneWochen.filter((x) => x !== id)
			: [...offeneWochen, id];
	}
	// Review W3: In „Danach“ nur, wer fest dabei ist; eine Einteilung vor „Passt“ steht in „Bitte antworten“.
	const fixDabei = (s: ExtraSicht, mini: string) =>
		s.extra.meldungen.some((m) => m.miniId === mini && m.bestaetigt && !wartetAufAntwort(m));
	const extrasDanach = $derived(
		extrasDabei.filter((s) => s.abgesagt || minis.some((mini) => fixDabei(s, mini)))
	);
	/*
	 * Review K2: Proben mit einer Antwort eines eigenen Kindes stehen in
	 * „Danach“ („Jonas kommt“ bzw. „Jonas kommt nicht“) und lassen sich dort
	 * über „Ändern“ umstellen; abgesagte mit Marke „abgesagt“, ohne „Ändern“.
	 */
	const probenBeantwortet = $derived(
		proben.filter((p) => minis.some((mini) => probeAntwort(p.termin.id, mini) !== undefined))
	);
	const anzahlText = (w: Dienstwoche) => {
		const n = gottesdiensteDerWoche(gottesdienste, w.beginn).length;
		return n ? mehrzahl(n, 'Gottesdienst', 'Gottesdienste') : 'Noch keine Gottesdienste';
	};
	/** „2 Gottesdienste · Advent“, bei Wochen für alle „Woche für alle“; der Abstand steht im Chip. */
	const danachText = (w: Dienstwoche) =>
		`${w.alle ? 'Woche für alle' : anzahlText(w)} · ${zeitKurz[zeitDerWoche(w.beginn)]}`;
	type DanachEintrag =
		| { art: 'woche'; tag: string; w: Dienstwoche }
		| { art: 'extra'; tag: string; s: ExtraSicht }
		| { art: 'probe'; tag: string; p: ProbeSicht };
	const nachTag = (liste: DanachEintrag[]) =>
		liste.sort((a, b) => a.tag.localeCompare(b.tag) || (a.art === 'woche' ? -1 : 1));
	const extraTag = (s: ExtraSicht) => s.termin.start.slice(0, 10);
	const danachGrenze = $derived(wochen[2]?.beginn);
	// Termine (bestätigte Extras, Proben mit „Kommt“) vor bzw. ab der dritten Woche.
	const danachTermine = (vorne: boolean) =>
		[
			...extrasDanach.map((s): DanachEintrag => ({ art: 'extra', tag: extraTag(s), s })),
			...probenBeantwortet.map((p): DanachEintrag => ({
				art: 'probe',
				tag: p.termin.start.slice(0, 10),
				p
			}))
		].filter((e) => !danachGrenze || e.tag < danachGrenze === vorne);
	const danachVorne = $derived(
		nachTag([
			...wochen.slice(0, 2).map((w): DanachEintrag => ({ art: 'woche', tag: w.beginn, w })),
			...danachTermine(true)
		])
	);
	const danachHinten = $derived(
		nachTag([
			...wochen.slice(2).map((w): DanachEintrag => ({ art: 'woche', tag: w.beginn, w })),
			...(danachGrenze ? danachTermine(false) : [])
		])
	);
	const danachSchluessel = (e: DanachEintrag) =>
		e.art === 'woche' ? e.w.id : e.art === 'extra' ? e.s.termin.id : e.p.termin.id;
	/** „Jonas kommt“, „Jonas und Lena kommen nicht“, „Jonas kommt, Lena nicht“, „Du kommst“. */
	const kommtText = (terminId: string) => {
		const ja = minis.filter((mini) => probeAntwort(terminId, mini) === true).map(name);
		const nein = minis.filter((mini) => probeAntwort(terminId, mini) === false).map(name);
		if (!fuerKind) return ja.length ? 'Du kommst' : 'Du kommst nicht';
		const gruppe = (wer: string[], nicht: boolean) =>
			`${wer.join(' und ')} ${wer.length > 1 ? 'kommen' : 'kommt'}${nicht ? ' nicht' : ''}`;
		if (!nein.length) return gruppe(ja, false);
		if (!ja.length) return gruppe(nein, true);
		return `${gruppe(ja, false)}, ${nein.join(' und ')} nicht`;
	};
	const kommtJemand = (terminId: string) =>
		minis.some((mini) => probeAntwort(terminId, mini) === true);
	const dabeiText = (s: ExtraSicht) => {
		const wer = minis.filter((mini) => fixDabei(s, mini)).map(name);
		if (!fuerKind) return 'Du bist dabei';
		return `${wer.join(' und ')} ${wer.length > 1 ? 'sind' : 'ist'} dabei`;
	};
</script>

{#snippet danachZeile(e: DanachEintrag)}
	{#if e.art === 'woche'}
		{@const w = e.w}
		{@const auf = offeneWochen.includes(w.id)}
		<li>
			<button
				type="button"
				class="danach-zeile"
				aria-expanded={auf}
				onclick={() => wocheUmschalten(w.id)}
			>
				<span class="marke klein bereich" aria-hidden="true"
					><Datumsmarke
						von={w.beginn}
						bis={wochenEnde(w.beginn)}
						ton={zeitFarbe[zeitDerWoche(w.beginn)]}
					/></span
				>
				<span class="mitte">
					<span class="titel">{titel(w)}</span>
					<span class="text">{danachText(w)}</span>
				</span>
				{#if w.alle}<MinisStatus ton="alle" text="alle" />{:else}<span class="chip"
						>{abstand(w.beginn)}</span
					>{/if}
				<span class="pfeil" aria-hidden="true"><KlappPfeil offen={auf} groesse={18} /></span>
			</button>
			{#if auf}
				<div class="aufgeklappt">
					{#if w.alle}<p class="leise">
							Woche für alle: Wir bitten alle Minis zu ministrieren.
						</p>{/if}
					{@render woche(w, !w.alle)}
				</div>
			{/if}
		</li>
	{:else}
		{@const t = e.art === 'extra' ? e.s.termin : e.p.termin}
		{@const abgesagt = e.art === 'extra' ? e.s.abgesagt : e.p.abgesagt}
		{@const art =
			e.art === 'probe' && artWortNoetig(t.titel, e.p.art) ? `${PROBE_WORT[e.p.art]} · ` : ''}
		<li class:mit-aendern={e.art === 'probe' && !abgesagt}>
			<Zeile titel={t.titel} text="{art}{uhrzeit(t.start)} · {t.ort}">
				{#snippet vorne()}<span class="marke klein"
						><Datumsmarke datum={e.tag} ton={zeitFarbe[zeitAm(e.tag)]} /></span
					>{/snippet}
				{#snippet hinten()}{#if abgesagt}<MinisStatus
							ton="abgesagt"
							text="abgesagt"
						/>{:else if e.art === 'extra'}<MinisStatus
							ton="gut"
							text={dabeiText(e.s)}
						/>{:else}<span class="antwort-stand"
							><MinisStatus ton={kommtJemand(t.id) ? 'gut' : 'alle'} text={kommtText(t.id)} /><Knopf
								variante="leise"
								aria-label="Antwort ändern: {t.titel}, {formatTag(t.start)}"
								onclick={() => onaendern(t.id)}
								><span class="aendern-icon" aria-hidden="true"
									><Icon name="pencil" groesse={18} /></span
								><span class="aendern-wort">Ändern</span></Knopf
							></span
						>{/if}{/snippet}
			</Zeile>
		</li>
	{/if}
{/snippet}

{#if danachVorne.length}
	<section class="teil" aria-labelledby="danach-titel">
		<div class="ueberzeile-zeile">
			<h2 class="ueberzeile" id="danach-titel" tabindex="-1" bind:this={kopf}>Danach</h2>
			<button type="button" class="link-knopf" onclick={onganzerPlan}
				>Ganzer Plan<Icon name="chevron-right" groesse={16} /></button
			>
		</div>
		<ul class="karte zeilen">
			{#each danachVorne as e (danachSchluessel(e))}
				{@render danachZeile(e)}
			{/each}
			{#if wochen.length > 2}
				<li>
					<Zeile
						titel="Alle weiteren Wochen ({wochen.length - 2})"
						aufgeklappt={alleWeiteren}
						onclick={() => (alleWeiteren = !alleWeiteren)}
					/>
				</li>
				{#if alleWeiteren}
					{#each danachHinten as e (danachSchluessel(e))}
						{@render danachZeile(e)}
					{/each}
				{/if}
			{/if}
		</ul>
	</section>
{/if}

<style>
	.teil {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		min-width: 0;
	}
	/*
	 * Überzeile mit Link-Knopf rechts („Ganzer Plan“), auf Glas vor dem
	 * Tageshimmel (P9f2c Teil B), damit sie auch abends lesbar bleibt.
	 */
	.ueberzeile-zeile {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
		min-height: 24px;
		padding: 0 var(--abstand-1) 0 var(--abstand-3);
		border: 1px solid var(--glas-rand);
		border-radius: var(--radius-pille);
		background: var(--glas);
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.15;
		overflow-wrap: anywhere;
	}
	.ueberzeile {
		margin: 0;
		font-family: var(--schrift-text);
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--akzent);
	}
	.link-knopf {
		display: inline-flex;
		align-items: center;
		gap: 2px;
		min-height: 44px;
		margin: -10px 0;
		padding: 0 var(--abstand-1);
		border: 0;
		border-radius: var(--radius-mittel);
		background: none;
		color: var(--akzent);
		font: inherit;
		font-size: var(--text-klein);
		font-weight: 700;
		cursor: pointer;
		transition: background-color 0.15s;
	}
	.link-knopf:is(:hover, :focus-visible) {
		background: var(--akzent-hell);
	}
	.karte {
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		padding: var(--abstand-4);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		min-width: 0;
	}
	/* Karte mit Zeilen: Rand statt Schatten, Zeilen mit 4 px Abstand. */
	.karte.zeilen {
		list-style: none;
		margin: 0;
		padding: var(--abstand-2);
		gap: var(--abstand-1);
		border: 1px solid var(--farbe-linie);
	}
	.zeilen > li {
		min-width: 0;
	}
	/* Eine Zeile je Woche, ganz klickbar, rechts Chip und Pfeil (wie `Zeile`). */
	.danach-zeile {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		width: 100%;
		min-height: 44px;
		padding: var(--abstand-2);
		border: 0;
		border-radius: var(--radius-mittel);
		background: transparent;
		color: var(--text);
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition: background-color 0.15s;
	}
	.danach-zeile:is(:hover, :focus-visible) {
		background: var(--hintergrund);
	}
	.mitte {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
	}
	.mitte .titel {
		font-weight: 700;
		font-size: var(--text-lesen);
		line-height: 1.3;
		overflow-wrap: anywhere;
	}
	.mitte .text {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.pfeil {
		flex-shrink: 0;
		display: flex;
		color: var(--text-leise);
	}
	/* Abstand als ruhiger Chip (keine Statusaussage, darum kein MinisStatus). */
	.chip {
		flex-shrink: 0;
		padding: 2px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--flaeche-zart);
		color: var(--akzent-dunkel);
		font-size: var(--text-etikett);
		font-weight: 700;
		white-space: nowrap;
	}
	.marke {
		display: inline-flex;
	}
	/* Kompakte Datumsmarke (40 px), wie in „Bitte erledigen“. */
	.marke.klein :global(.datumsmarke) {
		flex-basis: 40px;
		width: 40px;
		height: 40px;
		border-radius: 10px;
	}
	.marke.klein :global(.datumsmarke .unten) {
		font-size: var(--text-lesen);
	}
	.marke.klein :global(.datumsmarke .oben) {
		font-size: var(--text-etikett);
	}
	/* Zeitraum („20–26“) in 40 px: kleinere Ziffern, damit nichts abgeschnitten wird. */
	.marke.bereich :global(.datumsmarke .unten) {
		font-size: var(--text-etikett);
		letter-spacing: -0.02em;
	}
	/* Aufgeklappter Inhalt einer Zeile, bündig mit ihrem Text. */
	.aufgeklappt {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		padding: var(--abstand-1) var(--abstand-2) var(--abstand-3);
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	/* Review K2: Chip und „Ändern“ rechts in der Zeile. */
	.antwort-stand {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: flex-end;
		gap: var(--abstand-1);
	}
	/*
	 * Block-0-Nachtrag (Handy): In schmalen Zeilen drückten Chip und „Ändern“
	 * den Probentitel zusammen („Minis-/Probe“). Dort steht „Ändern“ nur als
	 * Stift (44 px Ziel, Name bleibt „Antwort ändern: …“).
	 */
	.mit-aendern {
		container-type: inline-size;
	}
	.aendern-icon {
		display: none;
	}
	@container (max-width: 400px) {
		.aendern-icon {
			display: inline-flex;
		}
		.aendern-wort {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
		.antwort-stand :global(.knopf) {
			min-width: 44px;
			padding: 0;
		}
	}
</style>
