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
		type ArchivEintrag
	} from '#lib/demo/archivEintraege.svelte.ts';

	/*
	 * Archiv als Karteikasten (Design-Runde 13.12., Entwurf E): ein Holzkasten
	 * mit Trennkarten. Die Reiter sitzen versetzt wie bei echten Trennkarten,
	 * die gewählte Karte steht vorne. Die Einträge stehen auf liniertem
	 * Karteipapier mit rotem Rand, das Datum links davon. Kompakt: viele Zeilen
	 * auf wenig Platz, höchstens 60 je Seite.
	 */
	let {
		bereiche,
		register = $bindable(null)
	}: {
		bereiche: readonly { id: ArchivBereich; label: string }[];
		register?: ArchivBereich | null;
	} = $props();

	let suche = $state('');
	let seite = $state(0);
	const PRO_SEITE = 60;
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
	const sichtbar = $derived(treffer.slice(seiteJetzt * PRO_SEITE, (seiteJetzt + 1) * PRO_SEITE));
	const REITER = $derived([{ id: null, label: 'Alles' }, ...bereiche]);
	const aktiv = $derived(REITER.find((r) => r.id === register) ?? REITER[0]);

	const kurz = new Intl.DateTimeFormat('de-AT', {
		day: '2-digit',
		month: '2-digit',
		year: '2-digit'
	});
	const datum = (d: string) => kurz.format(new Date(`${d}T12:00`));
</script>

