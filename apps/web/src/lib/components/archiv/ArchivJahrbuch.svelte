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
	 * Archiv als Jahrbuch (Design-Runde 13.12., Entwurf D): ein aufgeschlagenes
	 * Buch mit Ledereinband. Rechts stehen Registerlaschen je Bereich (am Handy
	 * oben), ein Lesebändchen hängt heraus. Je Doppelseite 16 Einträge, links
	 * und rechts je 8, darunter Blättern. Alben kleben als Fotos zwischen den
	 * Zeilen.
	 */
	let {
		bereiche,
		register = $bindable(null)
	}: {
		bereiche: readonly { id: ArchivBereich; label: string }[];
		/** Aufgeschlagenes Register; `null` = alles. */
		register?: ArchivBereich | null;
	} = $props();

	type Monat = { monat: string; name: string; eintraege: ArchivEintrag[] };
	let suche = $state('');
	let seite = $state(0);
	const PRO_SEITE = 16;
	const alleIds = $derived(bereiche.map((b) => b.id));
	const alle = $derived(archivEintraege(register ? [register] : alleIds));
	const treffer = $derived(alle.filter((e) => passtZurSuche(suche, archivSuchtext(e))));
	$effect(() => {
		void suche;
		void register;
		seite = 0;
	});
	const seiten = $derived(Math.max(1, Math.ceil(treffer.length / PRO_SEITE)));
	const seiteJetzt = $derived(Math.min(seite, seiten - 1));
	const doppel = $derived(treffer.slice(seiteJetzt * PRO_SEITE, (seiteJetzt + 1) * PRO_SEITE));
	// Gleichmäßig auf beide Seiten, damit die rechte nie leer bleibt.
	const haelfte = $derived(Math.ceil(doppel.length / 2));
	const links = $derived(nachMonaten(doppel.slice(0, haelfte)));
	const rechts = $derived(nachMonaten(doppel.slice(haelfte)));
	const LASCHEN = $derived([{ id: null, label: 'Alles' }, ...bereiche]);

	const tagZahl = (d: string) => String(Number(d.slice(8, 10)));
	const wochentag = new Intl.DateTimeFormat('de-AT', { weekday: 'short' });
	const wt = (d: string) => wochentag.format(new Date(`${d}T12:00`)).replace('.', '');
</script>

