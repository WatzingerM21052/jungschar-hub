<!--
	Ein Elternbrief als Blatt Papier (Block F1): dieselbe Darstellung für die
	Vorschau im Editor, das Lesen in der App und den A4-Druck.

	- `vorschau`: offene Platzhalter gelb markiert, Bausteine anklickbar
	  (`onwahl`), dezente Linie dort, wo im Druck eine neue Seite beginnt.
	- `lesen`: Eltern in der App; Anmeldung, Foto-Zustimmung und die Zusage
	  zum Elternabend kommen als Snippets (Knopf bzw. Link) statt als Abschnitt
	  zum Ausfüllen.
	- `druck`: schwarz auf weiß, Abschnitte zum Abtrennen und Ankreuzen.

	Das Papier bleibt auch im Dunkelmodus hell, es ist ein Brief.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import zeichen from '#lib/assets/jungschar-zeichen.png';
	import Icon from '../Icon.svelte';
	import { PFARRE } from '../../ort';
	import {
		BAUSTEIN_ARTEN,
		ECK_ICONS,
		ECK_NAMEN,
		type Baustein,
		type Elternbrief
	} from '../../elternbriefe/modell';
	import {
		PLATZHALTER,
		briefWerte,
		eckWert,
		langesDatum,
		type BriefKontext,
		type PlatzhalterId
	} from '../../elternbriefe/platzhalter';
	import { satz, zeile, type Zeile } from '../../elternbriefe/satz';
	import { termineImZeitraum } from '../../elternbriefe/termine';
	import { zeitleiste } from '../../elternbriefe/elternabend';
	import { FOTO_ZUSTIMMUNG as FZ } from '../../verwaltung/fotoZustimmung';

	let {
		brief,
		kontext,
		modus,
		aktiv,
		onwahl,
		rueckmeldung,
		foto,
		zusage
	}: {
		brief: Elternbrief;
		kontext: BriefKontext;
		modus: 'vorschau' | 'lesen' | 'druck';
		/** Schlüssel des Bausteins, der im Editor gerade offen ist. */
		aktiv?: string;
		onwahl?: (k: string) => void;
		/** Nur `lesen`: Knopf zur Anmeldung; bekommt die gefüllte Frage. */
		rueckmeldung?: Snippet<[string]>;
		/** Nur `lesen`: Link zur Foto-Zustimmung. */
		foto?: Snippet;
		/** Nur `lesen`: Zusage zum Elternabend (Block F2). */
		zusage?: Snippet;
	} = $props();

	const werte = $derived(briefWerte(brief, kontext));
	const vorschau = $derived(modus === 'vorschau');
	const datum = $derived(
		langesDatum((brief.verschickt?.zeit ?? kontext.heute).slice(0, 10), false)
	);
	const titel = $derived(zeile(brief.titel, werte));

	const NAMEN = Object.fromEntries(PLATZHALTER.map((p) => [p.id, p.name])) as Record<
		PlatzhalterId,
		string
	>;

	const kurzTag = new Intl.DateTimeFormat('de-AT', { weekday: 'short' });
	const kurzDatum = new Intl.DateTimeFormat('de-AT', { day: 'numeric', month: 'short' });
	const mittag = (tag: string) => new Date(`${tag.slice(0, 10)}T12:00`);
	const uhrzeit = (iso: string) => {
		const z = iso.slice(11, 16);
		return z && z !== '00:00' ? `${z} Uhr` : '';
	};

	/** Gefüllte Frage der Rückmeldung als Text (offen bleibt „…“). */
	const frageText = (frage: string) =>
		zeile(frage, werte)
			.map((s) => ('text' in s ? s.text : (s.wert ?? '…')))
			.join('');

	/** Ob ein Baustein in Lesen/Druck etwas zu zeigen hat. */
	function hatInhalt(b: Baustein): boolean {
		switch (b.art) {
			case 'text':
			case 'gruss':
				return b.text.trim().length > 0;
			case 'packliste':
				return (kontext.lager?.packliste ?? []).some((k) => k.posten.length > 0);
			case 'ablauf':
				return ablaufTage().length > 0 || (kontext.aktion?.ablauf.length ?? 0) > 0;
			case 'termine':
				return termineImZeitraum(kontext.termine ?? [], b.von, b.bis).length > 0;
			case 'team':
				return kontext.leitung.length > 0;
			case 'rueckmeldung':
				return modus !== 'lesen' || !!rueckmeldung;
			case 'foto':
				return modus !== 'lesen' || !!foto;
			case 'tagesordnung':
				return (kontext.elternabend?.tagesordnung.length ?? 0) > 0;
			case 'zusage':
				return modus !== 'lesen' || !!zusage;
			default:
				return true;
		}
	}

	const ablaufTage = () => (kontext.lager?.tage ?? []).filter((t) => t.titel?.trim());
	const zeiten = $derived(
		kontext.elternabend
			? new Map(zeitleiste(kontext.elternabend).zeilen.map((z) => [z.k, z.von]))
			: new Map<string, string>()
	);
