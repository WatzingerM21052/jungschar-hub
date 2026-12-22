<script lang="ts">
	import { randVerlauf } from '#lib/randVerlauf.ts';
	import { tick } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import {
		HINWEIS_ICON,
		ablaufAm,
		blockAm,
		punktInfo,
		tagKurz,
		tagStand,
		uebersichtZeilen,
		wochentag,
		zeitfenster,
		type BlockId,
		type LagerHinweis,
		type LagerTag,
		type Lagerplan,
		type Sammlung
	} from '#lib/demo/lagerplan.ts';
	import { werName } from '#lib/demo/lagerplanAktionen.svelte.ts';
	import { formatDatumLang, formatTag } from '#lib/format.ts';

	/*
	 * Raster des Lagerprogramms (Block E1, neu gestaltet 19.12.): wie der
	 * Kalender zwei Ansichten. „Tag“: oben die Tagesleiste (Punkt grün =
	 * fertig, braun = offen), darunter ein Tag als Liste mit Uhrzeit links,
	 * feste Punkte schmal, Programmblöcke als Karten mit Farbrand. „Übersicht“:
	 * alle Tage auf einen Blick, nur Symbol und Kurztitel; am PC Tage als
	 * Spalten, am Handy als Zeilen, so passt es auch bei 14 Tagen ohne
	 * seitliches Scrollen. Antippen öffnet den Bearbeiten-Dialog, wer nicht
	 * planen darf, springt zum Tag. „Regentag“ zeigt den Plan B.
	 */
	let {
		plan,
		sammlung,
		hinweise,
		regentag = false,
		tag = $bindable(0),
		bearbeitbar,
		onblock,
		ontag
	}: {
		plan: Lagerplan;
		sammlung: Sammlung;
		hinweise: LagerHinweis[];
		regentag?: boolean;
		/** Gewählter Tag in der Tagesansicht. */
		tag?: number;
		bearbeitbar: boolean;
		onblock: (tag: number, block: BlockId) => void;
		ontag: (tag: number) => void;
	} = $props();

	const uid = $props.id();
	let ansicht = $state<'tag' | 'uebersicht'>('tag');

	const ART_ICON = {
		spiel: 'spiele',
		gruppenstunde: 'notebook-pen',
		spielgeschichte: 'book-open',
		ritual: 'flame',
		frei: 'pencil'
	} as const;

	const zeilen = $derived(uebersichtZeilen(plan));
	const staende = $derived(plan.tage.map((_, i) => tagStand(plan, i, hinweise)));
	const t = $derived(plan.tage[Math.min(tag, plan.tage.length - 1)]);
	const ablauf = $derived(ablaufAm(plan, t));
	const datum = (d: string) => new Date(`${d}T12:00`);

	/* Alles, was eine Zelle oder Karte über einen Block wissen muss. */
	function zelle(i: number, tg: LagerTag, id: BlockId) {
		const b = blockAm(tg, id);
		const zeigeB = regentag && !!b.planB;
		const p = zeigeB ? b.planB : b.punkt;
		const info = p ? punktInfo(p, sammlung) : null;
		const hs = hinweise.filter((h) => h.tag === i && h.block === id && !!h.planB === zeigeB);
		return { b, zeigeB, info, hs };
	}
	function label(name: string, von: string, bis: string, z: ReturnType<typeof zelle>) {
		return `${name}, ${von}–${bis}: ${z.info ? z.info.titel : 'noch offen'}${z.zeigeB ? ', Plan B' : ''}${
			z.hs.length ? `, ${z.hs.length} Hinweis${z.hs.length > 1 ? 'e' : ''}` : ''
		}`;
	}
	const blockMeta = (z: ReturnType<typeof zelle>) =>
		z.info
			? [
					`${z.info.minuten} Min`,
					...(z.b.wer.length ? [z.b.wer.map(werName).join(', ')] : ['niemand eingeteilt'])
				].join(' · ')
			: '';
	/** Beginnt mit dem sichtbaren Text, damit die Sprachsteuerung den Knopf findet (H-BAR-01). */
	function blockName(name: string, f: ReturnType<typeof zeitfenster>, z: ReturnType<typeof zelle>) {
		return [
			`${name} · ${f.minuten} Min`,
			...(z.info ? [z.info.titel, blockMeta(z)] : ['Noch offen']),
			`${f.von}–${f.bis}`,
			...(z.zeigeB ? ['Plan B'] : []),
			...(z.hs.length ? [`${z.hs.length} Hinweis${z.hs.length > 1 ? 'e' : ''}`] : [])
		].join(', ');
	}
	function standText(i: number) {
		const s = staende[i];
		return `${s.belegt} von ${s.alle} geplant${s.hinweise ? `, ${s.hinweise} ${s.hinweise === 1 ? 'Hinweis' : 'Hinweise'}` : ''}`;
	}

	async function waehlen(n: number, fokus = false) {
		tag = (n + plan.tage.length) % plan.tage.length;
		await tick();
		const knopf = document.getElementById(`${uid}-reiter-${tag}`);
		knopf?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
		if (fokus) knopf?.focus();
	}
	function zumTag(i: number) {
		ansicht = 'tag';
		waehlen(i);
	}
	function zelleTippen(i: number, id: BlockId) {
		if (bearbeitbar) onblock(i, id);
		else zumTag(i);
	}
