<script lang="ts">
	import { randVerlauf } from '#lib/randVerlauf.ts';
	import { resolve } from '$app/paths';
	import Blaettern from '#lib/components/Blaettern.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import ArchivSuchfeld from '#lib/components/archiv/ArchivSuchfeld.svelte';
	import { ARCHIV_ZUSATZ, passtZurSuche, type ArchivBereich } from '#lib/archiv.ts';
	import {
		archivEintraege,
		archivSuchtext,
		nachMonaten,
		type ArchivEintrag
	} from '#lib/demo/archivEintraege.svelte.ts';

	/*
	 * Archiv als Zeitstrahl (Design-Runde 13.12., Entwurf F, Standard): alle
	 * Bereiche auf einer Linie, von heute zurück, nach Monaten. Oben blendet man
	 * Bereiche ein und aus (mehrere gleichzeitig); jeder Bereich hat Farbe,
	 * Symbol und Wort, eine Legende braucht es nicht. Jede Größe passt: höchstens
	 * 60 Einträge je Seite, darunter Blättern.
	 */
	let {
		bereiche,
		auswahl = $bindable(null)
	}: {
		bereiche: readonly { id: ArchivBereich; label: string }[];
		/** Eingeblendete Bereiche; `null` = alle. */
		auswahl?: ArchivBereich[] | null;
	} = $props();

	let suche = $state('');
	let seite = $state(0);
	const PRO_SEITE = 60;

	const alleIds = $derived(bereiche.map((b) => b.id));
	const an = $derived(auswahl ?? alleIds);
	const alle = $derived(archivEintraege(alleIds));
	const gesucht = $derived(alle.filter((e) => passtZurSuche(suche, archivSuchtext(e))));
	const zahl = $derived(
		Object.fromEntries(alleIds.map((b) => [b, gesucht.filter((e) => e.bereich === b).length]))
	);
	const treffer = $derived(gesucht.filter((e) => an.includes(e.bereich)));
	$effect(() => {
		void suche;
		void an;
		seite = 0;
	});
	const seiten = $derived(Math.max(1, Math.ceil(treffer.length / PRO_SEITE)));
	const seiteJetzt = $derived(Math.min(seite, seiten - 1));
	const monate = $derived(
		nachMonaten(treffer.slice(seiteJetzt * PRO_SEITE, (seiteJetzt + 1) * PRO_SEITE))
	);

	function umschalten(b: ArchivBereich) {
		const neu = an.includes(b) ? an.filter((x) => x !== b) : [...an, b];
		auswahl = neu.length === alleIds.length ? null : neu;
	}

	const tagZahl = (d: string) => String(Number(d.slice(8, 10)));
	const wochentag = new Intl.DateTimeFormat('de-AT', { weekday: 'short' });
	const wt = (d: string) => wochentag.format(new Date(`${d}T12:00`)).replace('.', '');
	const voll = new Intl.DateTimeFormat('de-AT', { dateStyle: 'full' });
	const vollDatum = (d: string) => voll.format(new Date(`${d}T12:00`));
</script>

