<script lang="ts">
	import { routeOffen } from '#lib/echt/offen.svelte.ts';
	import FilterLade from '#lib/components/FilterLade.svelte';
	import FilterZuruecksetzen from '#lib/components/FilterZuruecksetzen.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import { aktionArchiv, aktionVorbei } from '#lib/demo/archiv.svelte.ts';
	import Blaettern from '#lib/components/Blaettern.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import {
		AKTIONEN_PRO_SEITE,
		FILTER_TEXT,
		SORTIERUNG_TEXT,
		aktionenFiltern,
		type AktionenFilter,
		type AktionenSortierung
	} from '#lib/aktionenListe.ts';
	import { onMount } from 'svelte';
	import { anmeldeText, meineAnmeldungen } from '#lib/anmeldung.svelte.ts';
	import AnmeldungenFehlen from '#lib/components/aktionen/AnmeldungenFehlen.svelte';
	import { aktionenLaden, serverAktionen } from '#lib/echt/aktionen.svelte.ts';
	import { geraet } from '#lib/testraum/art.ts';
	import { goto } from '$app/navigation';
	import AktionFormular from '#lib/components/aktionen/AktionFormular.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { darfAktionenPflegen } from '#lib/demo/aktionPflege.svelte.ts';
	import Icon from '#lib/components/Icon.svelte';
	import { resolve } from '$app/paths';
	import { listeMerken } from '#lib/listeMerken.ts';
	import AktionsBild from '#lib/components/AktionsBild.svelte';
	import AktionKarte from '#lib/components/aktionen/AktionKarte.svelte';
	import { design } from '#lib/darstellung/designs.svelte.ts';
	import Fortschritt from '#lib/components/Fortschritt.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { datumsAbriss, schlussText, zeitraumText } from '#lib/aktionDatum.ts';
	import { wortschatz } from '#lib/wortschatz.ts';
	import { statusText, type AnmeldeStatus, type AktionDetail } from '#lib/demo/aktionen.ts';
	import { alleAktionen } from '#lib/demo/aktionenJetzt.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { aktionStatus, angemeldetZahl } from '#lib/demo/aktionAnmeldungen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';

	const heute = demoStichtag(tagSchluessel(new Date()));
	let neuOffen = $state(false);

	// Familie und Jugend sehen in der Fußzeile den Stand der eigenen Kinder (Design-Runde D1).
	const angemeldetText = (aktion: AktionDetail): string =>
		demo.rolle === 'leitung' ? '' : anmeldeText(meineAnmeldungen(aktion.id));
	/** Echtes Konto ohne Verbindung: „keine Aktionen“ wäre falsch. */
	const nichtDa = $derived(geraet.echt && !serverAktionen());
	onMount(() => {
		if (geraet.echt) void aktionenLaden();
	});

	// Status als Icon + Farbe + Wort (Feedback „kompakt und optisch“).
	const STATUS_ICON: Record<AnmeldeStatus, 'circle-check' | 'triangle-alert' | 'clock' | 'lock'> = {
		offen: 'circle-check',
		'fast-voll': 'triangle-alert',
		warteliste: 'clock',
		geschlossen: 'lock'
	};

	/*
	 * Suche, Filter, Sortierung und Blättern (User 5.12.: „falls mal 1000
	 * Einträge werden“). Vergangene Aktionen stehen im Archiv, darauf weist
	 * unten eine leise Zeile hin.
	 */
	let suche = $state('');
	let filter = $state<AktionenFilter>('alle');
	let sortierung = $state<AktionenSortierung>('datum');
	let seite = $state(0);
	listeMerken(
		() => ({ suche, filter, sortierung, seite }),
		(s) => ({ suche, filter, sortierung, seite } = s)
	);
	const filterOptionen = $derived(
		(Object.keys(FILTER_TEXT) as AktionenFilter[]).filter(
			(f) => f !== 'angemeldet' || demo.rolle !== 'leitung'
		)
	);
	const aktuelle = $derived(alleAktionen().filter((a) => !aktionVorbei(a)));
	const treffer = $derived(
		aktionenFiltern(
			aktuelle,
			{ suche, filter, sortierung },
			{
				status: (a) => aktionStatus(a, heute),
				dabei: (a) => angemeldetText(a) !== ''
			}
		)
	);
	const gefiltert = $derived(suche.trim() !== '' || filter !== 'alle');
	const seiteJetzt = $derived(
		Math.min(seite, Math.max(0, Math.ceil(treffer.length / AKTIONEN_PRO_SEITE) - 1))
	);
	const sichtbar = $derived(
		treffer.slice(seiteJetzt * AKTIONEN_PRO_SEITE, (seiteJetzt + 1) * AKTIONEN_PRO_SEITE)
	);
	const vergangen = $derived(aktionArchiv().length);
	/*
	 * Plätze-Zeile, gleich in allen drei Kartenformen. Nach Anmeldeschluss
	 * (User 6.12.) das Ergebnis statt „frei“: „frei“ klänge, als könnte man
	 * sich noch anmelden.
	 */
	function plaetzeText(aktion: AktionDetail, status: AnmeldeStatus): string {
		const frei = Math.max(0, aktion.plaetze - angemeldetZahl(aktion));
		if (status === 'geschlossen')
			return frei === 0
				? `Ausgebucht · ${angemeldetZahl(aktion)} von ${aktion.plaetze}`
				: `${angemeldetZahl(aktion)} von ${aktion.plaetze} dabei`;
		if (frei === 0) return 'Ausgebucht';
		if (frei <= 5) return `Nur noch ${frei} ${frei === 1 ? 'Platz' : 'Plätze'} frei`;
		return `${frei} Plätze frei`;
	}
	// Kartenform aus den Einstellungen (User 6.12.): B „Eintrittskarte“ ist Standard.
	const form = $derived(design('aktionen'));

	function zuruecksetzen() {
		suche = '';
		filter = 'alle';
		seite = 0;
	}