</script>

<div class="lager-raster">
	<div class="ansicht">
		<Umschalter
			bezeichnung="Ansicht"
			optionen={[
				{ id: 'tag', label: 'Tag' },
				{ id: 'uebersicht', label: 'Übersicht' }
			]}
			bind:wert={ansicht}
		/>
	</div>

	{#if ansicht === 'tag'}
		<div {@attach randVerlauf} class="leiste" role="tablist" aria-label="Tag wählen">
			{#each plan.tage as tg, i (tg.datum)}
				{@const s = staende[i]}
				<button
					type="button"
					role="tab"
					id="{uid}-reiter-{i}"
					aria-selected={tag === i}
					aria-controls="{uid}-tag"
					aria-describedby="{uid}-stand-{i}"
					tabindex={tag === i ? 0 : -1}
					class={['reiter', { an: tag === i }]}
					onclick={() => waehlen(i)}
					onkeydown={(e) => {
						if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
							e.preventDefault();
							waehlen(i + (e.key === 'ArrowRight' ? 1 : -1), true);
						}
					}}
				>
					<span class="wt">{wochentag(tg.datum)}</span>
					<b class="nr">{datum(tg.datum).getDate()}</b>
					<span
						class={['punkt', { fertig: s.fertig, leer: s.belegt === 0, warnt: s.hinweise > 0 }]}
						aria-hidden="true"
					></span>
					<span class="sr" id="{uid}-stand-{i}">{standText(i)}</span>
				</button>
			{/each}
		</div>

		<section class="tag-ansicht" id="{uid}-tag" aria-labelledby="{uid}-titel">
			<header class="tag-kopf">
				<button
					type="button"
					class="pfeil"
					aria-label="Voriger Tag"
					onclick={() => waehlen(tag - 1)}><Icon name="chevron-left" groesse={18} /></button
				>
				<h3 id="{uid}-titel">
					<span class="datum">{formatDatumLang(datum(t.datum))}</span>
					<span class="tag-titel">{t.titel ?? 'Lagertag'}</span>
				</h3>
				<button
					type="button"
					class="pfeil"
					aria-label="Nächster Tag"
					onclick={() => waehlen(tag + 1)}><Icon name="chevron-right" groesse={18} /></button
				>
			</header>
			<div class="tag-info">
				<span class={['stand', { fertig: staende[tag].fertig }]}>
					<Icon name={staende[tag].fertig ? 'circle-check' : 'circle-alert'} groesse={15} />
					{standText(tag)}
				</span>
				{#if t.ablauf}<span class="eigen">eigener Ablauf</span>{/if}
				{#if bearbeitbar}
					<button
						type="button"
						class="ablauf-knopf"
						aria-label="Tagesablauf bearbeiten: {formatTag(`${t.datum}T12:00`)}"
						onclick={() => ontag(tag)}
						><Icon name="clock" groesse={16} /> <span>Tagesablauf</span></button
					>
				{/if}
			</div>

			<ol class="ablauf">
				{#each ablauf as eintrag (eintrag.id)}
					{#if eintrag.art === 'fix'}
						<li class="fix">
							<span class="uhr">{eintrag.zeit}</span>
							<span class="fix-text"><Icon name={eintrag.icon} groesse={15} />{eintrag.text}</span>
						</li>
					{:else}
						{@const z = zelle(tag, t, eintrag.id)}
						{@const f = zeitfenster(ablauf, eintrag.id)}
						<li class="block-zeile">
							<span class="uhr">{f.von}<small>–{f.bis}</small></span>
							<button
								type="button"
								class={['block', { leer: !z.info, warnt: z.hs.length > 0, regen: z.zeigeB }]}
								disabled={!bearbeitbar}
								aria-label={blockName(eintrag.text, f, z)}
								onclick={() => onblock(tag, eintrag.id)}
							>
								<span class="block-kopf">
									<span class="block-name">{eintrag.text} · {f.minuten} Min</span>
									<span class="marken" aria-hidden="true">
										{#if z.zeigeB}<span class="marke regen"
												><Icon name="cloud-rain" groesse={13} /> Plan B</span
											>{:else if z.b.planB}<span class="marke" title="Plan B bei Regen vorhanden"
												><Icon name="cloud-rain" groesse={13} /></span
											>{/if}
										{#each [...new Set(z.hs.map((h) => h.art))] as art (art)}
											<span class="marke warn"><Icon name={HINWEIS_ICON[art]} groesse={13} /></span>
										{/each}
									</span>
								</span>
								{#if z.info}
									<span class="block-titel">
										<Icon name={ART_ICON[z.info.art]} groesse={16} />
										<b>{z.info.titel}</b>
									</span>
									<span class="block-meta">{blockMeta(z)}</span>
								{:else}
									<span class="block-offen">
										{#if bearbeitbar}<Icon name="plus" groesse={16} />{/if} Noch offen
									</span>
								{/if}
							</button>
						</li>
					{/if}
				{/each}
			</ol>
		</section>
	{:else}
		{#snippet feld(i: number, tg: LagerTag, id: BlockId, name: string)}
			{@const dabei = ablaufAm(plan, tg).some((e) => e.id === id)}
			{#if dabei}
				{@const z = zelle(i, tg, id)}
				{@const f = zeitfenster(ablaufAm(plan, tg), id)}
				<button
					type="button"
					class={['feld', { leer: !z.info, warnt: z.hs.length > 0, regen: z.zeigeB }]}
					aria-label="{tagKurz(tg.datum)}: {label(name, f.von, f.bis, z)}"
					title={z.info?.titel}
					onclick={() => zelleTippen(i, id)}
				>
					{#if z.info}
						<Icon name={ART_ICON[z.info.art]} groesse={14} />
						<span class="feld-text">{z.info.titel}</span>
						{#if z.hs.length}<span class="feld-warn" aria-hidden="true"
								><Icon name="triangle-alert" groesse={11} /></span
							>{/if}
					{:else}
						<Icon name="plus" groesse={14} />
					{/if}
				</button>
			{:else}
				<span class="feld fehlt" aria-hidden="true">–</span>
			{/if}
		{/snippet}

		<!-- Am PC: Tage als Spalten. -->
		<div class="uebersicht breit">
			<table style:--tage={plan.tage.length}>
				<caption class="sr">Alle Tage: Programmblöcke als Zeilen, Tage als Spalten</caption>
				<thead>
					<tr>
						<th scope="col"><span class="sr">Block</span></th>
						{#each plan.tage as tg, i (tg.datum)}
							<th scope="col">
								<button
									type="button"
									class="kopf-tag"
									title={tg.titel}
									aria-label="{formatTag(`${tg.datum}T12:00`)}{tg.titel
										? ` · ${tg.titel}`
										: ''}: {standText(i)}, Tag öffnen"
									onclick={() => zumTag(i)}
								>
									<span class="wt">{wochentag(tg.datum)}</span>
									<b>{datum(tg.datum).getDate()}</b>
									<span
										class={[
											'punkt',
											{
												fertig: staende[i].fertig,
												leer: staende[i].belegt === 0,
												warnt: staende[i].hinweise > 0
											}
										]}
									></span>
								</button>
							</th>
						{/each}
					</tr>
				</thead>
				<tbody>
					{#each zeilen as zl (zl.id)}
						<tr>
							<th scope="row">{zl.text}</th>
							{#each plan.tage as tg, i (tg.datum)}
								<td>{@render feld(i, tg, zl.id, zl.text)}</td>
							{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>

		<!-- Am Handy: Tage als Zeilen, so wird es bei vielen Tagen länger statt breiter. -->
		<div class="uebersicht schmal">
			<table>
				<caption class="sr">Alle Tage: Tage als Zeilen, Programmblöcke als Spalten</caption>
				<thead>
					<tr>
						<th scope="col"><span class="sr">Tag</span></th>
						{#each zeilen as zl (zl.id)}<th scope="col" class="block-kopf-spalte">{zl.text}</th
							>{/each}
					</tr>
				</thead>
				<tbody>
					{#each plan.tage as tg, i (tg.datum)}
						<tr>
							<th scope="row">
								<button
									type="button"
									class="kopf-tag quer"
									aria-label="{formatTag(`${tg.datum}T12:00`)}: {standText(i)}, Tag öffnen"
									onclick={() => zumTag(i)}
								>
									<span
										class={[
											'punkt',
											{
												fertig: staende[i].fertig,
												leer: staende[i].belegt === 0,
												warnt: staende[i].hinweise > 0
											}
										]}
									></span>
									<span class="wt">{wochentag(tg.datum)}</span>
									<b>{datum(tg.datum).getDate()}.</b>
								</button>
							</th>
							{#each zeilen as zl (zl.id)}
								<td>{@render feld(i, tg, zl.id, zl.text)}</td>
							{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</div>

<style>
	.lager-raster {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		min-width: 0;
	}
	.ansicht {
		align-self: flex-start;
		max-width: 100%;
	}
	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	/* Punkt für den Stand eines Tages: grün fertig, braun offen, grau noch leer. */
	.punkt {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--warnung-dunkel);
	}
	.punkt.leer {
		background: color-mix(in srgb, var(--text) 25%, transparent);
	}
	.punkt.fertig {
		background: var(--erfolg);
	}
	.punkt.warnt:not(.fertig) {
		background: var(--warnung-dunkel);
		box-shadow: 0 0 0 2px var(--warnung-flaeche);
	}

	/* Tagesleiste: passt sie nicht in die Breite, scrollt nur sie. */
	.leiste {
		position: relative;
		display: flex;
		gap: 6px;
		overflow-x: auto;
		padding: 2px 2px 4px;
		scrollbar-width: none;
	}
	.reiter {
		position: relative;
		flex: 1 0 52px;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 1px;
		min-height: 64px;
		padding: 6px 4px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		cursor: pointer;
	}
	.reiter .wt {
		font-size: var(--text-etikett);
		color: var(--text-leise);
	}
	.reiter .nr {
		font-size: 18px;
		line-height: 1.1;
	}
	.reiter:hover {
		border-color: var(--akzent);
	}
	.reiter.an {
		border-color: var(--akzent);
		background: var(--akzent);
		color: var(--akzent-text);
	}
	.reiter.an .wt {
		color: inherit;
	}
	.reiter.an .punkt {
		box-shadow: 0 0 0 2px var(--akzent-text);
	}

	/* Ein Tag, im Stil der Kalenderliste. */
	.tag-ansicht {
		padding: var(--abstand-4);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross, 16px);
		background: var(--flaeche);
	}
	.tag-kopf {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--abstand-2);
	}
	h3 {
		margin: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
		min-width: 0;
	}
	.datum {
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--akzent);
	}
	.tag-titel {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.15;
		overflow-wrap: anywhere;
	}
	.pfeil {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border: 1px solid var(--farbe-linie);
		border-radius: 50%;
		background: var(--flaeche);
		color: var(--text);
		cursor: pointer;
	}
	.pfeil:hover {
		border-color: var(--akzent);
	}
	.tag-info {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 6px 12px;
		margin: var(--abstand-2) 0 var(--abstand-3);
		padding-bottom: var(--abstand-3);
		border-bottom: 1px solid var(--farbe-linie);
	}
	.stand {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--warnung-dunkel);
	}
	.stand.fertig {
		color: var(--erfolg);
	}
	.eigen {
		padding: 1px 9px;
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--akzent) 14%, var(--flaeche));
		color: var(--text);
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.ablauf-knopf {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 36px;
		padding: 0 14px;
		border: 1.5px solid var(--akzent);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--akzent);
		font: inherit;
		font-size: var(--text-klein);
		font-weight: 700;
		cursor: pointer;
	}
	.ablauf-knopf:hover {
		background: color-mix(in srgb, var(--akzent) 10%, var(--flaeche));
	}

	.ablauf {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.fix,
	.block-zeile {
		display: grid;
		grid-template-columns: 52px minmax(0, 1fr);
		gap: var(--abstand-3);
		align-items: start;
	}
	.uhr {
		display: flex;
		flex-direction: column;
		font-size: var(--text-mittel);
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
	.uhr small {
		font-size: var(--text-etikett);
		font-weight: 400;
		color: var(--text-leise);
	}
	.fix {
		padding: 4px 0;
		color: var(--text-leise);
	}
	.fix .uhr {
		color: var(--text-leise);
	}
	.fix-text {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		font-size: 14px;
	}
	.block-zeile .uhr {
		padding-top: var(--abstand-2);
	}
	.block {
		width: 100%;
		display: flex;
		flex-direction: column;
		align-items: stretch;
		gap: 3px;
		padding: var(--abstand-2) var(--abstand-3);
		border: 1px solid var(--farbe-linie);
		border-left: 5px solid var(--akzent);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		text-align: left;
		font: inherit;
		cursor: pointer;
	}
	.block:disabled {
		cursor: default;
		opacity: 1;
	}
	.block:not(:disabled):hover {
		background: color-mix(in srgb, var(--akzent) 6%, var(--flaeche));
	}
	.block.leer {
		border-style: dashed;
		border-left: 5px solid color-mix(in srgb, var(--text) 22%, transparent);
		background: transparent;
	}
	.block.warnt {
		border-left-color: var(--warnung-dunkel);
	}
	.block.regen {
		background: color-mix(in srgb, var(--akzent) 10%, var(--flaeche));
	}
	.block-kopf {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.block-titel {
		display: flex;
		align-items: flex-start;
		gap: 6px;
		font-size: var(--text-lesen);
		line-height: 1.3;
	}
	.block-titel :global(svg) {
		flex: none;
		margin-top: 2px;
		color: var(--akzent);
	}
	.block-titel b {
		overflow-wrap: anywhere;
	}
	.block-meta {
		font-size: var(--text-klein);
		color: var(--text-leise);
		overflow-wrap: anywhere;
	}
	.block-offen {
		display: flex;
		align-items: center;
		gap: 6px;
		min-height: 24px;
		font-size: var(--text-mittel);
		color: var(--text-leise);
	}
	.marken {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
		text-transform: none;
		letter-spacing: 0;
	}
	.marke {
		display: inline-flex;
		align-items: center;
		gap: 3px;
		padding: 1px 6px;
		border-radius: var(--radius-pille);
		font-size: var(--text-etikett);
		background: color-mix(in srgb, var(--text) 7%, transparent);
		color: var(--text-leise);
	}
	.marke.warn {
		background: var(--warnung-flaeche);
		color: var(--warnung-dunkel);
	}

	/* Übersicht: alle Tage auf einen Blick. */
	.uebersicht {
		padding: var(--abstand-3);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross, 16px);
		background: var(--flaeche);
	}
	.uebersicht.breit {
		display: none;
	}
	@media (min-width: 720px) {
		.uebersicht.breit {
			display: block;
		}
		.uebersicht.schmal {
			display: none;
		}
	}
	table {
		width: 100%;
		border-collapse: separate;
		border-spacing: 4px;
		table-layout: fixed;
	}
	.breit th:first-child {
		width: 96px;
	}
	.schmal th:first-child {
		width: 64px;
	}
	th {
		font-size: var(--text-etikett);
		font-weight: 700;
		color: var(--text-leise);
		text-align: left;
		vertical-align: middle;
		overflow-wrap: anywhere;
	}
	.block-kopf-spalte {
		text-align: center;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		font-size: var(--text-etikett);
	}
	td {
		padding: 0;
		vertical-align: top;
	}
	.kopf-tag {
		width: 100%;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 1px;
		min-height: 52px;
		padding: 4px 2px;
		border: 0;
		border-radius: var(--radius-klein, 8px);
		background: none;
		color: var(--text);
		font: inherit;
		cursor: pointer;
	}
	.kopf-tag:hover {
		background: color-mix(in srgb, var(--akzent) 10%, transparent);
	}
	.kopf-tag .wt {
		font-size: var(--text-etikett);
		font-weight: 400;
		color: var(--text-leise);
	}
	.kopf-tag b {
		font-size: var(--text-lesen);
	}
	.kopf-tag.quer {
		flex-direction: row;
		justify-content: flex-start;
		gap: 5px;
		min-height: 44px;
		padding: 0 4px;
	}
	.feld {
		position: relative;
		width: 100%;
		min-height: 56px;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 3px;
		padding: 6px 4px;
		border: 1px solid color-mix(in srgb, var(--akzent) 30%, var(--farbe-linie));
		border-radius: var(--radius-klein, 8px);
		background: color-mix(in srgb, var(--akzent) 9%, var(--flaeche));
		color: var(--text);
		font: inherit;
		cursor: pointer;
	}
	.feld :global(svg) {
		flex: none;
		color: var(--akzent);
	}
	.feld:hover {
		border-color: var(--akzent);
	}
	.feld.leer {
		border-style: dashed;
		border-color: var(--farbe-linie);
		background: transparent;
	}
	.feld.leer :global(svg) {
		color: var(--text-leise);
	}
	.feld.warnt {
		border-color: var(--warnung-rand);
		background: var(--warnung-flaeche);
	}
	.feld.regen {
		background: color-mix(in srgb, var(--akzent) 18%, var(--flaeche));
	}
	.feld.fehlt {
		border: 0;
		background: none;
		color: var(--text-leise);
		cursor: default;
	}
	.feld-text {
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
		max-width: 100%;
		font-size: var(--text-etikett);
		line-height: 1.25;
		text-align: center;
		hyphens: auto;
		overflow-wrap: break-word;
	}
	.feld-warn {
		position: absolute;
		top: 3px;
		right: 3px;
	}
	.feld-warn :global(svg) {
		color: var(--warnung-dunkel);
	}
	@media (max-width: 599px) {
		.tag-ansicht {
			padding: var(--abstand-3);
		}
		.uebersicht {
			padding: var(--abstand-2);
		}
	}
</style>
