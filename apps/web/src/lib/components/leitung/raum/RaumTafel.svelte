<script lang="ts">
	import { minisBekannt } from '#lib/echt/minis.svelte.ts';
	import { resolve } from '$app/paths';
	import Blaettern from '#lib/components/Blaettern.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Anschlagbrett from '#lib/components/leitung/Anschlagbrett.svelte';
	import AufgabeZeile from './AufgabeZeile.svelte';
	import Karte from './Karte.svelte';
	import MeineKinder from './MeineKinder.svelte';
	import Naechste from './Naechste.svelte';
	import StatusMarke from './StatusMarke.svelte';
	import Symbol from './Symbol.svelte';
	import WerkzeugLeiste from './WerkzeugLeiste.svelte';
	import type { EinzelAufgabe } from '#lib/demo/aufgabenJetzt.svelte.ts';
	import {
		gruppenStaende,
		lagerStaende,
		offeneAktionen,
		zaehler,
		zahlKurz
	} from '#lib/demo/leitungsraum.svelte.ts';
	import type { KalenderTermin } from '#lib/demo/termine.ts';
	import { werkzeuge, type WerkzeugTon } from '#lib/demo/werkzeuge.svelte.ts';
	import { formatTag, formatUhrzeit, mehrzahl } from '#lib/format.ts';
	import { gruppenFarbe } from '#lib/gruppenFarben.ts';
	import type { IconName } from '#lib/icons.ts';

	/*
	 * Leitungsraum „Stand-Tafel“ (H9): alle Gruppen in einer Tabelle, daneben
	 * die übrigen Bereiche mit ihrem Stand. Am Handy wird jede Zeile zu einem
	 * Block mit drei Feldern, dieselbe Tabelle bleibt für Screenreader lesbar.
	 */
	let {
		heute,
		aufgaben,
		onoeffnen
	}: {
		heute: string;
		aufgaben: EinzelAufgabe[];
		onoeffnen: (t: KalenderTermin) => void;
	} = $props();

	const PRO_SEITE = 8;
	const dringend = $derived(aufgaben.filter((a) => a.dringend));
	const staende = $derived(gruppenStaende(heute));
	let seite = $state(0);
	const jetzt = $derived(Math.min(seite, Math.max(0, Math.ceil(staende.length / PRO_SEITE) - 1)));
	const gezeigt = $derived(staende.slice(jetzt * PRO_SEITE, (jetzt + 1) * PRO_SEITE));
	const ohneGruppe = $derived(aufgaben.filter((a) => a.art === 'ohne-gruppe-lange').length);

	type Bereich = {
		id: string;
		titel: string;
		pfad: string;
		icon: IconName;
		ton: WerkzeugTon;
		zeilen: string[];
		offen: number;
	};
	const bereiche = $derived.by(() => {
		const darf = new Set(werkzeuge().map((w) => w.id));
		const zahl = (b: string) => aufgaben.filter((a) => a.bereich === b).length;
		const liste: Bereich[] = [];
		if (darf.has('dienstplan'))
			liste.push({
				id: 'minis',
				titel: 'Minis',
				pfad: '/leitung/minis',
				icon: 'minisplan',
				ton: 'gelb',
				zeilen: !minisBekannt()
					? ['Gerade nicht erreichbar']
					: zahl('minis')
						? []
						: ['Alles eingeteilt'],
				offen: zahl('minis')
			});
		if (darf.has('anmeldungen')) {
			const offen = offeneAktionen(heute);
			liste.push({
				id: 'anmeldungen',
				titel: 'Anmeldungen',
				pfad: '/leitung/aktionen',
				icon: 'clipboard-list',
				ton: 'gruen',
				zeilen: offen.length
					? offen
							.slice(0, 2)
							.map((a) =>
								a.angemeldet === null ? a.titel : `${zahlKurz(a.angemeldet)} · ${a.titel}`
							)
					: ['Gerade keine offen'],
				offen: 0
			});
		}
		for (const l of lagerStaende().slice(0, 1))
			liste.push({
				id: 'lager',
				titel: l.titel,
				pfad: `/aktionen/${l.id}/organisation`,
				icon: 'list-checks',
				ton: 'gruen',
				zeilen: [
					`Programm: ${l.belegt} von ${l.bloecke}`,
					l.todosOffen
						? `${mehrzahl(l.todosOffen, 'To-do', 'To-dos')} offen`
						: 'Alle To-dos erledigt'
				],
				offen: 0
			});
		if (darf.has('verwaltung'))
			liste.push({
				id: 'verwaltung',
				titel: 'Verwaltung',
				pfad: '/leitung/verwaltung#anfragen',
				icon: 'folder-cog',
				ton: 'dunkel',
				zeilen: zahl('verwaltung') ? [] : ['Keine offenen Anfragen'],
				offen: zahl('verwaltung')
			});
		return liste;
	});