<section class="zeitstrahl" aria-label="Archiv">
	<div class="werkzeug">
		<ArchivSuchfeld bind:wert={suche} />
		<div {@attach randVerlauf} class="filter" role="group" aria-label="Bereiche zeigen">
			{#each bereiche as b (b.id)}
				<button
					type="button"
					class="chip"
					style:--ton="var(--ton-{b.id})"
					aria-pressed={an.includes(b.id)}
					onclick={() => umschalten(b.id)}
				>
					<span class="chip-symbol" aria-hidden="true"
						>{#if an.includes(b.id)}<Icon name="check" groesse={14} />{:else}<Icon
								name={ARCHIV_ZUSATZ[b.id].icon}
								groesse={14}
							/>{/if}</span
					>
					{b.label}
					<span class="chip-zahl">{zahl[b.id]}</span>
				</button>
			{/each}
			{#if auswahl}
				<button type="button" class="alle" onclick={() => (auswahl = null)}>Alle zeigen</button>
			{/if}
		</div>
	</div>

	{#if treffer.length}
		<div class="linie-start" aria-hidden="true">
			<span class="jetzt-punkt"></span><span class="jetzt-text">Heute</span>
		</div>
		{#each monate as m (m.monat)}
			<section class="monat" aria-label={m.name}>
				<h2 class="monat-kopf">
					<span class="monat-name">{m.name}</span>
					<span class="monat-zahl"
						>{m.eintraege.length}
						{m.eintraege.length === 1 ? 'Eintrag' : 'Einträge'}</span
					>
				</h2>
				<ol class="liste">
					{#each m.eintraege as e (e.id)}
						{@render eintrag(e)}
					{/each}
				</ol>
			</section>
		{/each}
		{#if treffer.length > PRO_SEITE}
			<div class="blaettern">
				<Blaettern
					seite={seiteJetzt}
					proSeite={PRO_SEITE}
					gesamt={treffer.length}
					was="Einträge"
					onseite={(s) => (seite = s)}
				/>
			</div>
		{/if}
		{#if seiteJetzt === seiten - 1}
			<p class="linie-ende">
				<span class="ende-punkt" aria-hidden="true"></span>
				{bereiche.some((b) => b.id === 'termine')
					? 'Vergangene Termine stehen hier ein Jahr lang.'
					: 'Das war alles.'}
			</p>
		{/if}
	{:else if alle.length}
		<p class="leer" role="status">
			{an.length ? 'Nichts gefunden.' : 'Kein Bereich eingeblendet.'}
		</p>
	{:else}
		<p class="leer">Noch nichts im Archiv. Was vorbei oder erledigt ist, landet hier.</p>
	{/if}
</section>

{#snippet eintrag(e: ArchivEintrag)}
	{@const z = ARCHIV_ZUSATZ[e.bereich]}
	<li class="eintrag" style:--ton="var(--ton-{e.bereich})">
		<time class="datum" datetime={e.datum} title={vollDatum(e.datum)}>
			<span class="tag">{tagZahl(e.datum)}</span>
			<span class="wt">{wt(e.datum)}</span>
		</time>
		<span class="knoten" aria-hidden="true"><Icon name={z.icon} groesse={16} /></span>
		<div class="karte">
			<div class="kopf">
				<span class="art">{z.einzahl}</span>
				{#if e.link}
					<a class="titel" href={resolve(e.link.pfad, { id: e.link.id })}>{e.titel}</a>
				{:else if e.fund}
					<a class="titel" href="{resolve('/fundbuero')}#{e.fund}">{e.titel}</a>
				{:else}
					<b class="titel">{e.titel}</b>
				{/if}
				{#if e.unter}<span class="unter">{e.unter}</span>{/if}
				{#if e.marken.length}
					<span class="marken">
						{#each e.marken as m (m.text)}
							<span class="marke marke-{m.art}">{m.text}</span>
						{/each}
					</span>
				{/if}
			</div>
			{#if e.farbe}
				<span class="album" aria-hidden="true" style:--album={e.farbe}>
					<span></span><span></span><span></span>
				</span>
			{/if}
			{#if e.text}
				<details class="mehr">
					<summary>Text lesen</summary>
					<p>{e.text}</p>
				</details>
			{/if}
		</div>
	</li>
{/snippet}

<style>
	.zeitstrahl {
		--spalte-datum: 52px;
		--spalte-knoten: 34px;
		--linie-x: calc(var(--spalte-datum) + var(--abstand-2) + var(--spalte-knoten) / 2);
		margin-top: var(--abstand-2);
	}
	.werkzeug {
		display: grid;
		gap: var(--abstand-3);
		margin-bottom: var(--abstand-4);
	}
	@media (min-width: 900px) {
		.werkzeug {
			grid-template-columns: minmax(240px, 340px) minmax(0, 1fr);
			align-items: center;
		}
	}

	/* Filter: Chips mit Farbe des Bereichs; an = gefüllt mit Haken, aus = Umriss mit Symbol. */
	.filter {
		min-width: 0;
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.chip {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 38px;
		padding: 0 var(--abstand-2) 0 6px;
		border: 1.5px solid color-mix(in srgb, var(--ton) 45%, var(--farbe-linie));
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: var(--text-mittel);
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.15s,
			border-color 0.15s;
	}
	.chip-symbol {
		display: grid;
		place-items: center;
		width: 24px;
		height: 24px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--ton) 14%, var(--flaeche));
		color: var(--ton);
	}
	.chip[aria-pressed='true'] {
		border-color: var(--ton);
		background: color-mix(in srgb, var(--ton) 10%, var(--flaeche));
	}
	.chip[aria-pressed='true'] .chip-symbol {
		background: var(--ton);
		color: var(--flaeche);
	}
	.chip[aria-pressed='false'] {
		color: var(--text-leise);
	}
	.chip:hover {
		border-color: var(--ton);
	}
	.chip-zahl {
		min-width: 1.6em;
		padding: 0 6px;
		border-radius: var(--radius-pille);
		background: var(--flaeche-zart);
		color: var(--text-leise);
		font-size: var(--text-etikett);
		font-variant-numeric: tabular-nums;
		text-align: center;
	}
	.alle {
		min-height: 38px;
		padding: 0 var(--abstand-2);
		border: 0;
		background: none;
		color: var(--akzent);
		font: inherit;
		font-size: var(--text-mittel);
		font-weight: 700;
		text-decoration: underline;
		cursor: pointer;
	}
	.chip:focus-visible,
	.alle:focus-visible,
	.titel:focus-visible,
	summary:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}

	/*
	 * Die Linie: oben „Heute“ als leuchtender Punkt, unten ein leerer Ring als
	 * Ende. Sie läuft durch die Knoten der Einträge und die Monatsköpfe.
	 */
	.linie-start,
	.monat,
	.linie-ende {
		position: relative;
	}
	.linie-start::before,
	.monat::before,
	.linie-ende::before {
		content: '';
		position: absolute;
		left: calc(var(--linie-x) - 1.5px);
		top: 0;
		bottom: 0;
		width: 3px;
		background: color-mix(in srgb, var(--akzent) 28%, var(--farbe-linie));
	}
	.linie-start {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		height: 34px;
		padding-left: calc(var(--linie-x) - 8px);
	}
	.linie-start::before {
		top: 50%;
	}
	.jetzt-punkt {
		position: relative;
		width: 16px;
		height: 16px;
		border-radius: 50%;
		background: var(--akzent);
		box-shadow: 0 0 0 5px color-mix(in srgb, var(--akzent) 22%, transparent);
	}
	.jetzt-text {
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--akzent);
	}
	.linie-ende {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		margin: 0;
		padding: var(--abstand-3) 0 0 calc(var(--linie-x) - 8px);
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	.linie-ende::before {
		bottom: auto;
		height: calc(var(--abstand-3) + 8px);
		background: linear-gradient(
			color-mix(in srgb, var(--akzent) 28%, var(--farbe-linie)),
			transparent
		);
	}
	.ende-punkt {
		position: relative;
		width: 16px;
		height: 16px;
		border: 3px solid color-mix(in srgb, var(--akzent) 28%, var(--farbe-linie));
		border-radius: 50%;
		background: var(--hintergrund);
	}

	/* Monatskopf: ein Schild auf der Linie, bleibt beim Scrollen oben stehen. */
	.monat {
		padding-bottom: var(--abstand-3);
	}
	.monat-kopf {
		position: sticky;
		top: calc(var(--kopf-hoehe) + var(--abstand-2));
		z-index: 2;
		display: flex;
		align-items: baseline;
		gap: var(--abstand-2);
		margin: 0 0 var(--abstand-3);
		padding: var(--abstand-2) 0 var(--abstand-2) calc(var(--linie-x) - 10px);
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 1.35rem;
		line-height: 1.1;
		pointer-events: none;
	}
	.monat-name {
		position: relative;
		padding: 5px 14px 6px;
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		box-shadow:
			0 0 0 1.5px color-mix(in srgb, var(--akzent) 30%, var(--farbe-linie)),
			0 4px 10px rgb(20 40 42 / 0.08);
	}
	.monat-zahl {
		font-family: var(--schrift-text);
		font-size: var(--text-klein);
		color: var(--text-leise);
	}

	.liste {
		display: grid;
		gap: var(--abstand-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.eintrag {
		display: grid;
		grid-template-columns: var(--spalte-datum) var(--spalte-knoten) minmax(0, 1fr);
		column-gap: var(--abstand-2);
		align-items: start;
	}
	.datum {
		display: grid;
		justify-items: end;
		padding-top: 8px;
		line-height: 1;
	}
	.tag {
		font-family: var(--schrift-anzeige);
		font-size: 1.6rem;
		font-variant-numeric: tabular-nums;
	}
	.wt {
		margin-top: 3px;
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.knoten {
		position: relative;
		z-index: 1;
		display: grid;
		place-items: center;
		width: var(--spalte-knoten);
		height: var(--spalte-knoten);
		margin-top: 6px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--ton) 14%, var(--flaeche));
		color: var(--ton);
		box-shadow:
			0 0 0 2px var(--ton),
			0 0 0 5px var(--hintergrund);
	}
	.karte {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: var(--abstand-1) var(--abstand-3);
		padding: var(--abstand-2) var(--abstand-3);
		border: 1px solid var(--farbe-linie);
		border-radius: 14px;
		background: var(--flaeche);
		box-shadow: 0 1px 2px rgb(20 40 42 / 0.05);
	}
	/* Kleiner Zeiger von der Karte zum Knoten. */
	.karte::before {
		content: '';
		position: absolute;
		left: -6px;
		top: 18px;
		width: 10px;
		height: 10px;
		rotate: 45deg;
		border-left: 1px solid var(--farbe-linie);
		border-bottom: 1px solid var(--farbe-linie);
		background: var(--flaeche);
	}
	.kopf {
		display: grid;
		gap: 2px;
		min-width: 0;
	}
	.art {
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--ton);
	}
	.titel {
		font-weight: 700;
		font-size: 1.02rem;
		line-height: 1.3;
		color: var(--text);
		overflow-wrap: anywhere;
	}
	a.titel {
		text-decoration: underline;
		text-decoration-color: color-mix(in srgb, var(--ton) 50%, transparent);
		text-underline-offset: 3px;
	}
	a.titel:hover {
		text-decoration-color: var(--ton);
	}
	.unter {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.marken {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-1);
		margin-top: 4px;
	}
	.marke {
		padding: 1px var(--abstand-2);
		border-radius: var(--radius-pille);
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.marke-neutral {
		background: var(--flaeche-zart);
		color: var(--text-leise);
	}
	.marke-gut {
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
	}
	.marke-warnung {
		border: 1px solid var(--warnung);
		color: var(--warnung);
	}
	/* Album: drei gestapelte Fotos in der Farbe des Albums. */
	.album {
		position: relative;
		align-self: center;
		width: 54px;
		height: 42px;
	}
	.album span {
		position: absolute;
		inset: 4px 6px;
		border: 3px solid var(--papier);
		border-radius: 3px;
		background:
			linear-gradient(160deg, transparent 55%, rgb(255 255 255 / 0.25) 56%),
			linear-gradient(to top, color-mix(in srgb, var(--album) 70%, #000) 0 30%, transparent 30%),
			var(--album);
		box-shadow: 0 1px 3px rgb(20 40 42 / 0.3);
	}
	.album span:nth-child(1) {
		rotate: -9deg;
		opacity: 0.7;
	}
	.album span:nth-child(2) {
		rotate: 6deg;
		opacity: 0.85;
	}
	.mehr {
		grid-column: 1 / -1;
	}
	summary {
		display: inline-flex;
		min-height: 32px;
		align-items: center;
		color: var(--akzent);
		font-size: var(--text-klein);
		font-weight: 700;
		cursor: pointer;
	}
	.mehr[open] summary {
		color: var(--text-leise);
	}
	.mehr p {
		margin: var(--abstand-1) 0 var(--abstand-1);
		padding-left: var(--abstand-3);
		border-left: 2px solid color-mix(in srgb, var(--ton) 40%, var(--farbe-linie));
		white-space: pre-line;
	}
	.blaettern {
		margin: var(--abstand-3) 0 0 calc(var(--linie-x) + 24px);
	}
	.leer {
		margin: var(--abstand-4) 0;
		padding: var(--abstand-5) var(--abstand-4);
		border: 1.5px dashed var(--farbe-linie);
		border-radius: var(--radius-mittel);
		color: var(--text-leise);
		text-align: center;
	}
	@media (max-width: 559px) {
		/* Filter in einer wischbaren Reihe statt drei Zeilen. */
		.filter {
			flex-wrap: nowrap;
			overflow-x: auto;
			scrollbar-width: none;
			margin-inline: calc(-1 * var(--inhalt-rand, 16px));
			padding: 2px var(--inhalt-rand, 16px);
		}
		.chip,
		.alle {
			flex: none;
		}
		.zeitstrahl {
			--spalte-datum: 34px;
			--spalte-knoten: 28px;
		}
		.tag {
			font-size: 1.3rem;
		}
		.karte {
			padding: var(--abstand-2);
		}
		.album {
			width: 42px;
			height: 34px;
		}
		.monat-kopf {
			font-size: 1.15rem;
		}
		.blaettern {
			margin-left: 0;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.monat {
			animation: auf 0.25s ease-out both;
		}
		@keyframes auf {
			from {
				opacity: 0;
				translate: 0 6px;
			}
		}
	}
</style>
