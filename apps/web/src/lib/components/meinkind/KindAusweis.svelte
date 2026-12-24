<script lang="ts">
	import { asset, resolve } from '$app/paths';
	import { abzeichenBild } from '#lib/bilder.ts';
	import Icon from '#lib/components/Icon.svelte';
	import AusweisSzene from '#lib/components/meinkind/AusweisSzene.svelte';
	import type { KalenderTermin } from '#lib/demo/termine.ts';
	import {
		ausweisSzene,
		offeneStempel,
		passPlaetze,
		type SeitAngaben,
		type Stempel
	} from '#lib/meinkind/ausweis.ts';

	/*
	 * Jungschar-Ausweis eines Kindes auf „Meine Kinder“ (Entwurf 6.12., „Kombi
	 * C4 + C5“). Links die Gruppenszene, die weich ins Papier ausläuft, mit
	 * Initiale und Gruppe. In der Mitte Name, Alter, „Jungschar seit“ und
	 * „Minis seit“ (getrennt, User 6.12.), die
	 * Pass-Reihe und die nächsten zwei Termine, rechts die drei Stempel. Am
	 * Handy (schmaler Container) übereinander, die Stempel als drei Kacheln.
	 *
	 * Feste Mengen, damit die Karte bei jeder Zahl gleich bleibt (User 6.12.):
	 * fünf Pass-Plätze (ab dem sechsten Abzeichen „+n“), zwei Termine, drei
	 * Stempel. Status immer als Icon und Farbe, nie nur Farbe.
	 */
	type Abzeichen = { id: string; titel: string; motiv?: string };
	let {
		id,
		name,
		initiale,
		farbe,
		gruppe,
		gruppen,
		alter,
		seit,
		abzeichen,
		termine,
		stempel,
		form = 'kombi'
	}: {
		id: string;
		name: string;
		initiale: string;
		farbe: string;
		/** Gruppen als Text („Füchse · Minis“). */
		gruppe: string;
		/** Gruppen-IDs, wählen die Szene. */
		gruppen: string[];
		alter?: number;
		/** Beitritt Jungschar und Minis, je JJJJ-MM-TT. */
		seit: SeitAngaben;
		abzeichen: Abzeichen[];
		termine: KalenderTermin[];
		/** `null`: entscheidet selbst (volljährig mit eigenem Konto). */
		stempel: Stempel[] | null;
		/**
		 * `kombi` (Standard, C4 + C5) oder `original` (C1, wählbar seit 6.12.):
		 * ohne Pass-Reihe, der nächste Termin als Band „Nächstes“.
		 */
		form?: 'kombi' | 'original';
	} = $props();

	const kopfId = $props.id();
	const szene = $derived(ausweisSzene(gruppen));
	const pass = $derived(passPlaetze(abzeichen));
	const offen = $derived(offeneStempel(stempel));
	const stammblatt = $derived(resolve('/mehr/kinder/[kind]', { kind: id }));

	const MONATE = [
		'Jän.',
		'Feb.',
		'März',
		'Apr.',
		'Mai',
		'Juni',
		'Juli',
		'Aug.',
		'Sep.',
		'Okt.',
		'Nov.',
		'Dez.'
	];
	const TAGE = ['SO', 'MO', 'DI', 'MI', 'DO', 'FR', 'SA'];
	const monat = (iso: string) => `${MONATE[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
	function tagText(start: string): string {
		const [j, m, t] = start.slice(0, 10).split('-').map(Number);
		return `${TAGE[new Date(j, m - 1, t).getDay()]} ${t}.`;
	}
	const uhrzeit = (start: string) => (start.length > 10 ? start.slice(11, 16) : '');
</script>

<article class={['ausweis', 'hell-bleiben', form]} aria-labelledby={kopfId}>
	<div class="innen">
		<div class="bild">
			<div class="szene breit"><AusweisSzene art={szene} ausschnitt="0 30 240 240" /></div>
			<div class="szene schmal"><AusweisSzene art={szene} ausschnitt="0 40 240 150" /></div>
			<div class="schleier"></div>
			<span class="initiale" style:background={farbe} aria-hidden="true">{initiale}</span>
			<span class="gruppe">{gruppe}</span>
		</div>

		<div class="haupt">
			<div class="kopf">
				<h2 id={kopfId}><a href={stammblatt}>{name}</a></h2>
				<span class="eti"><span class="lang">Jungschar-</span>Ausweis</span>
			</div>
			<dl class="felder">
				{#if alter !== undefined}
					<div>
						<dt class="eti">Alter</dt>
						<dd>{alter} Jahre</dd>
					</div>
				{/if}
				{#if seit.jungschar}
					<div>
						<dt class="eti">Jungschar seit</dt>
						<dd>{monat(seit.jungschar)}</dd>
					</div>
				{/if}
				{#if seit.minis}
					<div>
						<dt class="eti">Minis seit</dt>
						<dd>{monat(seit.minis)}</dd>
					</div>
				{/if}
				<div>
					<dt class="eti">Abzeichen</dt>
					<dd>{abzeichen.length.toLocaleString('de-AT')} im Pass</dd>
				</div>
			</dl>
			<div class="unten">
				<!-- Gruppen statt Landmarken: Bei neun Kindern gäbe es sonst 27 gleichnamige (H-BAR-03). -->
				<div class="pass" role="group" aria-label="Abenteuer-Pass">
					<h3 class="eti">Abenteuer-Pass</h3>
					<ul>
						{#each pass.sichtbar as a, i (i)}
							<li title={a.titel}>
								<img
									src={asset(abzeichenBild(a.motiv ?? a.id))}
									alt={a.titel}
									width="36"
									height="36"
								/>
							</li>
						{/each}
						{#if pass.mehr}
							<li>
								<a
									class="mehr"
									href={resolve('/mehr/pass')}
									aria-label={pass.mehr > 99
										? `99+ weitere Abzeichen im Abenteuer-Pass (${pass.mehr.toLocaleString('de-AT')})`
										: `+${pass.mehr} weitere Abzeichen im Abenteuer-Pass`}
									title="{pass.mehr.toLocaleString('de-AT')} weitere Abzeichen"
									>{pass.mehr > 99 ? '99+' : `+${pass.mehr}`}</a
								>
							</li>
						{/if}
						{#each { length: pass.frei }, i (i)}
							<li class="frei" aria-hidden="true"></li>
						{/each}
					</ul>
				</div>
				<div class="termine" role="group" aria-label="Nächste Termine">
					<h3 class="eti nur-schmal-versteckt">
						{form === 'original' ? 'Nächstes' : 'Nächste Termine'}
					</h3>
					{#if termine.length}
						<ul>
							{#each termine as t (t.id)}
								<li>
									<span class="eti tag">{tagText(t.start)}</span>
									<strong>{t.titel}</strong>
									<span class="zeit">{uhrzeit(t.start)}</span>
								</li>
							{/each}
						</ul>
					{:else}
						<p class="leise">Gerade nichts geplant.</p>
					{/if}
				</div>
			</div>
		</div>

		<div
			class="stempel"
			role="group"
			aria-label="Stempel{offen ? `, ${offen} offen` : ', alles erledigt'}"
		>
			<h3 class="eti">Stempel</h3>
			{#if stempel}
				<ul>
					{#each stempel as s (s.id)}
						<li>
							{#if s.status === 'da'}
								<span class="marke da"
									><Icon name="check" groesse="1.1em" /><span>{s.titel}</span><span class="nur-sr"
										>: erledigt</span
									></span
								>
							{:else}
								<a class="marke {s.status}" href="{stammblatt}#{s.anker}">
									<Icon
										name={s.status === 'dringend' ? 'circle-alert' : 'circle-info'}
										groesse="1.1em"
									/>
									<span>{s.text}</span>
								</a>
							{/if}
						</li>
					{/each}
				</ul>
			{:else}
				<p class="selbst">
					<Icon name="user-check" groesse="1.1em" /><span>Entscheidet selbst</span>
				</p>
			{/if}
			<a class="oeffnen" href={stammblatt}
				>Stammblatt öffnen<Icon name="chevron-right" groesse="1em" /></a
			>
		</div>
	</div>
</article>

<style>
	.ausweis {
		container-type: inline-size;
		position: relative;
		overflow: hidden;
		border: 1px solid var(--papier-rand);
		border-radius: var(--radius-gross);
		background: var(--papier);
		box-shadow: 0 18px 40px rgba(21, 40, 42, 0.12);
	}
	.innen {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
	}
	.eti {
		margin: 0;
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--text-leise);
	}

	/* Szene: am Handy oben (flach), läuft nach unten ins Papier aus. */
	.bild {
		position: relative;
		height: 150px;
	}
	.szene {
		position: absolute;
		inset: 0;
	}
	.szene.breit {
		display: none;
	}
	.schleier {
		position: absolute;
		inset: 0;
		background: linear-gradient(
			color-mix(in srgb, var(--papier) 0%, transparent) 55%,
			var(--papier)
		);
	}
	.initiale {
		position: absolute;
		left: var(--abstand-4);
		bottom: -10px;
		width: 68px;
		height: 68px;
		display: grid;
		place-items: center;
		border: 4px solid var(--papier);
		border-radius: 50%;
		box-shadow: 0 8px 18px rgba(21, 40, 42, 0.22);
		color: #ffffff;
		font-family: var(--schrift-anzeige);
		font-size: 34px;
		line-height: 1;
	}
	.gruppe {
		position: absolute;
		right: var(--abstand-3);
		top: var(--abstand-2);
		padding: 3px 12px;
		border-radius: var(--radius-pille);
		background: var(--papier);
		font-size: var(--text-klein);
		font-weight: 700;
	}

	.haupt {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		padding: var(--abstand-4) var(--abstand-4) 0;
	}
	.kopf {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: var(--abstand-3);
		padding-bottom: 6px;
		border-bottom: 2px solid var(--text);
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 26px;
		line-height: 1.15;
		overflow-wrap: anywhere;
	}
	h2 a {
		color: inherit;
		text-decoration: none;
	}
	h2 a:hover {
		text-decoration: underline;
		text-underline-offset: 4px;
	}
	/* Drei oder vier Angaben (Minis seit nur bei Minis): füllen die Zeile. */
	.felder {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(6.5em, 1fr));
		gap: var(--abstand-3);
		margin: 0;
	}
	.felder div {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.felder dd {
		margin: 0;
		font-weight: 700;
	}

	.unten {
		display: grid;
		gap: var(--abstand-3);
	}
	.pass,
	.termine {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		min-width: 0;
	}
	.pass ul,
	.termine ul,
	.stempel ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	/* Am Handy: Pass in einer Zeile, Beschriftung links, Plätze rechts. */
	.pass {
		flex-direction: row;
		align-items: center;
		justify-content: space-between;
	}
	.pass ul {
		display: flex;
		gap: 6px;
	}
	.pass li {
		width: 30px;
		height: 30px;
		flex: none;
	}
	.pass img {
		display: block;
		width: 100%;
		height: 100%;
	}
	.pass .frei {
		border: 2px dashed var(--papier-rand);
		border-radius: 50%;
		box-sizing: border-box;
	}
	.mehr {
		display: grid;
		place-items: center;
		width: 100%;
		height: 100%;
		border-radius: 50%;
		background: var(--text);
		color: var(--papier);
		font-size: var(--text-klein);
		font-weight: 700;
		text-decoration: none;
		box-shadow:
			0 0 0 2px var(--papier),
			0 0 0 3.5px rgba(21, 40, 42, 0.35);
	}
	.mehr:hover {
		background: var(--akzent);
	}
	.termine ul {
		display: grid;
		gap: 6px;
	}
	/* Am Handy: der nächste Termin als ruhiges Band, ohne Überschrift. */
	.termine {
		padding: var(--abstand-2) 10px;
		border-radius: var(--radius-klein);
		background: var(--papier-tief);
	}
	.nur-schmal-versteckt,
	.lang {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.termine li {
		display: flex;
		align-items: baseline;
		gap: var(--abstand-2);
		font-size: var(--text-mittel);
		min-width: 0;
	}
	.termine .tag {
		flex: none;
		width: 48px;
		color: color-mix(in srgb, var(--goldbraun) 82%, var(--text));
	}
	.termine strong {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.termine .zeit {
		margin-left: auto;
		color: var(--text-leise);
	}
	/* Am Handy nur der nächste Termin, die Karte bleibt kurz. */
	.termine li + li {
		display: none;
	}
	.leise {
		margin: 0;
		font-size: var(--text-mittel);
		color: var(--text-leise);
	}

	/* Stempel: am Handy drei Kacheln nebeneinander. */
	.stempel {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		padding: var(--abstand-3) var(--abstand-4) var(--abstand-4);
	}
	.stempel h3 {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}
	.stempel ul {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 6px;
	}
	.marke {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 4px;
		height: 100%;
		min-height: 60px;
		box-sizing: border-box;
		padding: 6px 2px;
		border-radius: var(--radius-klein);
		font-size: var(--text-etikett);
		text-align: center;
		text-decoration: none;
	}
	.marke.da {
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
	}
	.marke.dringend {
		background: var(--warnung-flaeche);
		color: var(--warnung);
		border: 1.5px dashed var(--warnung-rand);
		font-weight: 700;
	}
	.marke.offen {
		background: var(--vorschlag-flaeche);
		color: var(--vorschlag-text);
		border: 1.5px dashed var(--vorschlag-rand);
		font-weight: 700;
	}
	a.marke:hover {
		text-decoration: underline;
	}
	.selbst {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		margin: 0;
		padding: 10px 14px;
		border-radius: var(--radius-klein);
		background: var(--akzent-hell);
		color: var(--farbe-petrol-900);
		font-weight: 700;
		font-size: var(--text-mittel);
	}
	.oeffnen {
		display: inline-flex;
		align-items: center;
		gap: 2px;
		align-self: flex-end;
		min-height: 32px;
		font-weight: 700;
		font-size: var(--text-mittel);
	}
	.nur-sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	/* Breit (PC): Szene links, läuft nach rechts ins Papier; drei Spalten. */
	/* Schmale Handys: Pass-Plätze in eigener Zeile, Stempel untereinander (H4). */
	@container (max-width: 300px) {
		.pass {
			flex-wrap: wrap;
		}
		.stempel ul {
			grid-template-columns: minmax(0, 1fr);
		}
		.marke {
			flex-direction: row;
			min-height: 44px;
		}
	}
	@container (min-width: 820px) {
		.innen {
			grid-template-columns: 300px minmax(0, 1fr) 240px;
			min-height: 290px;
		}
		.bild {
			position: static;
			height: auto;
			display: flex;
			flex-direction: column;
			align-items: flex-start;
			justify-content: flex-end;
			gap: var(--abstand-2);
			padding: 0 0 var(--abstand-5) var(--abstand-5);
		}
		.szene.breit {
			display: block;
			inset: 0 auto 0 0;
			width: 360px;
		}
		.szene.schmal {
			display: none;
		}
		.schleier {
			inset: 0 auto 0 0;
			width: 380px;
			background: linear-gradient(
				90deg,
				color-mix(in srgb, var(--papier) 0%, transparent) 0,
				color-mix(in srgb, var(--papier) 0%, transparent) 180px,
				/* Ab hier stehen Name und Abzeichen: die Szene ist da schon weg. */ var(--papier) 296px
			);
		}
		.initiale,
		.gruppe {
			position: relative;
			inset: auto;
		}
		.initiale {
			width: 100px;
			height: 100px;
			font-size: 50px;
		}
		.haupt {
			position: relative;
			padding: var(--abstand-5) var(--abstand-2) var(--abstand-5) 0;
		}
		h2 {
			font-size: 32px;
		}
		.nur-schmal-versteckt,
		.lang {
			position: static;
			width: auto;
			height: auto;
			overflow: visible;
			clip-path: none;
		}
		.pass {
			flex-direction: column;
			align-items: stretch;
			justify-content: flex-start;
		}
		.pass ul {
			gap: var(--abstand-2);
		}
		.pass li {
			width: 36px;
			height: 36px;
		}
		.unten {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			gap: var(--abstand-4);
		}
		.termine {
			padding: 0 0 0 var(--abstand-4);
			border-radius: 0;
			background: none;
			border-left: 1px dashed var(--papier-rand);
		}
		.termine li + li {
			display: flex;
		}
		.stempel {
			position: relative;
			padding: var(--abstand-5) var(--abstand-5) var(--abstand-5) var(--abstand-4);
		}
		.stempel h3 {
			position: static;
			width: auto;
			height: auto;
			overflow: visible;
			clip-path: none;
		}
		.stempel ul {
			grid-template-columns: minmax(0, 1fr);
			gap: var(--abstand-2);
		}
		.marke {
			flex-direction: row;
			justify-content: flex-start;
			gap: 10px;
			min-height: 44px;
			padding: 0 14px;
			font-size: var(--text-mittel);
			text-align: left;
		}
		.oeffnen {
			align-self: flex-start;
		}
	}
	/* C1 „Original“: ohne Pass-Reihe, ein Termin als Band. */
	.original .pass {
		display: none;
	}
	.original .unten {
		grid-template-columns: minmax(0, 1fr);
	}
	.original .termine {
		flex-direction: row;
		align-items: center;
		gap: var(--abstand-3);
		padding: var(--abstand-3);
		border: 0;
		border-radius: var(--radius-klein);
		background: var(--papier-tief);
	}
	.original .termine h3 {
		position: static;
		width: auto;
		height: auto;
		overflow: visible;
		clip-path: none;
		flex: none;
		color: var(--goldbraun);
	}
	.original .termine ul {
		flex: 1;
		min-width: 0;
	}
	.original .termine li + li {
		display: none;
	}
</style>