<div class="kartei">
	<div class="oben">
		<ArchivSuchfeld bind:wert={suche} />
	</div>
	<div class="kasten">
		<div {@attach randVerlauf} class="reiter" role="group" aria-label="Bereich des Archivs">
			{#each REITER as r, i (r.id ?? 'alles')}
				<button
					type="button"
					class="reiter-knopf"
					style:--ton={r.id ? `var(--ton-${r.id})` : 'var(--akzent)'}
					style:--versatz="{i * 3}px"
					aria-pressed={register === r.id}
					onclick={() => (register = r.id)}
				>
					{r.label}
				</button>
			{/each}
		</div>
		<div class="karte" style:--ton={aktiv.id ? `var(--ton-${aktiv.id})` : 'var(--akzent)'}>
			<div class="karten-kopf">
				<span class="karten-titel">
					{#if aktiv.id}<Icon name={ARCHIV_ZUSATZ[aktiv.id].icon} groesse={16} />{/if}
					{aktiv.id ? aktiv.label : 'Alles im Archiv'}
				</span>
				<span class="karten-zahl"
					>{treffer.length}
					{treffer.length === 1 ? 'Eintrag' : 'Einträge'}</span
				>
			</div>
			{#if sichtbar.length}
				<ul class="zeilen">
					{#each sichtbar as e (e.id)}
						{@render zeile(e)}
					{/each}
				</ul>
			{:else}
				<p class="leer" role="status">
					{alle.length ? 'Nichts gefunden.' : 'Noch nichts in dieser Karte.'}
				</p>
			{/if}
		</div>
		<div class="dahinter" aria-hidden="true"><span></span><span></span></div>
		<div class="front" aria-hidden="true">
			<span class="schild"><span>Archiv</span></span>
			<span class="griffloch"></span>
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

{#snippet zeile(e: ArchivEintrag)}
	{@const z = ARCHIV_ZUSATZ[e.bereich]}
	<li class="zeile" style:--ton="var(--ton-{e.bereich})">
		<time class="datum" datetime={e.datum}>{datum(e.datum)}</time>
		<div class="was">
			<span class="titel-zeile">
				{#if !register}<span class="symbol" title={z.einzahl}
						><Icon name={z.icon} groesse={14} /><span class="unsichtbar">{z.einzahl}:</span></span
					>{/if}
				{#if e.link}
					<a class="titel" href={resolve(e.link.pfad, { id: e.link.id })}>{e.titel}</a>
				{:else if e.fund}
					<a class="titel" href="{resolve('/fundbuero')}#{e.fund}">{e.titel}</a>
				{:else}
					<b class="titel">{e.titel}</b>
				{/if}
				{#if e.unter}<span class="unter">{e.unter}</span>{/if}
			</span>
			{#if e.marken.length}
				<span class="marken">
					{#each e.marken as m (m.text)}<span class="marke marke-{m.art}">{m.text}</span>{/each}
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
	.kartei {
		--holz: #b98a55;
		--holz-hell: #d3a874;
		--holz-dunkel: #7a5530;
		--linie-blau: rgb(80 130 190 / 0.28);
		--rand-rot: rgb(200 60 60 / 0.55);
		margin-top: var(--abstand-2);
		display: grid;
		gap: var(--abstand-3);
	}
	:global(:root[data-modus='dunkel']) .kartei {
		--holz: #5b4128;
		--holz-hell: #6d5032;
		--holz-dunkel: #33220f;
		--linie-blau: rgb(120 170 220 / 0.18);
		--rand-rot: rgb(230 120 120 / 0.4);
	}
	.oben {
		max-width: 420px;
	}
	.kasten {
		position: relative;
		min-width: 0;
		padding: var(--abstand-3) var(--abstand-3) 0;
		border-radius: 12px 12px 6px 6px;
		/* Innenseite des Kastens: dunkles Holz mit Maserung. */
		background:
			repeating-linear-gradient(
				92deg,
				rgb(0 0 0 / 0.04) 0 2px,
				transparent 2px 9px,
				rgb(255 255 255 / 0.03) 9px 10px,
				transparent 10px 23px
			),
			linear-gradient(var(--holz-dunkel), color-mix(in srgb, var(--holz-dunkel) 80%, #000));
		box-shadow:
			inset 0 0 0 6px var(--holz),
			inset 0 0 0 7px rgb(0 0 0 / 0.25),
			0 12px 24px -12px rgb(30 20 5 / 0.5);
	}

	/* Trennkarten-Reiter, leicht versetzt; der gewählte gehört zur vorderen Karte. */
	.reiter {
		display: flex;
		gap: 3px;
		padding: 6px 6px 0;
		overflow-x: auto;
		scrollbar-width: none;
	}
	.reiter-knopf {
		flex: none;
		min-height: 38px;
		margin-top: var(--versatz);
		padding: 6px 14px 8px;
		border: 0;
		border-radius: 9px 9px 0 0;
		background: color-mix(in srgb, var(--ton) 22%, var(--papier-tief));
		color: var(--text);
		font: inherit;
		font-size: var(--text-klein);
		font-weight: 700;
		cursor: pointer;
		box-shadow:
			inset 0 3px 0 var(--ton),
			0 -1px 2px rgb(0 0 0 / 0.15);
	}
	.reiter-knopf:hover {
		background: color-mix(in srgb, var(--ton) 32%, var(--papier-tief));
	}
	.reiter-knopf[aria-pressed='true'] {
		margin-top: 0;
		padding-bottom: 12px;
		margin-bottom: -4px;
		background: var(--papier);
		position: relative;
		z-index: 2;
	}
	.reiter-knopf:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}

	/* Vordere Karte: liniert, roter Rand links, oben die Kopfzeile in Bereichsfarbe. */
	.karte {
		position: relative;
		z-index: 1;
		padding: 0 0 var(--abstand-3);
		border-radius: 0 8px 4px 4px;
		background: var(--papier);
		color: var(--papier-text);
		box-shadow: 0 2px 4px rgb(0 0 0 / 0.2);
	}
	.karte::before {
		content: '';
		position: absolute;
		top: 0;
		bottom: 0;
		left: 86px;
		width: 1.5px;
		background: var(--rand-rot);
	}
	.karten-kopf {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: var(--abstand-3);
		padding: var(--abstand-3) var(--abstand-4) var(--abstand-2) 100px;
		border-bottom: 2px solid color-mix(in srgb, var(--ton) 60%, transparent);
	}
	.karten-titel {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-family: var(--schrift-anzeige);
		font-size: 1.35rem;
		color: var(--ton);
	}
	.karten-zahl {
		font-size: var(--text-klein);
		color: var(--text-leise);
		font-variant-numeric: tabular-nums;
	}
	.zeilen {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.zeile {
		display: grid;
		grid-template-columns: 86px minmax(0, 1fr);
		min-height: 32px;
		border-bottom: 1px solid var(--linie-blau);
	}
	.datum {
		padding: 7px 10px 0 0;
		font-size: var(--text-klein);
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		color: var(--text-leise);
		text-align: right;
	}
	.was {
		display: grid;
		gap: 2px;
		padding: 6px var(--abstand-4) 6px 14px;
		min-width: 0;
	}
	.titel-zeile {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 2px 8px;
		min-width: 0;
	}
	.symbol {
		align-self: center;
		display: inline-grid;
		place-items: center;
		width: 20px;
		height: 20px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--ton) 16%, transparent);
		color: var(--ton);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.titel {
		font-weight: 700;
		color: inherit;
		overflow-wrap: anywhere;
	}
	a.titel {
		text-decoration: underline;
		text-decoration-color: color-mix(in srgb, var(--ton) 55%, transparent);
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
	.mehr summary {
		display: inline-flex;
		min-height: 28px;
		align-items: center;
		color: var(--akzent);
		font-size: var(--text-klein);
		font-weight: 700;
		cursor: pointer;
	}
	.mehr p {
		margin: 0 0 4px;
		white-space: pre-line;
	}
	.leer {
		margin: 0;
		padding: var(--abstand-5) var(--abstand-4) var(--abstand-5) 100px;
		color: var(--text-leise);
	}
	/* Karten dahinter: nur die oberen Kanten schauen unter der vorderen hervor. */
	.dahinter {
		display: grid;
		gap: 0;
		margin: 0 4px;
	}
	.dahinter span {
		height: 6px;
		border-radius: 0 0 4px 4px;
		background: var(--papier-tief);
		box-shadow: 0 1px 2px rgb(0 0 0 / 0.2);
	}
	.dahinter span + span {
		margin: 0 6px;
		opacity: 0.8;
	}
	/* Vorderwand des Kastens mit Messing-Schildhalter und Griffloch. */
	.front {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 8px;
		height: 76px;
		margin: 6px calc(-1 * var(--abstand-3)) 0;
		border-radius: 0 0 6px 6px;
		background:
			repeating-linear-gradient(
				178deg,
				rgb(0 0 0 / 0.05) 0 2px,
				transparent 2px 11px,
				rgb(255 255 255 / 0.05) 11px 12px,
				transparent 12px 26px
			),
			linear-gradient(var(--holz-hell), var(--holz));
		box-shadow:
			inset 0 2px 0 rgb(255 255 255 / 0.25),
			inset 0 -3px 0 rgb(0 0 0 / 0.15);
	}
	.schild {
		padding: 4px;
		border-radius: 3px;
		background: linear-gradient(#e9cf8a, #b8933d);
		box-shadow:
			0 1px 2px rgb(0 0 0 / 0.35),
			inset 0 1px 0 rgb(255 255 255 / 0.5);
	}
	.schild span {
		display: block;
		padding: 2px 18px;
		background: #fbf7ea;
		color: #3b2a12;
		font-family: var(--schrift-anzeige);
		font-size: var(--text-lesen);
		letter-spacing: 0.04em;
	}
	.griffloch {
		width: 54px;
		height: 18px;
		border-radius: 9px;
		background: radial-gradient(ellipse at 50% 30%, rgb(0 0 0 / 0.65), rgb(0 0 0 / 0.35));
		box-shadow: 0 1px 0 rgb(255 255 255 / 0.25);
	}
	.blaettern {
		margin-top: var(--abstand-2);
	}
	@media (max-width: 559px) {
		.kasten {
			padding: var(--abstand-2) var(--abstand-2) 0;
		}
		/* Alle Trennkarten sichtbar: zwei Reihen statt versteckt wischen. */
		.reiter {
			flex-wrap: wrap;
			row-gap: 4px;
			overflow: visible;
		}
		.reiter-knopf {
			flex: 1 1 auto;
			margin-top: 0;
			min-height: 36px;
			padding: 6px 10px 8px;
		}
		.karte::before {
			left: 62px;
		}
		.zeile {
			grid-template-columns: 62px minmax(0, 1fr);
		}
		.datum {
			font-size: var(--text-etikett);
			padding-right: 6px;
		}
		.was {
			padding: 6px var(--abstand-2) 6px 10px;
		}
		.karten-kopf {
			padding-left: 74px;
			padding-right: var(--abstand-2);
		}
		.leer {
			padding-left: 74px;
		}
		.front {
			margin-inline: calc(-1 * var(--abstand-2));
			height: 68px;
		}
	}
	:global(:root[data-modus='dunkel']) .schild span {
		background: #d9d2bd;
	}
	:global(:root[data-modus='dunkel']) .schild {
		background: linear-gradient(#a8915a, #7d6630);
	}
</style>
