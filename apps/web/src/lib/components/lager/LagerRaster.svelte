<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import {
		BLOECKE,
		GERUEST,
		HINWEIS_ICON,
		punktInfo,
		wochentag,
		zeitenAm,
		zeitfenster,
		type BlockId,
		type LagerHinweis,
		type Lagerplan,
		type Sammlung
	} from '#lib/demo/lagerplan.ts';
	import { werName } from '#lib/demo/lagerplanAktionen.svelte.ts';
	import { formatTag } from '#lib/format.ts';

	/*
	 * Raster des Lagerprogramms (Block E1). Ab 960 px eine Wochentabelle mit
	 * Tagen als Spalten (bei vielen Tagen scrollt nur das Raster), darunter
	 * Tag-Reiter: ein Tag auf einmal. Zwischen den festen Zeiten stehen die
	 * drei Blöcke als Karten; antippen öffnet den Bearbeiten-Dialog, wer nicht
	 * planen darf, sieht sie nur. „Regentag“ zeigt den Plan B, wo es einen gibt.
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
		/** Gewählter Tag am Handy. */
		tag?: number;
		bearbeitbar: boolean;
		onblock: (tag: number, block: BlockId) => void;
		ontag: (tag: number) => void;
	} = $props();

	const uid = $props.id();
	const hinweiseVon = (t: number, b: BlockId) =>
		hinweise.filter((h) => h.tag === t && h.block === b);
	const ART_ICON = {
		spiel: 'spiele',
		gruppenstunde: 'notebook-pen',
		spielgeschichte: 'book-open',
		ritual: 'flame',
		frei: 'pencil'
	} as const;
	const zeitZeile = (id: string) => GERUEST.find((g) => g.id === id)!;
	/* Reihenfolge der Zeilen: Gerüst und Blöcke im Wechsel. */
	const ZEILEN = [
		{ zeit: 'wecken' },
		{ zeit: 'fruehstueck' },
		{ block: 'vormittag' },
		{ zeit: 'mittag' },
		{ block: 'nachmittag' },
		{ zeit: 'abendessen' },
		{ block: 'abend' },
		{ zeit: 'nachtruhe' }
	] as const;
</script>