<div class="jahrbuch">
	<div class="oben">
		<ArchivSuchfeld bind:wert={suche} />
	</div>
	<div class="buch">
		<div {@attach randVerlauf} class="laschen" role="group" aria-label="Bereich des Archivs">
			{#each LASCHEN as l (l.id ?? 'alles')}
				<button
					type="button"
					class="lasche"
					style:--ton={l.id ? `var(--ton-${l.id})` : 'var(--akzent)'}
					aria-pressed={register === l.id}
					onclick={() => (register = l.id)}
				>
					{#if l.id}<Icon name={ARCHIV_ZUSATZ[l.id].icon} groesse={14} />{/if}
					{l.label}
				</button>
			{/each}
		</div>
		<div class="einband">
			<div class="doppelseite">
				<section class="blatt links" aria-label="Linke Seite">
					{@render blatt(links, seiteJetzt * 2 + 1)}
				</section>
				<section class="blatt rechts" aria-label="Rechte Seite">
					{@render blatt(rechts, seiteJetzt * 2 + 2)}
					<span class="baendchen" aria-hidden="true"></span>
				</section>
			</div>
		</div>
	</div>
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
</div>

{#snippet blatt(monate: Monat[], nummer: number)}
	<div class="blatt-inhalt">
		{#if monate.length}
			{#each monate as m (m.monat)}
				<h2 class="monat">{m.name}</h2>
				<ul class="zeilen">
					{#each m.eintraege as e (e.id)}
						{@render zeile(e)}
					{/each}
				</ul>
			{/each}
		{:else if nummer === seiteJetzt * 2 + 1}
			<p class="leer" role="status">
				{alle.length ? 'Nichts gefunden.' : 'Noch nichts eingetragen.'}
			</p>
		{/if}
	</div>
	<span class="nummer" aria-hidden="true">{nummer}</span>
{/snippet}

{#snippet zeile(e: ArchivEintrag)}
	{@const z = ARCHIV_ZUSATZ[e.bereich]}
	<li class="zeile" style:--ton="var(--ton-{e.bereich})">
		<time class="datum" datetime={e.datum}>
			<span class="tag">{tagZahl(e.datum)}</span><span class="wt">{wt(e.datum)}</span>
		</time>
		<div class="was">
			<span class="art"><Icon name={z.icon} groesse={12} /> {z.einzahl}</span>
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
					{#each e.marken as m (m.text)}<span class="marke marke-{m.art}">{m.text}</span>{/each}
				</span>
			{/if}
			{#if e.farbe}
				<span class="foto" aria-hidden="true" style:--album={e.farbe}>
					<span class="klebe"></span>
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
	.jahrbuch {
		--leder: #1f4d4f;
		--leder-hell: #2b6365;
		--schnitt: #e9e1cd;
		margin-top: var(--abstand-2);
		display: grid;
		gap: var(--abstand-3);
	}
	:global(:root[data-modus='dunkel']) .jahrbuch {
		--leder: #0f2a2c;
		--leder-hell: #173c3e;
		--schnitt: #2a3d3f;
	}
	.oben {
		max-width: 420px;
	}
	.buch {
		position: relative;
		min-width: 0;
		display: grid;
	}
	@media (min-width: 900px) {
		.buch {
			grid-template-columns: minmax(0, 1fr) auto;
		}
	}

	/* Registerlaschen: farbig, die offene steht weiter vor und ist papierhell. */
	.laschen {
		display: flex;
		gap: 4px;
		padding: 0 var(--abstand-3);
		overflow-x: auto;
		scrollbar-width: none;
	}
	.lasche {
		flex: none;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 40px;
		padding: 6px 12px 10px;
		margin-bottom: -6px;
		border: 0;
		border-radius: 10px 10px 0 0;
		background: color-mix(in srgb, var(--ton) 78%, #000);
		color: #fff;
		font: inherit;
		font-size: var(--text-klein);
		font-weight: 700;
		letter-spacing: 0.02em;
		cursor: pointer;
		box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.25);
		transition: background-color 0.15s;
	}
	.lasche:hover {
		background: var(--ton);
	}
	.lasche[aria-pressed='true'] {
		background: var(--papier);
		color: var(--ton);
		box-shadow: 0 -2px 6px rgb(0 0 0 / 0.12);
	}
	.lasche:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	@media (min-width: 900px) {
		.laschen {
			grid-column: 2;
			grid-row: 1;
			flex-direction: column;
			padding: var(--abstand-5) 0 0;
			margin-left: -8px;
			overflow: visible;
		}
		.lasche {
			margin: 0;
			padding: 8px 14px 8px 18px;
			border-radius: 0 10px 10px 0;
			justify-content: flex-start;
		}
		.lasche[aria-pressed='true'] {
			padding-left: 26px;
			box-shadow: 3px 2px 6px rgb(0 0 0 / 0.15);
		}
	}

	/* Einband aus Leder, darauf die Doppelseite; unten sieht man den Seitenschnitt. */
	.einband {
		position: relative;
		z-index: 1;
		padding: 10px 10px 18px;
		border-radius: 10px;
		background:
			radial-gradient(circle at 30% 20%, rgb(255 255 255 / 0.07), transparent 60%),
			repeating-radial-gradient(circle at 70% 60%, rgb(0 0 0 / 0.04) 0 1px, transparent 1px 3px),
			linear-gradient(var(--leder-hell), var(--leder));
		box-shadow:
			0 14px 30px -10px rgb(10 30 32 / 0.45),
			inset 0 0 0 1px rgb(255 255 255 / 0.08);
	}
	.doppelseite {
		position: relative;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		border-radius: 4px;
		background: var(--papier);
		/* Seitenschnitt: viele Blätter unter der aufgeschlagenen Seite. */
		box-shadow:
			0 2px 0 var(--schnitt),
			0 4px 0 color-mix(in srgb, var(--schnitt) 85%, #000),
			0 6px 0 var(--schnitt),
			0 8px 0 color-mix(in srgb, var(--schnitt) 80%, #000);
	}
	.blatt {
		position: relative;
		min-width: 0;
		min-height: 420px;
		padding: var(--abstand-5) var(--abstand-5) var(--abstand-6);
		color: var(--papier-text);
	}
	/* Wölbung zur Buchmitte hin. */
	.links {
		background: linear-gradient(to left, rgb(60 40 10 / 0.16), transparent 9%);
		border-radius: 4px 0 0 4px;
	}
	.rechts {
		background: linear-gradient(to right, rgb(60 40 10 / 0.2), transparent 7%);
		border-radius: 0 4px 4px 0;
	}
	.nummer {
		position: absolute;
		bottom: var(--abstand-3);
		font-family: var(--schrift-anzeige);
		font-size: var(--text-mittel);
		color: var(--text-leise);
	}
	.links .nummer {
		left: var(--abstand-5);
	}
	.rechts .nummer {
		right: var(--abstand-5);
	}
	.baendchen {
		position: absolute;
		/* Im Seitenrand, nie über dem Text (24.12.). */
		right: 5px;
		top: -10px;
		bottom: -36px;
		width: 12px;
		background: linear-gradient(90deg, #8e1f1c, #c0392b 45%, #8e1f1c);
		clip-path: polygon(0 0, 100% 0, 100% 100%, 50% calc(100% - 8px), 0 100%);
		box-shadow: 1px 0 2px rgb(0 0 0 / 0.2);
		opacity: 0.92;
		pointer-events: none;
	}
	.monat {
		margin: 0 0 var(--abstand-2);
		padding-bottom: 6px;
		border-bottom: 1.5px solid color-mix(in srgb, var(--papier-text) 25%, transparent);
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 1.45rem;
		line-height: 1.1;
	}
	.zeilen + .monat {
		margin-top: var(--abstand-4);
	}
	.zeilen {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.zeile {
		display: grid;
		grid-template-columns: 42px minmax(0, 1fr);
		gap: var(--abstand-3);
		padding: 9px 0;
		border-bottom: 1px dotted color-mix(in srgb, var(--papier-text) 22%, transparent);
	}
	.datum {
		display: grid;
		justify-items: end;
		line-height: 1;
	}
	.tag {
		font-family: var(--schrift-anzeige);
		font-size: 1.55rem;
		font-variant-numeric: tabular-nums;
	}
	.wt {
		margin-top: 3px;
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.was {
		display: grid;
		gap: 2px;
		min-width: 0;
		justify-items: start;
	}
	.art {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--ton);
	}
	.titel {
		font-weight: 700;
		color: inherit;
		overflow-wrap: anywhere;
	}
	a.titel {
		text-decoration: underline;
		text-decoration-color: color-mix(in srgb, var(--ton) 50%, transparent);
		text-underline-offset: 3px;
	}
	a.titel:focus-visible,
	summary:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.unter {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.marken {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
	}
	.marke {
		padding: 0 7px;
		border-radius: var(--radius-pille);
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.marke-neutral {
		background: color-mix(in srgb, var(--papier-text) 8%, transparent);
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
	/* Eingeklebtes Foto: weißer Rand, leicht schief, oben ein Klebestreifen. */
	.foto {
		position: relative;
		width: min(100%, 150px);
		aspect-ratio: 4 / 3;
		margin: 8px 0 4px 6px;
		border: 6px solid #fbfaf6;
		border-bottom-width: 16px;
		background:
			radial-gradient(circle at 75% 25%, rgb(255 240 190 / 0.9) 0 8%, transparent 9%),
			linear-gradient(to top, color-mix(in srgb, var(--album) 60%, #000) 0 28%, transparent 28%),
			linear-gradient(170deg, color-mix(in srgb, var(--album) 40%, #fff), var(--album));
		box-shadow: 0 3px 8px rgb(30 20 5 / 0.25);
		rotate: -2.5deg;
	}
	.klebe {
		position: absolute;
		top: -12px;
		left: 50%;
		width: 52px;
		height: 16px;
		margin-left: -26px;
		background: rgb(240 230 200 / 0.75);
		rotate: 4deg;
		box-shadow: 0 1px 1px rgb(0 0 0 / 0.08);
	}
	.mehr summary {
		display: inline-flex;
		min-height: 30px;
		align-items: center;
		color: var(--akzent);
		font-size: var(--text-klein);
		font-weight: 700;
		cursor: pointer;
	}
	.mehr p {
		margin: 2px 0 4px;
		font-style: italic;
		white-space: pre-line;
	}
	.leer {
		margin: var(--abstand-5) 0;
		font-family: var(--schrift-anzeige);
		font-size: 1.2rem;
		color: var(--text-leise);
	}
	.blaettern {
		margin-top: var(--abstand-3);
	}
	/* Am Handy: die Seiten liegen untereinander, ohne Wölbung in der Mitte. */
	@media (max-width: 719px) {
		/* Alle Laschen sichtbar: umbrechen statt versteckt wischen. */
		.laschen {
			flex-wrap: wrap;
			row-gap: 4px;
			overflow: visible;
		}
		.lasche {
			flex: 1 1 auto;
			justify-content: center;
			padding-inline: 10px;
		}
		.doppelseite {
			grid-template-columns: minmax(0, 1fr);
		}
		.blatt {
			min-height: 0;
			padding: var(--abstand-4) var(--abstand-3) var(--abstand-6);
		}
		.links,
		.rechts {
			background: none;
		}
		.rechts {
			border-top: 1px dashed color-mix(in srgb, var(--papier-text) 25%, transparent);
		}
		.rechts:not(:has(.zeile)) {
			display: none;
		}
		.links .nummer {
			left: var(--abstand-3);
		}
		.rechts .nummer {
			right: var(--abstand-3);
		}
		.baendchen {
			display: none;
		}
	}
	/* Nachts dunkle Schrift auf den hellen Laschentönen (Kontrast). */
	:global(:root[data-modus='dunkel']) .lasche:not([aria-pressed='true']) {
		background: color-mix(in srgb, var(--ton) 85%, #000);
		color: #0b1d1f;
		box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.2);
	}
</style>