</script>

{#snippet stuecke(z: Zeile)}{#each z as s, i (i)}{#if 'text' in s}{#if s.fett}<strong
					>{s.text}</strong
				>{:else}{s.text}{/if}{:else if s.wert}{#if s.fett}<strong>{s.wert}</strong
				>{:else}{s.wert}{/if}{:else if vorschau}<mark class="offen" title="Platzhalter ohne Wert"
				>{NAMEN[s.platzhalter]}</mark
			>{:else}<span class="luecke"><span class="unsichtbar">noch offen</span></span
			>{/if}{/each}{/snippet}

{#snippet text(t: string)}
	{#each satz(t, werte) as b, i (i)}
		{#if b.art === 'titel'}
			<h3>{@render stuecke(b.zeile)}</h3>
		{:else if b.art === 'absatz'}
			<p>
				{#each b.zeilen as z, j (j)}{#if j}<br />{/if}{@render stuecke(z)}{/each}
			</p>
		{:else}
			<ul class="punkte">
				{#each b.punkte as p, j (j)}<li>{@render stuecke(p)}</li>{/each}
			</ul>
		{/if}
	{/each}
{/snippet}

{#snippet leerHinweis(satzText: string)}
	{#if vorschau}<p class="leer-hinweis">{satzText}</p>{/if}
{/snippet}

{#snippet feld(name: string, breit = false)}
	<div class="feld" class:breit>
		<span class="feld-linie"></span>
		<span class="feld-name">{name}</span>
	</div>
{/snippet}

{#snippet schnitt()}
	<div class="schnitt" aria-hidden="true">
		<span class="schere"><Icon name="scissors" groesse="1.1em" /></span>
	</div>
{/snippet}

{#snippet inhalt(b: Baustein)}
	{#if b.art === 'text'}
		{@render text(b.text)}
	{:else if b.art === 'eckdaten'}
		<dl class="eck">
			{#each b.felder as f (f)}
				{@const wert = eckWert(f, werte, kontext.aktion)}
				<div class="eck-zeile">
					<span class="eck-icon" aria-hidden="true"><Icon name={ECK_ICONS[f]} groesse="1em" /></span
					>
					<dt>{ECK_NAMEN[f]}</dt>
					<dd>
						{#if wert}{wert}{:else if vorschau}<mark class="offen">noch eintragen</mark>{:else}<span
								class="luecke"><span class="unsichtbar">noch offen</span></span
							>{/if}
					</dd>
				</div>
			{/each}
		</dl>
	{:else if b.art === 'packliste'}
		{@const liste = (kontext.lager?.packliste ?? []).filter((k) => k.posten.length)}
		{#if liste.length}
			<div class="pack">
				{#each liste as k (k.kategorie)}
					<div class="pack-gruppe">
						<h4>{k.kategorie}</h4>
						<ul>
							{#each k.posten as p, i (i)}<li>
									<span class="kaestchen" aria-hidden="true"></span>{p}
								</li>{/each}
						</ul>
					</div>
				{/each}
			</div>
		{:else}
			{@render leerHinweis('Die Packliste ist noch leer. Sie kommt aus der Lager-Organisation.')}
		{/if}
	{:else if b.art === 'ablauf'}
		{@const tage = ablaufTage()}
		{#if tage.length}
			<ol class="tage">
				{#each tage as t (t.datum)}
					<li>
						<span class="tag-datum">
							<span class="tag-kurz">{kurzTag.format(mittag(t.datum))}</span>
							<span class="tag-zahl">{kurzDatum.format(mittag(t.datum))}</span>
						</span>
						<span class="tag-titel">{t.titel}</span>
					</li>
				{/each}
			</ol>
		{:else if kontext.aktion?.ablauf.length}
			<ol class="ablauf">
				{#each kontext.aktion.ablauf as a, i (i)}
					<li><span class="ablauf-wann">{a.wann}</span><span>{a.was}</span></li>
				{/each}
			</ol>
		{:else}
			{@render leerHinweis('Für diese Aktion ist noch kein Ablauf eingetragen.')}
		{/if}
	{:else if b.art === 'termine'}
		{@const liste = termineImZeitraum(kontext.termine ?? [], b.von, b.bis)}
		{#if liste.length}
			<ul class="termine">
				{#each liste as t (t.start + t.titel)}
					<li>
						<span class="termin-datum">
							<span class="tag-kurz">{kurzTag.format(mittag(t.start))}</span>
							<span class="tag-zahl">{kurzDatum.format(mittag(t.start))}</span>
						</span>
						<span class="termin-was">
							<span class="termin-titel">{t.titel}</span>
							<span class="termin-wo">{[uhrzeit(t.start), t.ort].filter(Boolean).join(', ')}</span>
						</span>
					</li>
				{/each}
			</ul>
		{:else}
			{@render leerHinweis(
				`Zwischen ${langesDatum(b.von, false)} und ${langesDatum(b.bis, false)} steht noch nichts im Kalender.`
			)}
		{/if}
	{:else if b.art === 'team'}
		{#if kontext.leitung.length}
			<ul class="team">
				{#each kontext.leitung as name (name)}
					<li><span class="team-initiale" aria-hidden="true">{name.slice(0, 1)}</span>{name}</li>
				{/each}
			</ul>
		{:else}
			{@render leerHinweis('Für diese Gruppen ist noch keine Leitung eingetragen.')}
		{/if}
	{:else if b.art === 'rueckmeldung'}
		{#if modus === 'lesen'}
			{#if rueckmeldung}{@render rueckmeldung(frageText(b.frage))}{/if}
		{:else}
			<div class="abschnitt">
				{@render schnitt()}
				<h3>Rückmeldung</h3>
				<p class="klein">
					{#if werte.Anmeldeschluss}
						Bitte abtrennen und bis {werte.Anmeldeschluss} bei der Leitung abgeben.
					{:else}
						Bitte abtrennen und bei der Leitung abgeben.
					{/if}
				</p>
				<div class="felder">
					{@render feld('Name des Kindes', true)}
					{@render feld('Gruppe')}
				</div>
				<ul class="wahl">
					<li>
						<span class="kaestchen" aria-hidden="true"></span>Ja. {@render stuecke(
							zeile(b.frage, werte)
						)}
					</li>
					<li><span class="kaestchen" aria-hidden="true"></span>Nein, diesmal leider nicht.</li>
				</ul>
				<div class="felder">
					{@render feld('Datum')}
					{@render feld('Unterschrift eines Elternteils', true)}
				</div>
			</div>
		{/if}
	{:else if b.art === 'tagesordnung'}
		{#if kontext.elternabend?.tagesordnung.length}
			<ol class="ablauf">
				{#each kontext.elternabend.tagesordnung as p (p.k)}
					<li>
						<span class="ablauf-wann">{zeiten.get(p.k)}</span><span
							>{p.titel}{#if p.wer?.trim()}<span class="wer">({p.wer.trim()})</span>{/if}</span
						>
					</li>
				{/each}
			</ol>
		{:else}
			{@render leerHinweis(
				'Die Tagesordnung ist noch leer. Sie kommt aus der Planung des Elternabends.'
			)}
		{/if}
	{:else if b.art === 'zusage'}
		{#if modus === 'lesen'}
			{#if zusage}{@render zusage()}{/if}
		{:else}
			<div class="abschnitt">
				{@render schnitt()}
				<h3>Rückmeldung zum Elternabend</h3>
				<p class="klein">
					{#if werte.Datum}
						{werte.Datum}. Bitte abtrennen und bei der Leitung abgeben.
					{:else}
						Bitte abtrennen und bei der Leitung abgeben.
					{/if}
				</p>
				<div class="felder">
					{@render feld('Name des Kindes', true)}
					{@render feld('Gruppe')}
				</div>
				<ul class="wahl">
					<li><span class="kaestchen" aria-hidden="true"></span>Wir kommen.</li>
					<li><span class="kaestchen" aria-hidden="true"></span>Wir kommen leider nicht.</li>
				</ul>
				<div class="felder">
					{@render feld('Unterschrift eines Elternteils', true)}
				</div>
			</div>
		{/if}
	{:else if b.art === 'foto'}
		{#if modus === 'lesen'}
			{#if foto}{@render foto()}{/if}
		{:else}
			<div class="abschnitt">
				{@render schnitt()}
				<h3>Zustimmung: {FZ.titel}</h3>
				<p class="klein">{FZ.einleitung}</p>
				<ul class="punkte klein">
					{#each FZ.umfang as u (u)}<li>{u}</li>{/each}
				</ul>
				<p class="klein leise">{FZ.versprechen.join(' ')}</p>
				<ul class="wahl">
					<li>
						<span class="kaestchen" aria-hidden="true"></span><strong>{FZ.zustimmung}</strong>
					</li>
				</ul>
				<div class="felder">
					{@render feld(FZ.anmerkung, true)}
				</div>
				<div class="felder">
					{@render feld('Name des Kindes', true)}
					{@render feld('Datum')}
				</div>
				<div class="felder">
					{@render feld('Unterschrift eines Elternteils', true)}
					{@render feld('Unterschrift des Kindes (ab 14)', true)}
				</div>
			</div>
		{/if}
	{:else if b.art === 'gruss'}
		<div class="gruss">{@render text(b.text)}</div>
	{/if}
{/snippet}

<div class="buehne" data-ansicht={modus}>
	<article class="blatt" aria-label="Elternbrief">
		<header class="kopf">
			<div class="absender">
				<img class="zeichen" src={zeichen} alt="" width="34" height="35" />
				<div>
					<p class="absender-name">Katholische Jungschar</p>
					<p class="absender-ort">{PFARRE}</p>
				</div>
			</div>
			<p class="datum">{datum}</p>
		</header>
		<div class="zierlinie" aria-hidden="true"><i></i><i></i><i></i></div>

		<h2 class="betreff">{@render stuecke(titel)}</h2>

		{#each brief.bausteine as b (b.k)}
			{#if vorschau || hatInhalt(b)}
				<section
					class="baustein art-{b.art}"
					class:aktiv={vorschau && aktiv === b.k}
					class:waehlbar={vorschau && !!onwahl}
				>
					{@render inhalt(b)}
					{#if vorschau && onwahl}
						<button
							type="button"
							class="waehlen"
							aria-label="{BAUSTEIN_ARTEN[b.art].name} bearbeiten"
							aria-pressed={aktiv === b.k}
							onclick={() => onwahl?.(b.k)}
						></button>
					{/if}
				</section>
			{/if}
		{/each}

		<footer class="fuss">
			<span>Katholische Jungschar · {PFARRE}</span>
		</footer>
	</article>
</div>

<style>
	.buehne {
		container-type: inline-size;
		--blatt-papier: #fffdf8;
		--blatt-tinte: #2b2a28;
		--blatt-leise: #6a655c;
		--blatt-linie: #e6dfd2;
		--blatt-flaeche: #f6f1e6;
		--blatt-akzent: #0b5b62;
		--blatt-akzent-zart: #e3f0ef;
		--blatt-marke: #fbe7a1;
		--blatt-umbruch: rgb(11 91 98 / 0.28);
	}

	.blatt {
		position: relative;
		box-sizing: border-box;
		min-height: calc(100cqw * 297 / 210);
		padding: max(22px, 8.6cqw) max(20px, 8.6cqw) max(22px, 6cqw);
		background: var(--blatt-papier);
		color: var(--blatt-tinte);
		font-family: var(--schrift-text);
		/* A4: 11 pt auf 210 mm sind rund 1,85 % der Breite. */
		font-size: max(14px, 1.85cqw);
		line-height: 1.55;
		border-radius: 3px;
		box-shadow:
			0 1px 2px rgb(40 30 10 / 0.08),
			0 8px 28px rgb(40 30 10 / 0.12);
		color-scheme: light;
		overflow-wrap: anywhere;
		display: flex;
		flex-direction: column;
	}
	:global(:root[data-modus='dunkel']) .blatt {
		box-shadow:
			0 1px 2px rgb(0 0 0 / 0.4),
			0 12px 40px rgb(0 0 0 / 0.55);
	}
	/* Wo im Druck eine neue Seite beginnt (nur, wenn die Vorschau maßstäblich ist). */
	@container (min-width: 700px) {
		[data-ansicht='vorschau'] .blatt {
			background-image: repeating-linear-gradient(
				to bottom,
				transparent 0,
				transparent calc(141.42cqw - 1px),
				var(--blatt-umbruch) calc(141.42cqw - 1px),
				var(--blatt-umbruch) 141.42cqw
			);
		}
	}

	/* ── Kopf ─────────────────────────────────────────────────────────── */
	.kopf {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 1em;
		flex-wrap: wrap;
	}
	.absender {
		display: flex;
		align-items: center;
		gap: 0.7em;
	}
	.zeichen {
		width: 2.3em;
		height: auto;
	}
	.kopf p {
		margin: 0;
	}
	.absender-name {
		font-family: var(--schrift-anzeige);
		font-size: 1.15em;
		line-height: 1.15;
		color: var(--blatt-akzent);
	}
	.absender-ort,
	.datum {
		font-size: max(12px, 0.82em);
		color: var(--blatt-leise);
	}
	.datum {
		padding-top: 0.35em;
	}
	.zierlinie {
		display: flex;
		gap: 3px;
		margin: 1.1em 0 1.9em;
	}
	.zierlinie i {
		height: 2px;
		background: var(--blatt-akzent);
	}
	.zierlinie i:nth-child(1) {
		flex: 1;
	}
	.zierlinie i:nth-child(2) {
		width: 2.2em;
		background: #c9302c;
	}
	.zierlinie i:nth-child(3) {
		width: 0.9em;
		background: #e8b730;
	}

	.betreff {
		margin: 0 0 1.1em;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 1.75em;
		line-height: 1.15;
		color: var(--blatt-tinte);
		text-wrap: balance;
	}

	/* ── Bausteine ────────────────────────────────────────────────────── */
	.baustein {
		position: relative;
		margin: 0 -0.6em 0.95em;
		padding: 0.2em 0.6em;
		border-radius: 6px;
		transition:
			background-color 0.15s,
			box-shadow 0.15s;
	}
	.waehlbar:hover {
		background: rgb(11 91 98 / 0.045);
	}
	.baustein.aktiv {
		background: rgb(11 91 98 / 0.06);
		box-shadow: inset 3px 0 0 var(--blatt-akzent);
	}
	.waehlen {
		position: absolute;
		inset: 0;
		width: 100%;
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: inherit;
		background: transparent;
		cursor: pointer;
	}
	.waehlen:focus-visible {
		outline: 2px solid var(--blatt-akzent);
		outline-offset: 2px;
	}

	.baustein :global(p) {
		margin: 0 0 0.75em;
	}
	.baustein :global(p:last-child) {
		margin-bottom: 0;
	}
	.baustein :global(h3) {
		margin: 1.1em 0 0.3em;
		font-size: 1em;
		font-weight: 700;
		color: var(--blatt-akzent);
		letter-spacing: 0.01em;
	}
	.baustein :global(h3:first-child) {
		margin-top: 0.2em;
	}
	.punkte {
		margin: 0 0 0.75em;
		padding-left: 1.2em;
	}
	.punkte li {
		margin-bottom: 0.25em;
	}
	.punkte li::marker {
		color: var(--blatt-akzent);
	}

	.offen {
		padding: 0 0.3em;
		border-radius: 3px;
		background: var(--blatt-marke);
		color: var(--blatt-tinte);
		box-shadow: inset 0 -1px 0 #d9b443;
		font-size: 0.94em;
	}
	.luecke {
		display: inline-block;
		width: 6.5em;
		height: 1em;
		border-bottom: 1px solid var(--blatt-tinte);
		vertical-align: -0.15em;
	}
	.leer-hinweis {
		margin: 0;
		padding: 0.6em 0.8em;
		border: 1px dashed var(--blatt-linie);
		border-radius: 6px;
		color: var(--blatt-leise);
		font-size: 0.88em;
		font-style: italic;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	/* Eckdaten: Kasten in zwei Spalten */
	.eck {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(13em, 1fr));
		gap: 0.55em 1.6em;
		margin: 0.2em 0;
		padding: 0.95em 1.1em;
		background: var(--blatt-akzent-zart);
		border-radius: 8px;
		border-left: 3px solid var(--blatt-akzent);
	}
	.eck-zeile {
		display: grid;
		grid-template-columns: 1.4em 1fr;
		column-gap: 0.4em;
		align-content: start;
		align-items: start;
	}
	.eck-icon {
		grid-row: span 2;
		padding-top: 0.15em;
		color: var(--blatt-akzent);
	}
	.eck dt {
		font-size: max(12px, 0.74em);
		font-weight: 700;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--blatt-leise);
	}
	.eck dd {
		margin: 0;
		font-weight: 700;
	}

	/* Packliste mit Kästchen */
	.pack {
		columns: 2 15em;
		column-gap: 2em;
	}
	.pack-gruppe {
		break-inside: avoid;
		margin-bottom: 0.8em;
	}
	.pack h4 {
		margin: 0 0 0.3em;
		font-size: max(12px, 0.78em);
		font-weight: 700;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--blatt-akzent);
	}
	.pack ul,
	.wahl {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.pack li,
	.wahl li {
		display: flex;
		gap: 0.55em;
		align-items: baseline;
		padding: 0.12em 0;
	}
	.kaestchen {
		flex: none;
		width: 0.8em;
		height: 0.8em;
		border: 1.3px solid var(--blatt-tinte);
		border-radius: 2px;
		transform: translateY(0.08em);
	}

	/* Ablauf */
	.tage {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(8.5em, 1fr));
		gap: 0.5em;
		margin: 0.2em 0;
		padding: 0;
		list-style: none;
	}
	.tage li {
		padding: 0.55em 0.7em 0.6em;
		border: 1px solid var(--blatt-linie);
		border-top: 3px solid var(--blatt-akzent);
		border-radius: 6px;
		background: var(--blatt-papier);
		break-inside: avoid;
	}
	.tag-datum,
	.termin-datum {
		display: flex;
		gap: 0.35em;
		align-items: baseline;
		font-size: max(12px, 0.8em);
		color: var(--blatt-leise);
	}
	.tag-kurz {
		font-weight: 700;
		color: var(--blatt-akzent);
		text-transform: uppercase;
		letter-spacing: 0.04em;
	}
	.tag-titel {
		display: block;
		margin-top: 0.15em;
		font-weight: 700;
		line-height: 1.3;
	}
	.ablauf {
		margin: 0.2em 0;
		padding: 0;
		list-style: none;
		border-left: 2px solid var(--blatt-linie);
	}
	.ablauf li {
		display: grid;
		grid-template-columns: 6.5em 1fr;
		gap: 0.8em;
		padding: 0.25em 0 0.25em 0.9em;
	}
	.ablauf-wann {
		font-weight: 700;
		color: var(--blatt-akzent);
	}
	.ablauf .wer {
		margin-left: 0.3em;
		color: var(--blatt-leise);
	}

	/* Termine */
	.termine {
		margin: 0.2em 0;
		padding: 0;
		list-style: none;
	}
	.termine li {
		display: grid;
		grid-template-columns: 7em 1fr;
		gap: 0.8em;
		padding: 0.45em 0;
		border-bottom: 1px solid var(--blatt-linie);
		break-inside: avoid;
	}
	.termine li:last-child {
		border-bottom: 0;
	}
	.termin-datum {
		font-size: 0.9em;
		padding-top: 0.05em;
	}
	.termin-was {
		display: flex;
		flex-direction: column;
	}
	.termin-titel {
		font-weight: 700;
		line-height: 1.3;
	}
	.termin-wo {
		font-size: max(12px, 0.85em);
		color: var(--blatt-leise);
	}

	/* Team */
	.team {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5em;
		margin: 0.2em 0;
		padding: 0;
		list-style: none;
	}
	.team li {
		display: inline-flex;
		align-items: center;
		gap: 0.5em;
		padding: 0.25em 0.9em 0.25em 0.3em;
		border: 1px solid var(--blatt-linie);
		border-radius: 999px;
		background: var(--blatt-flaeche);
		font-weight: 700;
	}
	.team-initiale {
		display: grid;
		place-items: center;
		width: 1.7em;
		height: 1.7em;
		border-radius: 50%;
		background: var(--blatt-akzent);
		color: #fff;
		font-family: var(--schrift-anzeige);
		font-size: 0.9em;
	}

	/* Abschnitte zum Abtrennen */
	.abschnitt {
		margin-top: 0.8em;
		padding-top: 1.3em;
		break-inside: avoid;
	}
	.schnitt {
		position: relative;
		height: 0;
		margin: -1.3em -0.6em 1.3em;
		border-top: 1.5px dashed var(--blatt-leise);
	}
	.schere {
		position: absolute;
		left: 1.2em;
		top: -0.62em;
		padding: 0 0.3em;
		background: var(--blatt-papier);
		color: var(--blatt-leise);
		line-height: 1;
	}
	.aktiv .schere {
		background: color-mix(in srgb, var(--blatt-papier), var(--blatt-akzent) 6%);
	}
	.abschnitt h3 {
		margin-top: 0 !important;
	}
	.klein {
		font-size: 0.88em;
	}
	.leise {
		color: var(--blatt-leise);
	}
	.felder {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4em 1.6em;
		margin: 1.4em 0 0.3em;
	}
	.feld {
		flex: 1 1 8em;
		display: flex;
		flex-direction: column;
		gap: 0.2em;
	}
	.feld.breit {
		flex: 2 1 14em;
	}
	.feld-linie {
		height: 1.6em;
		border-bottom: 1px solid var(--blatt-tinte);
	}
	.feld-name {
		font-size: max(12px, 0.74em);
		color: var(--blatt-leise);
	}
	.wahl {
		margin-top: 0.9em;
	}
	.wahl li {
		padding: 0.2em 0;
	}

	/* Gruß */
	.gruss :global(p:last-child) {
		margin-top: 0.4em;
		font-family: var(--schrift-anzeige);
		font-size: 1.2em;
		line-height: 1.3;
		color: var(--blatt-akzent);
	}

	.fuss {
		margin-top: auto;
		padding-top: 2.2em;
		font-size: max(12px, 0.72em);
		color: var(--blatt-leise);
		text-align: center;
		letter-spacing: 0.03em;
	}

	@media (prefers-reduced-motion: reduce) {
		.baustein {
			transition: none;
		}
	}

	@media print {
		@page {
			size: A4;
			margin: 14mm 16mm;
		}
		.blatt {
			min-height: 0;
			padding: 0;
			font-size: 10pt;
			line-height: 1.4;
			box-shadow: none !important;
			background: #fff !important;
			background-image: none !important;
		}
		.baustein {
			margin: 0 0 0.55em;
			padding: 0;
			background: none !important;
			box-shadow: none !important;
		}
		.pack {
			columns: 3;
		}
		.pack-gruppe {
			margin-bottom: 0.4em;
		}
		.abschnitt {
			margin-top: 0.3em;
			padding-top: 1.4em;
		}
		/* Die Schnittlinie bleibt im Abschnitt, sonst zerteilt sie der Seitenrand. */
		.schnitt {
			margin: -0.7em 0 0.9em;
		}
		.tage {
			grid-template-columns: repeat(auto-fit, minmax(7.6em, 1fr));
		}
		.termine {
			columns: 2;
			column-gap: 2em;
		}
		.termine li {
			grid-template-columns: 5.6em 1fr;
			padding: 0.3em 0;
		}
		.waehlen,
		.leer-hinweis {
			display: none;
		}
		.eck,
		.tage li,
		.team li {
			-webkit-print-color-adjust: exact;
			print-color-adjust: exact;
		}
		.eck,
		.pack-gruppe,
		.abschnitt,
		.gruss,
		.termine li {
			break-inside: avoid;
		}
		.betreff,
		.baustein :global(h3) {
			break-after: avoid;
		}
		.fuss {
			display: none;
		}
	}
</style>