</script>

<svelte:head><title>{wortschatz.aktionen.name} · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	archiv="aktionen"
	titel={wortschatz.aktionen.name}
	untertitel="Ausflüge, Sternsingen und Lager. Alles, wofür man sich anmelden kann."
>
	{#snippet aktionen()}
		{#if darfAktionenPflegen()}
			<Knopf variante="haupt" onclick={() => (neuOffen = true)}
				><Icon name="plus" groesse={18} /> Aktion anlegen</Knopf
			>
		{/if}
	{/snippet}
</SeitenKopf>
{#if darfAktionenPflegen()}
	<AktionFormular
		bind:offen={neuOffen}
		ongespeichert={(id) => goto(resolve('/aktionen/[id]', { id }))}
	/>
{/if}

<div class="werkzeuge">
	<FilterLade aktiv={filter !== filterOptionen[0] ? 1 : 0}>
		{#snippet kopf()}
			<label class="suche">
				<Icon name="search" groesse={18} />
				<span class="unsichtbar">Aktionen durchsuchen</span>
				<input
					type="search"
					placeholder="Aktion suchen …"
					bind:value={suche}
					oninput={() => (seite = 0)}
				/>
			</label>
		{/snippet}
		<div class="auswahl wahl">
			<span aria-hidden="true">Zeigen</span>
			<Klappwahl
				aria-label="Zeigen"
				wert={filter}
				an={filter !== filterOptionen[0]}
				optionen={filterOptionen.map((f) => ({ wert: f, text: FILTER_TEXT[f] }))}
				onwahl={(w) => {
					filter = w as typeof filter;
					seite = 0;
				}}
			/>
		</div>
		<div class="auswahl wahl">
			<span aria-hidden="true">Sortieren</span>
			<Klappwahl
				aria-label="Sortieren"
				wert={sortierung}
				icon="arrow-up-down"
				optionen={Object.entries(SORTIERUNG_TEXT).map(([id, text]) => ({ wert: id, text }))}
				onwahl={(w) => {
					sortierung = w as typeof sortierung;
					seite = 0;
				}}
			/>
		</div>
	</FilterLade>
</div>
{#if gefiltert && treffer.length}
	<p class="anzahl" role="status">
		{treffer.length} von {aktuelle.length}
		{aktuelle.length === 1 ? 'Aktion' : 'Aktionen'}
		<FilterZuruecksetzen onclick={zuruecksetzen} />
	</p>
{/if}

{#if nichtDa}<AnmeldungenFehlen />{/if}
{#if treffer.length === 0 && (gefiltert || !nichtDa)}
	<Leer
		bild="lichtung"
		titel={gefiltert ? 'Keine Aktion passt' : 'Gerade keine Aktionen'}
		text={gefiltert
			? 'Probier einen anderen Suchbegriff oder zeig alle Aktionen.'
			: darfAktionenPflegen()
				? 'Leg mit „Aktion anlegen“ die erste an.'
				: 'Sobald die Leitung etwas ausschreibt, steht es hier.'}
	>
		{#snippet aktion()}
			{#if gefiltert}
				<button type="button" class="leise-knopf" onclick={zuruecksetzen}>Alle zeigen</button>
			{/if}
		{/snippet}
	</Leer>
{/if}

<ul class="liste" class:hoch={form !== 'ticket'}>
	<!-- Archiv (28.11.): Vorbei steht unten im Archiv, nicht mehr in der Liste. -->
	{#each sichtbar as aktion (aktion.id)}
		{@const status = aktionStatus(aktion, heute)}
		{@const frei = Math.max(0, aktion.plaetze - angemeldetZahl(aktion))}
		{@const datum = datumsAbriss(aktion)}
		{@const dabei = angemeldetText(aktion)}
		<li class="platz">
			{#if form !== 'ticket'}
				<AktionKarte
					{aktion}
					{form}
					{status}
					statusIcon={STATUS_ICON[status]}
					{dabei}
					plaetzeText={plaetzeText(aktion, status)}
					knapp={status !== 'geschlossen' && frei > 0 && frei <= 5}
				/>
			{:else}
				<!--
				Aktionen-Karten B „Eintrittskarte“ (User 5.12., Entwurf A/B/C): Bild, Inhalt
				und ein Abriss mit Datum und Frist. Die Kerben sind echt ausgestanzt (mask).
				Schmal liegt der Abriss unten, ab 540 px Kartenbreite rechts.
			-->
				<a
					class="ticket theme-karte"
					class:beendet={status === 'geschlossen'}
					href={resolve('/aktionen/[id]', { id: aktion.id })}
				>
					<div class="bild"><AktionsBild motiv={aktion.motiv} /></div>
					<div class="inhalt">
						<span class="status {status}"
							><Icon name={STATUS_ICON[status]} groesse={16} />{statusText[status]}</span
						>
						<h2>{aktion.titel}</h2>
						{#if aktion.kurz}<p class="kurz">{aktion.kurz}</p>{/if}
						<ul class="fakten">
							<li><Icon name="map-pin" groesse={16} />{aktion.ort}</li>
							{#if aktion.fuer}<li><Icon name="users" groesse={16} />{aktion.fuer}</li>{/if}
						</ul>
						<div class="unten">
							{#if dabei}
								<span class="dabei"><Icon name="circle-check" groesse={16} />{dabei}</span>
							{/if}
							<!--
							Nach Anmeldeschluss (User 6.12.) das Ergebnis statt „frei“: „frei“
							klänge, als könnte man sich noch anmelden.
						-->
							<div class="plaetze" class:knapp={status !== 'geschlossen' && frei > 0 && frei <= 5}>
								<span class="frei">{plaetzeText(aktion, status)}</span>
								<Fortschritt angemeldet={angemeldetZahl(aktion)} plaetze={aktion.plaetze} />
							</div>
						</div>
					</div>
					<div class="abriss">
						<span class="datum" aria-label={zeitraumText(aktion)}>
							{#if datum.oben}<span class="klein" aria-hidden="true">{datum.oben}</span>{/if}
							<span class="gross" aria-hidden="true">{datum.gross}</span>
							{#if datum.unten}<span class="klein" aria-hidden="true">{datum.unten}</span>{/if}
						</span>
						<span class="frist"
							>{status === 'geschlossen' ? 'Anmeldung war bis' : 'Anmeldung bis'}
							<span class="ohne-umbruch">{schlussText(aktion)}</span></span
						>
					</div>
				</a>
			{/if}
		</li>
	{/each}
</ul>

{#if treffer.length > AKTIONEN_PRO_SEITE}
	<div class="blaettern">
		<Blaettern
			seite={seiteJetzt}
			proSeite={AKTIONEN_PRO_SEITE}
			gesamt={treffer.length}
			was="Aktionen"
			onseite={(s) => {
				seite = s;
				window.scrollTo({ top: 0 });
			}}
		/>
	</div>
{/if}

{#if vergangen > 0 && routeOffen('/archiv')}
	<p class="vergangen">
		<a href="{resolve('/archiv')}?bereich=aktionen"
			><Icon name="history" groesse={18} />Vergangene Aktionen im Archiv ({vergangen})<Icon
				name="chevron-right"
				groesse="1em"
			/></a
		>
	</p>
{/if}

<style>
	.werkzeuge {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--abstand-2) var(--abstand-3);
		margin-bottom: var(--abstand-3);
	}
	.suche {
		flex: 1 1 260px;
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text-leise);
	}
	.suche:focus-within {
		border-color: var(--akzent);
		outline: 2px solid color-mix(in srgb, var(--akzent) 25%, transparent);
	}
	.suche input {
		flex: 1;
		min-width: 0;
		min-height: 42px;
		border: 0;
		background: transparent;
		color: var(--text);
		font: inherit;
	}
	.suche input:focus {
		outline: none;
	}
	/* Beschriftung links neben dem Feld, wie bei Kalender und Spielesammlung. */
	.auswahl {
		flex: 0 1 auto;
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		font-size: var(--text-mittel);
		font-weight: 700;
		color: var(--text-leise);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.anzahl {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
		margin: 0 0 var(--abstand-3);
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.leise-knopf {
		min-height: 44px;
		padding: 0 var(--abstand-2);
		border: 0;
		background: none;
		color: var(--akzent);
		font: inherit;
		font-weight: 700;
		text-decoration: underline;
		text-underline-offset: 3px;
		cursor: pointer;
	}
	.blaettern {
		margin-top: var(--abstand-4);
	}
	.vergangen {
		margin: var(--abstand-4) 0 0;
	}
	.vergangen a {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		color: var(--text-leise);
		font-weight: 700;
		text-underline-offset: 3px;
	}
	.vergangen a:hover {
		color: var(--akzent);
	}
	.liste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-3);
	}
	@media (min-width: 760px) {
		.liste {
			grid-template-columns: repeat(auto-fill, minmax(min(100%, 520px), 1fr));
			gap: var(--abstand-4);
		}
		/* Bühne und Programmheft sind hoch: am PC drei, schmaler zwei Spalten. */
		.liste.hoch {
			grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
		}
	}
	.platz {
		container-type: inline-size;
	}
	.ticket {
		/* Höhe des Abrisses unten (schmal), daran hängen die Kerben. */
		--abriss-hoehe: 68px;
		--abriss-breite: 124px;
		--kerbe: 12px;
		height: 100%;
		display: flex;
		flex-direction: column;
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-blatt-b);
		color: var(--text);
		text-decoration: none;
		overflow: hidden;
		transition: border-color 0.15s ease;
		/* Kerben links und rechts an der Abrisslinie, echt ausgestanzt. */
		--kerben:
			radial-gradient(
				circle var(--kerbe) at 0 calc(100% - var(--abriss-hoehe)),
				#0000 calc(var(--kerbe) - 0.5px),
				#000 var(--kerbe)
			),
			radial-gradient(
				circle var(--kerbe) at 100% calc(100% - var(--abriss-hoehe)),
				#0000 calc(var(--kerbe) - 0.5px),
				#000 var(--kerbe)
			);
		-webkit-mask: var(--kerben);
		-webkit-mask-composite: source-in;
		mask: var(--kerben);
		mask-composite: intersect;
	}
	/* Karten ohne Schatten (Rework P1): Hover nur über die Randfarbe, keine Bewegung. */
	.ticket:hover {
		border-color: var(--akzent);
	}
	.ticket:focus-visible {
		outline: 3px solid var(--akzent);
		outline-offset: 2px;
	}
	.bild {
		height: 150px;
		overflow: hidden;
	}
	.bild :global(img) {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}
	.inhalt {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		padding: var(--abstand-3) var(--abstand-4);
	}
	.status {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}
	.status.offen {
		color: var(--erfolg);
	}
	.status.fast-voll {
		color: var(--hinweis-text);
	}
	.status.warteliste {
		color: var(--warnung);
	}
	.status.geschlossen {
		color: var(--text-leise);
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.1;
	}
	.kurz {
		margin: 0;
		color: var(--text-leise);
	}
	.fakten {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 2px var(--abstand-4);
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.fakten li {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
	}
	.fakten :global(svg) {
		flex: none;
		color: var(--zweit-akzent);
	}
	.unten {
		margin-top: auto;
		display: grid;
		gap: var(--abstand-2);
		padding-top: var(--abstand-1);
	}
	.dabei {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		font-size: var(--text-mittel);
		font-weight: 700;
		color: var(--erfolg);
	}
	.plaetze {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
	}
	.frei {
		font-size: var(--text-mittel);
		font-weight: 700;
	}
	.plaetze.knapp .frei {
		color: var(--hinweis-text);
	}
	/* Die Zeile „x von y vergeben“ steckt schon in „frei“; der Balken bleibt. */
	.plaetze :global(.text) {
		display: none;
	}
	/* Abriss: schmal eine Leiste unten (Datum links, Frist rechts). */
	.abriss {
		flex: none;
		height: var(--abriss-hoehe);
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-3);
		padding: 0 var(--abstand-4);
		border-top: 2px dashed color-mix(in srgb, var(--zweit-akzent) 35%, var(--flaeche));
		background: color-mix(in srgb, var(--farbe-ocker-hell) 45%, var(--flaeche));
	}
	.datum {
		flex: none;
		white-space: nowrap;
		display: flex;
		align-items: baseline;
		gap: var(--abstand-2);
	}
	.klein {
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.14em;
		color: var(--farbe-ocker-dunkel);
	}
	.gross {
		font-family: var(--schrift-anzeige);
		font-size: 26px;
		line-height: 1;
	}
	.ohne-umbruch {
		white-space: nowrap;
	}
	.frist {
		font-size: var(--text-klein);
		color: var(--text-leise);
		text-align: right;
	}
	/* Anmeldung vorbei: zurückgenommen, Bild halb entsättigt. */
	.beendet {
		background: color-mix(in srgb, var(--flaeche) 80%, var(--hintergrund));
	}
	.beendet .bild {
		filter: grayscale(0.55);
	}
	.beendet .abriss {
		background: color-mix(in srgb, var(--hintergrund) 70%, var(--flaeche));
	}

	/* Breit (Karte ≥ 540 px): quer, Abriss rechts, Kerben oben und unten. */
	@container (min-width: 540px) {
		.ticket {
			display: grid;
			grid-template-columns: 190px minmax(0, 1fr) var(--abriss-breite);
			--kerben:
				radial-gradient(
					circle var(--kerbe) at calc(100% - var(--abriss-breite)) 0,
					#0000 calc(var(--kerbe) - 0.5px),
					#000 var(--kerbe)
				),
				radial-gradient(
					circle var(--kerbe) at calc(100% - var(--abriss-breite)) 100%,
					#0000 calc(var(--kerbe) - 0.5px),
					#000 var(--kerbe)
				);
		}
		.bild {
			height: auto;
			min-height: 220px;
		}
		.abriss {
			height: auto;
			flex-direction: column;
			justify-content: center;
			gap: var(--abstand-3);
			padding: var(--abstand-3) var(--abstand-2);
			border-top: 0;
			border-left: 2px dashed color-mix(in srgb, var(--zweit-akzent) 35%, var(--flaeche));
			text-align: center;
		}
		.datum {
			flex-direction: column;
			align-items: center;
			gap: 4px;
		}
		.gross {
			font-size: 30px;
		}
		.frist {
			text-align: center;
			font-size: var(--text-etikett);
			line-height: 1.3;
		}
	}
</style>
