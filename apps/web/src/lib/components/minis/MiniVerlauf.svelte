<script lang="ts">
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import Datumsmarke from '#lib/components/Datumsmarke.svelte';
	import FilterChips from '#lib/components/FilterChips.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import type { IconName } from '#lib/icons.ts';
	import { wochenEnde } from '#lib/minis/dienstwochen.ts';
	import {
		schuljahre,
		VERLAUF_ARTEN,
		verlaufFiltern,
		verlaufSummeText,
		type VerlaufArt,
		type VerlaufEintrag,
		type VerlaufSumme
	} from '#lib/minis/verlauf.ts';
	import { teamName } from '#lib/demo/minisPatrone.svelte.ts';
	import { teamFarbe } from '#lib/minis/wochenband.ts';
	import MinisStatus from './MinisStatus.svelte';

	/*
	 * Verlauf je Mini (Rework P9f2b, Spez. §4.2): Zusammenfassung, Filter nach
	 * Art (Chips), Schuljahr (Auswahl) und Suche (Titel/Ort), darunter kompakte
	 * Zeilen je Schuljahr mit Datumsmarke, Art-Icon, Titel, Ort und Status
	 * (Farbe + Icon + Wort). Zeilen sind nicht klickbar. Drucken über die
	 * Druckansicht des Browsers: nur das Blatt, ohne Filter und Knöpfe, dafür
	 * mit der Auswahl und dem Druckdatum.
	 */
	let {
		name,
		eintraege,
		summe,
		ehemalig,
		heute,
		team,
		obermini = false
	}: {
		name: string;
		eintraege: readonly VerlaufEintrag[];
		summe: VerlaufSumme;
		ehemalig: boolean;
		/** Für den Druckkopf (ISO-Tag). */
		heute?: string;
		/** P9f2c Teil B: Teamfarbe des Profilkopfs. */
		team?: number;
		/** Goldener Ring um den Anfangsbuchstaben. */
		obermini?: boolean;
	} = $props();

	/*
	 * P9f2c Teil B (Design „mehr Leben“): links das Profil mit Kopf in
	 * Teamfarbe, Zahlen und Filter, rechts der Weg als gestrichelte Linie mit
	 * Stationen auf Glas, Meilensteine golden. Vor dem Tageshimmel.
	 */
	const farbe = $derived(teamFarbe(team));
	const rolle = $derived(
		[obermini && !ehemalig ? 'Obermini' : '', team && !ehemalig ? teamName(team) : '']
			.filter(Boolean)
			.join(' · ')
	);
	const anzahlArt = (a: VerlaufArt) => eintraege.filter((e) => e.art === a).length;
	const zahlen = $derived([
		{ zahl: summe.dienste, wort: summe.dienste === 1 ? 'Dienst' : 'Dienste' },
		{
			zahl: anzahlArt('vertretung'),
			wort: anzahlArt('vertretung') === 1 ? 'Vertretung' : 'Vertretungen'
		},
		{ zahl: summe.extras, wort: summe.extras === 1 ? 'Extra-Dienst' : 'Extra-Dienste' },
		{ zahl: anzahlArt('probe'), wort: anzahlArt('probe') === 1 ? 'Probe' : 'Proben' }
	]);

	const TRENNER = ' · ';
	const ICON: Record<VerlaufArt, IconName> = {
		dienstwoche: 'calendar-days',
		vertretung: 'arrow-left-right',
		extra: 'star',
		probe: 'users',
		ferien: 'calendar-x',
		meilenstein: 'sparkles'
	};
	const ART_WORT: Record<VerlaufArt, string> = {
		dienstwoche: 'Dienstwoche',
		vertretung: 'Vertretung',
		extra: 'Extra-Dienst',
		probe: 'Probe',
		ferien: 'Ferien',
		meilenstein: 'Meilenstein'
	};

	let art = $state<'alle' | VerlaufArt>('alle');
	let schuljahr = $state('');
	let suche = $state('');
	const uid = $props.id();

	const optionen = [
		{ id: 'alle' as const, label: 'Alle' },
		...VERLAUF_ARTEN.map((a) => ({ id: a.id, label: a.wort }))
	];
	const jahre = $derived(schuljahre(eintraege));
	const sichtbar = $derived(
		verlaufFiltern(eintraege, {
			arten: art === 'alle' ? [] : [art],
			schuljahr: schuljahr || null,
			suche
		})
	);
	/*
	 * Aufeinanderfolgende Einträge je Schuljahr (die Liste ist schon nach Datum
	 * sortiert); Künftiges steht davor unter „Demnächst“ (Review N1).
	 */
	const gruppen = $derived(
		sichtbar.reduce<{ titel: string; eintraege: VerlaufEintrag[] }[]>((g, e) => {
			const titel = e.demnaechst ? 'Demnächst' : `Schuljahr ${e.schuljahr}`;
			const letzte = g.at(-1);
			if (letzte?.titel === titel) letzte.eintraege.push(e);
			else g.push({ titel, eintraege: [e] });
			return g;
		}, [])
	);
	const gefiltert = $derived(art !== 'alle' || !!schuljahr || !!suche.trim());
	const auswahlText = $derived(
		[
			art === 'alle' ? 'alle Arten' : VERLAUF_ARTEN.find((a) => a.id === art)!.wort,
			schuljahr || 'alle Schuljahre',
			suche.trim() ? `„${suche.trim()}“` : ''
		]
			.filter(Boolean)
			.join(TRENNER)
	);
	const anzahlText = $derived(
		gefiltert
			? `${sichtbar.length} von ${eintraege.length} Einträgen`
			: eintraege.length === 1
				? '1 Eintrag'
				: `${eintraege.length} Einträge`
	);
	const druckTag = $derived(
		heute ? `${Number(heute.slice(8, 10))}.${Number(heute.slice(5, 7))}.${heute.slice(0, 4)}` : ''
	);

	function zuruecksetzen() {
		art = 'alle';
		schuljahr = '';
		suche = '';
	}
