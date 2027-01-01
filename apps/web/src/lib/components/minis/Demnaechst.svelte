<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import MinisStatus from '#lib/components/minis/MinisStatus.svelte';
	import { formatDatumLang, formatUhrzeit } from '#lib/format.ts';
	import type { DemnaechstEintrag, DemnaechstGruppe } from '#lib/minis/demnaechst.ts';

	/*
	 * „Demnächst“ im Reiter „Heute“ der Leitung (Rework P9f2b §0b.2): die
	 * nächsten drei Wochen als Zeitleiste, danach Extra-Dienste und Proben in
	 * „Später“ (Review K1, dort mit Monat statt Wochentag), je Dienstwoche ein grauer Kopf
	 * (h3), je Termin eine Zeile als Knopf (Tag, Icon der Art, Titel ·
	 * Uhrzeit, Stand-Chip). Ein Klick öffnet die Details als Dialog (die
	 * Seite). Oben rechts das Menü „Neu“, unten „Ganzen Plan ansehen“.
	 * Ersetzt „Die nächsten Wochen“ und „Extra-Dienste & Proben“.
	 */
	let {
		gruppen,
		onoeffnen,
		oneintragen,
		onansetzen,
		onwochenordnung,
		neueWochenordnung = false,
		onganzerPlan
	}: {
		gruppen: DemnaechstGruppe[];
		onoeffnen: (e: DemnaechstEintrag) => void;
		oneintragen: () => void;
		onansetzen: () => void;
		/** Gottesdienste aus der Wochenordnung der Pfarre übernehmen (0042). */
		onwochenordnung: () => void;
		/** Die Pfarre hat ein neues Blatt: gleich oben zum Antippen. */
		neueWochenordnung?: boolean;
		onganzerPlan: () => void;
	} = $props();

	const uid = $props.id();
	const WOCHENTAG = ['So.', 'Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.'];
	const wochentag = (iso: string) => WOCHENTAG[new Date(`${iso.slice(0, 10)}T12:00`).getDay()];
	const tag = (iso: string) => Number(iso.slice(8, 10));
	const MONAT = [
		'Jän',
		'Feb',
		'März',
		'Apr',
		'Mai',
		'Juni',
		'Juli',
		'Aug',
		'Sept',
		'Okt',
		'Nov',
		'Dez'
	];
	const monat = (iso: string) => MONAT[Number(iso.slice(5, 7)) - 1];
	const TRENNER = ' · ';
</script>

<section class="demnaechst" aria-labelledby="{uid}-titel">
	<div class="kopf">
		<h2 class="ueberzeile" id="{uid}-titel">Demnächst</h2>
		<MehrMenue
			bezeichnung="Neu"
			text="Neu"
			icon="plus"
			eintraege={[
				{ text: 'Gottesdienste übernehmen', aktion: onwochenordnung },
				{ text: 'Extra-Dienst eintragen', aktion: oneintragen },
				{ text: 'Probe oder Mini-Stunde ansetzen', aktion: onansetzen }
			]}
		/>
	</div>
	{#if neueWochenordnung}
		<Knopf onclick={onwochenordnung}
			><Icon name="church" groesse={18} />Neue Wochenordnung ansehen</Knopf
		>
	{/if}
	{#if gruppen.length === 0}
		<Leer bild="kalender-leer" titel="In den nächsten drei Wochen steht nichts an." />
	{:else}
		<div class="karte">
			{#each gruppen as g (g.spaeter ? 'spaeter' : g.beginn)}
				<h3 class="gruppe">{g.titel}</h3>
				<ul class="zeilen" aria-label={g.titel}>
					{#each g.eintraege as e (e.id)}
						<li>
							<button
								type="button"
								class="zeile"
								class:abgesagt={e.abgesagt}
								data-eintrag={e.id}
								aria-describedby="{uid}-{e.id}-tag"
								onclick={() => onoeffnen(e)}
							>
								<span class="tag" aria-hidden="true"
									>{tag(e.start)}<small>{g.spaeter ? monat(e.start) : wochentag(e.start)}</small
									></span
								>
								<span class="was">
									<span class="symbol" aria-hidden="true"><Icon name={e.icon} groesse={16} /></span>
									<span class="titel" class:fett={e.art !== 'gottesdienst'}>{e.titel}</span><span
										class="zeit">{TRENNER}{formatUhrzeit(e.start)}</span
									>
								</span>
								<span class="stand"><MinisStatus ton={e.ton} text={e.stand} /></span>
							</button>
							<span class="unsichtbar" id="{uid}-{e.id}-tag"
								>{formatDatumLang(new Date(e.start))}</span
							>
						</li>
					{/each}
				</ul>
			{/each}
			<div class="fuss">
				<Knopf variante="leise" onclick={onganzerPlan}
					>Ganzen Plan ansehen<Icon name="chevron-right" groesse={16} /></Knopf
				>
			</div>
		</div>
	{/if}
</section>

<style>
	.demnaechst {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		min-width: 0;
	}
	.kopf {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
		min-height: 44px;
		margin-top: calc(-1 * var(--abstand-2));
		margin-bottom: calc(-1 * var(--abstand-1));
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
	.karte {
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		overflow: hidden;
		min-width: 0;
	}
	.gruppe {
		margin: 0;
		padding: 4px var(--abstand-3);
		border-top: 1px solid var(--farbe-linie);
		background: var(--hintergrund);
		color: var(--text-leise);
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}
	.gruppe:first-child {
		border-top: 0;
	}
	.zeilen {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.zeilen li + li {
		border-top: 1px solid var(--farbe-linie);
	}
	.zeile {
		display: grid;
		grid-template-columns: 30px minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--abstand-2);
		width: 100%;
		min-height: 44px;
		padding: 4px var(--abstand-3);
		border: 0;
		background: transparent;
		color: var(--text);
		font: inherit;
		font-size: var(--text-mittel);
		text-align: left;
		cursor: pointer;
		transition: background-color 0.15s;
	}
	.zeile:is(:hover, :focus-visible) {
		background: var(--flaeche-zart);
	}
	.zeile:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: -3px;
	}
	.tag {
		display: flex;
		flex-direction: column;
		align-items: center;
		font-family: var(--schrift-anzeige);
		font-size: var(--text-h3);
		line-height: 1;
	}
	.tag small {
		font-family: var(--schrift-text);
		font-size: var(--text-etikett);
		color: var(--text-leise);
	}
	.was {
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.symbol {
		display: inline-flex;
		margin-right: 6px;
		vertical-align: -2px;
		color: var(--akzent);
	}
	.fett {
		font-weight: 700;
	}
	.zeit {
		color: var(--text-leise);
		white-space: nowrap;
	}
	.stand :global(.status) {
		font-size: var(--text-etikett);
		padding-block: 1px;
		white-space: nowrap;
	}
	.abgesagt .titel,
	.abgesagt .zeit {
		color: var(--text-leise);
		text-decoration: line-through;
	}
	.fuss {
		display: flex;
		justify-content: center;
		/* Platz für den Fokusring, die Karte schneidet ab (runde Ecken). */
		padding: 6px 0;
		border-top: 1px solid var(--farbe-linie);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