<div class="lager-raster">
	<div class="reiter" role="tablist" aria-label="Tag wählen">
		{#each plan.tage as t, i (t.datum)}
			<button
				type="button"
				role="tab"
				id="{uid}-reiter-{i}"
				aria-selected={tag === i}
				aria-controls="{uid}-tag-{i}"
				tabindex={tag === i ? 0 : -1}
				class={['reiter-knopf', { an: tag === i }]}
				onclick={() => (tag = i)}
				onkeydown={(e) => {
					if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
						e.preventDefault();
						const n = (i + (e.key === 'ArrowRight' ? 1 : -1) + plan.tage.length) % plan.tage.length;
						tag = n;
						document.getElementById(`${uid}-reiter-${n}`)?.focus();
					}
				}}
			>
				<b>{wochentag(t.datum)}</b>
				<small>{new Date(`${t.datum}T12:00`).getDate()}.</small>
			</button>
		{/each}
	</div>

	<div class="tage" style:--tage={plan.tage.length}>
		{#each plan.tage as t, i (t.datum)}
			{@const z = zeitenAm(plan, t)}
			<section
				class={['tag', { gewaehlt: tag === i }]}
				id="{uid}-tag-{i}"
				aria-labelledby="{uid}-titel-{i}"
				data-tag={i}
			>
				<header class="tag-kopf">
					<h3 id="{uid}-titel-{i}">
						<span class="datum">{formatTag(`${t.datum}T12:00`)}</span>
						<span class="tag-titel">{t.titel ?? 'Lagertag'}</span>
					</h3>
					{#if bearbeitbar}
						<button
							type="button"
							class="tag-knopf"
							aria-label="Tag bearbeiten: {formatTag(`${t.datum}T12:00`)}"
							title="Name und Zeiten"
							onclick={() => ontag(i)}><Icon name="clock" groesse={18} /></button
						>
					{/if}
				</header>
				<ol class="zeilen">
					{#each ZEILEN as zeile, n (n)}
						{#if 'zeit' in zeile}
							{@const g = zeitZeile(zeile.zeit)}
							<li class={['fix', { weicht: !!t.zeiten?.[zeile.zeit] }]}>
								<span class="uhr">{z[zeile.zeit]}</span>
								<span>{g.text}</span>
							</li>
						{:else}
							{@const b = t.bloecke[zeile.block]}
							{@const bText = BLOECKE.find((x) => x.id === zeile.block)!.text}
							{@const zeigeB = regentag && !!b.planB}
							{@const p = zeigeB ? b.planB : b.punkt}
							{@const info = p ? punktInfo(p, sammlung) : null}
							{@const f = zeitfenster(z, zeile.block)}
							{@const hs = hinweiseVon(i, zeile.block).filter((h) => !!h.planB === zeigeB)}
							<li class="block-zeile">
								<button
									type="button"
									class={['block', { leer: !info, warnt: hs.length > 0, regen: zeigeB }]}
									disabled={!bearbeitbar}
									aria-label="{bText}, {f.von}–{f.bis}: {info ? info.titel : 'noch offen'}{zeigeB
										? ', Plan B'
										: ''}{hs.length ? `, ${hs.length} Hinweis${hs.length > 1 ? 'e' : ''}` : ''}"
									onclick={() => onblock(i, zeile.block)}
								>
									<span class="block-kopf">
										<span class="block-name">{bText}</span>
										<span class="block-zeit">{f.von}</span>
									</span>
									{#if info}
										<span class="block-titel">
											<Icon name={ART_ICON[info.art]} groesse={15} />
											<b>{info.titel}</b>
										</span>
										<span class="block-meta"
											>{[
												`${info.minuten} Min`,
												...(b.wer.length ? [b.wer.map(werName).join(', ')] : [])
											].join(' · ')}</span
										>
										<span class="marken" aria-hidden="true">
											{#if zeigeB}<span class="marke regen"
													><Icon name="cloud-rain" groesse={13} /> Plan B</span
												>{:else if b.planB}<span class="marke" title="Plan B bei Regen vorhanden"
													><Icon name="cloud-rain" groesse={13} /></span
												>{/if}
											{#each [...new Set(hs.map((h) => h.art))] as art (art)}
												<span class="marke warn"
													><Icon name={HINWEIS_ICON[art]} groesse={13} /></span
												>
											{/each}
										</span>
									{:else}
										<span class="block-offen">
											{#if bearbeitbar}<Icon name="plus" groesse={15} />{/if} Noch offen
										</span>
									{/if}
								</button>
							</li>
						{/if}
					{/each}
				</ol>
			</section>
		{/each}
	</div>
</div>

<style>
	.lager-raster {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		min-width: 0;
	}
	.reiter {
		display: flex;
		gap: 4px;
		overflow-x: auto;
		padding-bottom: 2px;
	}
	.reiter-knopf {
		flex: 1 0 44px;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-height: 48px;
		padding: 4px 6px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		cursor: pointer;
		font: inherit;
	}
	.reiter-knopf small {
		font-size: 12px;
		color: var(--text-leise);
	}
	.reiter-knopf.an {
		border-color: var(--akzent);
		background: color-mix(in srgb, var(--akzent) 14%, var(--flaeche));
	}
	.tage {
		display: block;
	}
	.tag {
		display: none;
		min-width: 0;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross, 16px);
		background: var(--flaeche);
		padding: var(--abstand-3);
	}
	.tag.gewaehlt {
		display: block;
	}
	@media (min-width: 960px) {
		.reiter {
			display: none;
		}
		.tage {
			display: grid;
			grid-template-columns: repeat(var(--tage), minmax(150px, 1fr));
			gap: 8px;
			overflow-x: auto;
			padding-bottom: 4px;
		}
		.tag {
			display: block;
			padding: var(--abstand-2);
		}
	}
	.tag-kopf {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 4px;
		margin-bottom: var(--abstand-2);
	}
	h3 {
		margin: 0;
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.datum {
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--akzent);
	}
	.tag-titel {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 18px;
		overflow-wrap: anywhere;
	}
	.tag-knopf {
		flex: none;
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border: 0;
		border-radius: 10px;
		background: none;
		color: var(--text-leise);
		cursor: pointer;
	}
	.tag-knopf:hover {
		color: var(--text);
		background: color-mix(in srgb, var(--text) 6%, transparent);
	}
	.zeilen {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.fix {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 2px 6px;
		font-size: 13px;
		color: var(--text-leise);
	}
	.uhr {
		font-variant-numeric: tabular-nums;
		font-weight: 700;
		min-width: 3em;
	}
	.fix.weicht .uhr {
		color: var(--akzent);
	}
	.block {
		width: 100%;
		display: flex;
		flex-direction: column;
		align-items: stretch;
		gap: 2px;
		min-height: 72px;
		padding: 8px 10px;
		border: 1.5px solid color-mix(in srgb, var(--akzent) 35%, var(--farbe-linie));
		border-radius: var(--radius-mittel);
		background: color-mix(in srgb, var(--akzent) 6%, var(--flaeche));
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
		border-color: var(--akzent);
	}
	.block.leer {
		border-style: dashed;
		border-color: var(--farbe-linie);
		background: transparent;
	}
	.block.warnt {
		border-color: var(--warnung-rand);
	}
	.block.regen {
		background: color-mix(in srgb, var(--info, #3b82f6) 8%, var(--flaeche));
	}
	.block-kopf {
		display: flex;
		justify-content: space-between;
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.block-titel {
		display: flex;
		align-items: flex-start;
		gap: 5px;
		font-size: 14px;
		line-height: 1.25;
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
		font-size: 12px;
		color: var(--text-leise);
		overflow-wrap: anywhere;
	}
	.block-offen {
		display: flex;
		align-items: center;
		gap: 4px;
		font-size: 13px;
		color: var(--text-leise);
	}
	.marken {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
	}
	.marke {
		display: inline-flex;
		align-items: center;
		gap: 3px;
		padding: 1px 5px;
		border-radius: 999px;
		font-size: 11px;
		background: color-mix(in srgb, var(--text) 7%, transparent);
		color: var(--text-leise);
	}
	.marke.warn {
		background: var(--warnung-flaeche);
		color: var(--warnung-dunkel);
	}
</style>