</script>

<section
	class="verlauf-blatt"
	aria-labelledby="verlauf-{uid}"
	style:--team={farbe.farbe}
	style:--team-hell={farbe.hell}
>
	<div class="raster">
		<!-- Profil (P9f2c Teil B): Kopf in Teamfarbe, Zahlen, Filter, Drucken. -->
		<div class="profil">
			<header class="kopf" class:obermini>
				<span class="avatar" aria-hidden="true"
					>{name.trim().charAt(0).toLocaleUpperCase('de')}</span
				>
				<div class="worte">
					<h1 id="verlauf-{uid}">Verlauf von {name}</h1>
					{#if rolle}<p class="rolle">{rolle}</p>{/if}
					<p class="summe">{verlaufSummeText(summe)}</p>
					{#if ehemalig}<p class="marke"><MinisStatus ton="gut" text="Ehemalige*r Mini" /></p>{/if}
					<p class="nur-druck">
						Auswahl: {auswahlText}{#if druckTag}{TRENNER}gedruckt am {druckTag}{/if}
					</p>
				</div>
			</header>
			<ul class="zahlen nur-bildschirm" aria-label="Zahlen">
				{#each zahlen as z (z.wort)}
					<li><b>{z.zahl}</b> <span>{z.wort}</span></li>
				{/each}
			</ul>
			{#if eintraege.length}
				<div class="filter nur-bildschirm">
					<FilterChips {optionen} bind:wert={art} bezeichnung="Art" />
					<div class="felder">
						<div class="feld">
							<span aria-hidden="true">Schuljahr</span>
							<Klappwahl
								aria-label="Schuljahr"
								art="feld"
								wert={schuljahr}
								optionen={[
									{ wert: '', text: 'Alle Schuljahre' },
									...jahre.map((j) => ({ wert: j, text: j }))
								]}
								onwahl={(w) => (schuljahr = w)}
							/>
						</div>
						<label class="feld suche">
							<span>Suchen (Titel oder Ort)</span>
							<input type="search" bind:value={suche} autocomplete="off" />
						</label>
					</div>
				</div>
			{/if}
			<span class="nur-bildschirm drucken">
				<Knopf variante="neben" onclick={() => window.print()}
					><Icon name="printer" groesse={18} />Drucken / als PDF speichern</Knopf
				>
			</span>
		</div>

		<div class="weg">
			{#if eintraege.length}
				<p class="anzahl nur-bildschirm" aria-live="polite">{anzahlText}</p>

				{#if sichtbar.length}
					{#each gruppen as gr (gr.titel)}
						<h2 class="schuljahr">{gr.titel}</h2>
						<ul class="liste" aria-label={gr.titel}>
							{#each gr.eintraege as e (e.id)}
								<li class="zeile" data-art={e.art}>
									<span class="punkt" aria-hidden="true"></span>
									{#if e.art === 'dienstwoche'}
										<Datumsmarke von={e.am.slice(0, 10)} bis={wochenEnde(e.am.slice(0, 10))} />
									{:else}
										<!-- Review N3: im Verlauf (und Druck) Monat und Tag statt Wochentag. -->
										<Datumsmarke datum={e.am.slice(0, 10)} monat />
									{/if}
									<div class="inhalt">
										<p class="titel">
											<span class="art" aria-hidden="true"
												><Icon name={ICON[e.art]} groesse={16} /></span
											><span class="nur-sr">{ART_WORT[e.art]}:</span>
											<span class="text">{e.titel}</span>
										</p>
										{#if e.ort}<p class="ort">{e.ort}</p>{/if}
										{#if e.teile?.length}
											<ul class="teile">
												{#each e.teile as t, i (i)}
													<li>
														<span class="teil-titel">{t.titel}</span>
														<MinisStatus ton={t.ton} text={t.status} />
													</li>
												{/each}
											</ul>
										{/if}
										<span class="status"><MinisStatus ton={e.ton} text={e.status} /></span>
									</div>
								</li>
							{/each}
						</ul>
					{/each}
				{:else}
					<div class="glas-flaeche">
						<Leer titel="Keine Einträge für diese Auswahl." bild="wegweiser">
							{#snippet aktion()}
								<Knopf variante="neben" onclick={zuruecksetzen}>Filter zurücksetzen</Knopf>
							{/snippet}
						</Leer>
					</div>
				{/if}
			{:else}
				<div class="glas-flaeche">
					<Leer
						titel="Noch nichts im Verlauf."
						text="Hier stehen Dienste, Vertretungen, Extra-Dienste, Proben und Meilensteine, sobald es welche gibt."
						bild="lichtung"
					/>
				</div>
			{/if}
		</div>
	</div>
</section>

<style>
	.verlauf-blatt {
		container-type: inline-size;
		min-width: 0;
		max-width: 1180px;
	}
	.raster {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--abstand-4);
		align-items: start;
	}
	@container (min-width: 820px) {
		.raster {
			grid-template-columns: 300px minmax(0, 1fr);
			gap: var(--abstand-5);
		}
	}
	/* Profil auf Glas, der Kopf in Teamfarbe (weiße Schrift ≥ 4,5:1, tokens.spec.ts). */
	.profil {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		min-width: 0;
		padding-bottom: var(--abstand-4);
		/* Kein overflow: hidden – es schnitt Fokusringe ab; der Kopf rundet selbst. */
		border: 1px solid var(--glas-rand);
		border-radius: var(--radius-gross);
		background: var(--glas);
		box-shadow: 0 14px 30px -24px rgba(11, 74, 80, 0.55);
	}
	.profil > :not(.kopf) {
		margin-inline: var(--abstand-4);
	}
	.kopf {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		padding: var(--abstand-4);
		border-radius: calc(var(--radius-gross) - 1px) calc(var(--radius-gross) - 1px) 0 0;
		background: linear-gradient(160deg, var(--team), var(--team-hell));
		color: #ffffff;
	}
	.avatar {
		flex: none;
		display: grid;
		place-items: center;
		width: 52px;
		height: 52px;
		border-radius: var(--radius-pille);
		background: rgba(255, 255, 255, 0.2);
		font-family: var(--schrift-anzeige);
		font-size: 26px;
	}
	.obermini .avatar {
		box-shadow: 0 0 0 3px var(--obermini-gold);
	}
	.worte {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	h1 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: clamp(24px, 3.5vw, 30px);
		line-height: 1.1;
		overflow-wrap: anywhere;
	}
	.rolle,
	.summe,
	.marke,
	.anzahl,
	.nur-druck {
		margin: 0;
	}
	.rolle,
	.summe {
		font-size: var(--text-klein);
	}
	.summe {
		font-weight: 700;
	}
	.nur-druck {
		display: none;
	}
	.zahlen {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--abstand-2);
		padding: 0;
		list-style: none;
	}
	.zahlen li {
		display: flex;
		flex-direction: column;
		padding: var(--abstand-2) var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: var(--hintergrund);
	}
	.zahlen b {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 24px;
		line-height: 1;
		color: var(--text);
	}
	.zahlen span {
		font-size: var(--text-etikett);
		color: var(--text-leise);
	}
	.filter {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		min-width: 0;
	}
	/* Im schmalen Profil brechen die Art-Chips um, statt seitlich zu laufen. */
	.filter :global(.chips) {
		flex-wrap: wrap;
		overflow-x: visible;
	}
	.felder {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--abstand-3);
	}
	.feld {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		min-width: 0;
	}
	.feld span {
		font-size: var(--text-etikett);
		font-weight: 700;
		color: var(--text-leise);
	}

	.feld input {
		box-sizing: border-box;
		width: 100%;
		min-height: 44px;
		padding: var(--abstand-2) var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
	}
	.drucken {
		display: flex;
	}

	/* Der Weg: Überschriften als Glas-Pillen, gestrichelte Linie, Stationen auf Glas. */
	.weg {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		min-width: 0;
	}
	.anzahl,
	.schuljahr {
		align-self: flex-start;
		padding: 4px var(--abstand-3);
		border: 1px solid var(--glas-rand);
		border-radius: var(--radius-pille);
		background: var(--glas);
	}
	.anzahl {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.schuljahr {
		margin: var(--abstand-2) 0 0;
		font-family: var(--schrift-text);
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--akzent-dunkel);
	}
	.glas-flaeche {
		padding: var(--abstand-3);
		border-radius: var(--radius-gross);
		background: var(--glas);
	}
	.liste {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	/* Gestrichelter Weg hinter den Punkten (Dekoration). */
	.liste::before {
		content: '';
		position: absolute;
		top: 12px;
		bottom: 12px;
		left: 10px;
		width: 3px;
		border-radius: 2px;
		background: repeating-linear-gradient(
			var(--team-hell, var(--akzent)) 0 8px,
			transparent 8px 14px
		);
	}
	.zeile {
		position: relative;
		display: grid;
		grid-template-columns: 24px auto minmax(0, 1fr);
		align-items: start;
		gap: var(--abstand-3);
	}
	.punkt {
		box-sizing: border-box;
		width: 18px;
		height: 18px;
		margin: 16px 0 0 2px;
		border: 4px solid var(--flaeche);
		border-radius: var(--radius-pille);
		background: var(--team, var(--akzent));
		box-shadow: 0 0 0 1px var(--glas-rand);
	}
	.zeile[data-art='vertretung'] .punkt,
	.zeile[data-art='extra'] .punkt {
		background: var(--akzent);
	}
	.zeile[data-art='probe'] .punkt {
		background: var(--zweit-akzent);
	}
	.zeile[data-art='ferien'] .punkt {
		background: var(--band-abwesend);
	}
	.zeile[data-art='meilenstein'] .punkt {
		background: var(--obermini-gold);
	}
	.zeile :global(.datumsmarke) {
		border: 1px solid var(--glas-rand);
	}
	.inhalt {
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding: var(--abstand-2) var(--abstand-3);
		border: 1px solid var(--glas-rand);
		border-radius: var(--radius-gross);
		background: var(--glas);
		box-shadow: 0 8px 20px -18px rgba(11, 74, 80, 0.5);
	}
	/* Meilensteine golden. */
	.zeile[data-art='meilenstein'] .inhalt {
		border-color: var(--vorschlag-rand);
		background: linear-gradient(90deg, var(--vorschlag-flaeche), var(--flaeche));
	}
	.zeile[data-art='meilenstein'] .art {
		color: var(--obermini-gold);
	}
	.titel {
		margin: 0;
		display: flex;
		align-items: flex-start;
		gap: var(--abstand-2);
		font-weight: 700;
	}
	.titel .text {
		overflow-wrap: anywhere;
	}
	.art {
		display: inline-flex;
		flex: none;
		padding-top: 3px;
		color: var(--akzent);
	}
	.ort {
		margin: 0;
		font-size: var(--text-klein);
		color: var(--text-leise);
		overflow-wrap: anywhere;
	}
	.teile {
		list-style: none;
		margin: var(--abstand-1) 0 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		font-size: var(--text-klein);
	}
	.teile li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 2px var(--abstand-2);
		min-width: 0;
	}
	.teil-titel {
		overflow-wrap: anywhere;
	}
	.status {
		display: inline-flex;
		margin-top: var(--abstand-1);
	}
	.nur-sr {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
		border: 0;
	}

	@media print {
		@page {
			size: A4;
			margin: 15mm;
		}
		/* Nur das Blatt (wie Dankesblatt und PlanDruck). */
		:global(
			body:has(.verlauf-blatt) *:not(:has(.verlauf-blatt)):not(.verlauf-blatt):not(.verlauf-blatt *)
		) {
			display: none !important;
		}
		:global(body:has(.verlauf-blatt) *:has(.verlauf-blatt)) {
			display: block !important;
			margin: 0 !important;
			padding: 0 !important;
			border: 0 !important;
			max-width: none !important;
			width: auto !important;
			min-height: 0 !important;
			height: auto !important;
			background: none !important;
			box-shadow: none !important;
			overflow: visible !important;
		}
		:global(html:has(.verlauf-blatt)),
		:global(body:has(.verlauf-blatt)) {
			background: #fff !important;
		}
		.verlauf-blatt {
			max-width: none;
			color: #000;
		}
		.nur-bildschirm {
			display: none !important;
		}
		.nur-druck {
			display: block;
		}
		/*
		 * Druck ohne Hintergründe (P9f2c Teil B): Browser lassen Flächen weg,
		 * darum schwarze Schrift, kein Teamkopf, keine Linie, schlichte Zeilen.
		 */
		.raster {
			display: block;
		}
		.profil,
		.inhalt,
		.anzahl,
		.schuljahr {
			border: 0;
			background: none;
			box-shadow: none;
			padding-inline: 0;
		}
		.profil > :not(.kopf) {
			margin-inline: 0;
		}
		.kopf {
			padding: 0 0 var(--abstand-3);
			background: none;
			color: #000;
		}
		.avatar,
		.punkt,
		.liste::before {
			display: none;
		}
		.schuljahr {
			color: #000;
		}
		.zeile {
			grid-template-columns: auto minmax(0, 1fr);
			break-inside: avoid;
			padding: var(--abstand-2) 0;
			border-top: 1px solid #ccc;
		}
		.zeile[data-art='meilenstein'] .inhalt {
			background: none;
		}
	}
</style>