</script>

<div class="tafel">
	{#if aufgaben.length > 0}
		<ul class="oben">
			{#each dringend.slice(0, 2) as a (a.id)}<li><AufgabeZeile aufgabe={a} /></li>{/each}
			<li>
				<a class="alle" href={resolve('/leitung/aufgaben')}>
					<Icon name="list-checks" groesse={24} />
					<span
						><strong
							>{aufgaben.length === 1
								? 'Zur Aufgabe'
								: `Alle ${zaehler(aufgaben.length)} Aufgaben`}</strong
						>{#if aufgaben.length > dringend.length}{zaehler(aufgaben.length - dringend.length)} haben
							noch Zeit{/if}</span
					>
					<Icon name="chevron-right" groesse={18} />
				</a>
			</li>
		</ul>
	{/if}

	{#if staende.length > 0}
		<Karte titel="So stehen die Gruppen" weg={{ text: 'Alle Gruppen', pfad: '/leitung/gruppe' }}>
			<table>
				<thead>
					<tr>
						<th scope="col">Gruppe</th>
						<th scope="col">Nächste Stunde</th>
						<th scope="col">Programm</th>
						<th scope="col">Wer war da?</th>
						<th scope="col">Anwesenheit, 4 Wochen</th>
					</tr>
				</thead>
				<tbody>
					{#each gezeigt as s (s.gruppe.id)}
						<tr>
							<th scope="row">
								<a href={resolve(`/leitung/gruppe?gruppe=${s.gruppe.id}` as '/')}>
									<span class="kreis" style:--ton={gruppenFarbe(s.gruppe.id)} aria-hidden="true"
										>{s.gruppe.name.slice(0, 1)}</span
									>
									<span><strong>{s.gruppe.name}</strong>{mehrzahl(s.kinder, 'Kind', 'Kinder')}</span
									>
								</a>
							</th>
							<td class="wann" data-titel="Nächste Stunde">
								{#if s.naechste}
									<button
										type="button"
										aria-haspopup="dialog"
										onclick={() => onoeffnen(s.naechste!)}
										>{formatTag(s.naechste.start)}, {formatUhrzeit(s.naechste.start)}</button
									>
								{:else}keine geplant{/if}
							</td>
							<td data-titel="Programm">
								<StatusMarke
									art={!s.naechste ? 'leer' : s.naechste.programm ? 'gut' : 'offen'}
									text={!s.naechste ? '–' : s.naechste.programm ? 'fertig' : 'fehlt'}
								/>
							</td>
							<td data-titel="Wer war da?">
								<StatusMarke
									art={s.offeneListen ? 'offen' : s.hatVergangene ? 'gut' : 'leer'}
									text={s.offeneListen
										? `${zaehler(s.offeneListen)} offen`
										: s.hatVergangene
											? 'erledigt'
											: '–'}
								/>
							</td>
							<td data-titel="Anwesenheit"
								><strong>{s.anwesenheit ? `${s.anwesenheit.prozent} %` : '–'}</strong></td
							>
						</tr>
					{/each}
				</tbody>
			</table>
			{#if staende.length > PRO_SEITE}
				<Blaettern
					seite={jetzt}
					proSeite={PRO_SEITE}
					gesamt={staende.length}
					was="Gruppen"
					onseite={(s) => (seite = s)}
				/>
			{/if}
			{#if ohneGruppe > 0}
				<a class="ohne" href={resolve('/leitung/verwaltung#anfragen' as '/')}>
					<Icon name="circle-alert" groesse={20} />
					<span><strong>{mehrzahl(ohneGruppe, 'Kind', 'Kinder')}</strong> noch ohne Gruppe</span><b
						>Zuteilen</b
					>
				</a>
			{/if}
		</Karte>
	{/if}

	{#if bereiche.length > 0}
		<ul class="bereiche">
			{#each bereiche as b (b.id)}
				<li>
					<a href={resolve(b.pfad as '/')}>
						<Symbol icon={b.icon} ton={b.ton} />
						<span class="text">
							<strong>{b.titel}</strong>
							{#each b.zeilen as z (z)}<span>{z}</span>{/each}
							{#if b.offen}<span class="offen"
									><Icon name="circle-alert" groesse={16} />{zaehler(b.offen)} zu erledigen</span
								>{/if}
						</span>
						<Icon name="chevron-right" groesse={18} />
					</a>
				</li>
			{/each}
		</ul>
	{/if}
	<div class="unten">
		<Naechste {heute} {onoeffnen} />
		<div class="spalte">
			<WerkzeugLeiste />
			<MeineKinder {heute} />
			<Anschlagbrett {heute} />
		</div>
	</div>
</div>

<style>
	.tafel {
		container-type: inline-size;
	}
	.tafel > :global(* + *) {
		margin-top: var(--abstand-5);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.oben,
	.bereiche,
	.unten,
	.spalte {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--abstand-2);
	}
	.unten,
	.spalte {
		gap: var(--abstand-5);
		align-content: start;
		align-items: start;
	}
	.alle,
	.bereiche a {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		box-sizing: border-box;
		height: 100%;
		min-height: 60px;
		padding: 10px 14px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		text-decoration: none;
	}
	.alle:hover,
	.bereiche a:hover {
		border-color: var(--akzent);
	}
	.alle > :global(svg:first-child) {
		color: var(--akzent);
	}
	.alle > span,
	.text {
		flex: 1;
		min-width: 0;
		font-size: var(--text-klein);
		line-height: 1.4;
		color: var(--text-leise);
	}
	.alle strong,
	.text strong,
	.text span {
		display: block;
	}
	.alle strong,
	.text strong {
		font-size: var(--text-lesen);
		color: var(--text);
	}
	.text .offen {
		display: flex;
		align-items: center;
		gap: 6px;
		font-weight: 700;
		color: var(--hinweis-text);
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: var(--text-lesen);
		text-align: left;
	}
	thead th {
		padding: var(--abstand-1) var(--abstand-2) var(--abstand-2);
		font-size: var(--text-klein);
		font-weight: 500;
		color: var(--text-leise);
	}
	tbody tr {
		border-top: 1px solid var(--farbe-linie);
	}
	td,
	tbody th {
		padding: var(--abstand-2);
		font-weight: 400;
	}
	th a {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 44px;
		font-size: var(--text-klein);
		line-height: 1.35;
		color: var(--text-leise);
		text-decoration: none;
	}
	th strong {
		display: block;
		font-size: var(--text-lesen);
		color: var(--text);
	}
	th a:hover strong {
		text-decoration: underline;
	}
	.kreis {
		flex: none;
		display: grid;
		place-items: center;
		width: 38px;
		height: 38px;
		border-radius: 50%;
		border: 3px solid var(--ton);
		box-sizing: border-box;
		background: color-mix(in srgb, var(--ton) 14%, var(--flaeche));
		font-family: var(--schrift-anzeige);
		font-size: 18px;
		color: var(--text);
	}
	td button {
		min-height: 44px;
		padding: 0;
		border: 0;
		background: none;
		color: var(--text);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	td button:hover {
		text-decoration: underline;
	}
	.ohne {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		margin-top: var(--abstand-2);
		padding: 0 var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
		font-size: var(--text-mittel);
		text-decoration: none;
	}
	.ohne span {
		flex: 1;
	}
	.ohne b {
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	@container (min-width: 620px) {
		.oben {
			grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
		}
		.bereiche {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: var(--abstand-3);
		}
		.bereiche a {
			align-items: flex-start;
		}
	}
	@container (min-width: 880px) {
		.unten {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	/* Schmal: jede Gruppe ein Block, drei Felder nebeneinander. */
	/* Erst wenn vier nebeneinander passen: sonst stünde eine Kachel allein in der zweiten Reihe. */
	@container (min-width: 960px) {
		.bereiche {
			grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
		}
	}
	@container (max-width: 619px) {
		table,
		tbody,
		th,
		td {
			display: block;
		}
		thead {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
		}
		tbody tr {
			display: grid;
			grid-template-columns: repeat(3, minmax(0, 1fr));
			gap: var(--abstand-2) 6px;
			padding: var(--abstand-2) 0 var(--abstand-3);
		}
		tbody th,
		td {
			padding: 0;
		}
		tbody th {
			grid-column: 1 / 3;
		}
		.wann {
			align-self: center;
			font-size: var(--text-klein);
			text-align: right;
		}
		.wann button {
			text-align: right;
		}
		td:not(.wann)::before {
			content: attr(data-titel);
			display: block;
			margin-bottom: 2px;
			font-size: var(--text-etikett);
			color: var(--text-leise);
		}
		td :global(.marke) {
			padding: 3px 9px 3px 6px;
			font-size: var(--text-klein);
		}
	}
</style>
