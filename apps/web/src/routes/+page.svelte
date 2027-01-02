<script lang="ts">
	import { resolve } from '$app/paths';
	import AufgabenZeile from '#lib/components/AufgabenZeile.svelte';
	import ErlebnisKarten from '#lib/components/ErlebnisKarten.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import KindAuswahl from '#lib/components/KindAuswahl.svelte';
	import KindMarke from '#lib/components/KindMarke.svelte';
	import Landschaft from '#lib/components/Landschaft.svelte';
	import Kulisse from '#lib/components/leitung/Kulisse.svelte';
	import DienstKarte from '#lib/components/minis/DienstKarte.svelte';
	import Adventkalender from '#lib/components/jahreskreis/Adventkalender.svelte';
	import ErsteSchritte from '#lib/components/jahreskreis/ErsteSchritte.svelte';
	import Jahresrueckblick from '#lib/components/jahreskreis/Jahresrueckblick.svelte';
	import Umfragen from '#lib/components/umfragen/Umfragen.svelte';
	import Schnellkacheln from '#lib/components/Schnellkacheln.svelte';
	import { schnellAn } from '#lib/darstellung/schnellzugriffe.svelte.ts';
	import { meineSchnellwege } from '#lib/demo/schnellwege.svelte.ts';
	import AlsNaechstes from '#lib/components/start/AlsNaechstes.svelte';
	import { design } from '#lib/darstellung/designs.svelte.ts';
	import { naechsterTermin, type Aufgabe } from '#lib/aufgaben.ts';
	import { alleAktionen } from '#lib/demo/aktionenJetzt.svelte.ts';
	import { startAufgaben } from '#lib/demo/aufgabenJetzt.svelte.ts';
	import {
		eigeneKinder,
		familie,
		istElternKonto,
		kinderFuerAnzeige,
		meineKinder,
		meineMiniIds,
		termineFuer
	} from '#lib/demo/familie.svelte.ts';
	import { gruppenMarke } from '#lib/demo/gruppenNamen.svelte.ts';
	import { meinKonto } from '#lib/demo/meinKonto.svelte.ts';
	import { naechsteDienstwoche, naechsterDienst, wochenZeitraum } from '#lib/demo/minis.ts';
	import { alleGottesdienste, jetztLokal } from '#lib/demo/minisAktionen.svelte.ts';
	import { meineNeuigkeiten } from '#lib/demo/neuigkeitenJetzt.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { aktionStatus } from '#lib/demo/aktionAnmeldungen.svelte.ts';
	import { demo, demoJetzt } from '#lib/demo/zustand.svelte.ts';
	import { minisBekannt } from '#lib/echt/minis.svelte.ts';
	import { formatDatumLang, formatTag, formatUhrzeit, mehrzahl } from '#lib/format.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { offeneVertretungen } from '#lib/leitung.ts';
	import { relativeZeit } from '#lib/meldungen.ts';
	import { dran as dranVon } from '#lib/minis/dran.ts';
	import { alben } from '#lib/galerie.svelte.ts';
	import { neuigkeitArtText, neuigkeitIcon } from '#lib/neuigkeiten.ts';
	import { erlebnisKarten, type ErlebnisId } from '#lib/startseite.ts';
	import { volljaehrigFuerEltern } from '#lib/verwaltung/hinweise.ts';

	/*
	 * Startseite für Eltern, Jugendliche und Mitglieder (Rework P6, Brief §6.1,
	 * Spez. §2): Begrüßung, nächstes Erlebnis, Aufgaben kompakt, Neuigkeiten,
	 * weitere Erlebnisse. Dahinter liegt die Landschaft über die ganze Seite
	 * (Brief §4.1). Jeder Text steht auf einer Fläche oder im Himmel, nie direkt
	 * auf Hügeln, Wiese oder Boden. Die Leitung hat den Leitungsraum (P7).
	 */
	const heute = demoStichtag(tagSchluessel(new Date()));
	const jetzt = demoJetzt();
	const jugend = $derived(demo.rolle === 'jugend');

	// Kinder, um die es gerade geht (Eltern: Filter der Kinder-Leiste).
	const kinder = $derived(eigeneKinder().filter((k) => !demo.kind || k.id === demo.kind));
	// Volle Kind-Objekte (volljährige Kinder, Paket 5b), gleicher Filter wie die Aufgaben.
	const vollKinder = $derived(meineKinder().filter((k) => !demo.kind || k.id === demo.kind));

	/*
	 * Nächstes Erlebnis: Eltern der nächste Termin der Kinder. Jugendliche und
	 * Mitglieder der nächste eigene Dienst, ohne Dienst der nächste eigene Termin.
	 */
	// P9a (E-P9a-5): Gottesdienste zählen hier nur, wenn eines der Kinder in dieser Woche dient.
	// Extra-Dienste (Begräbnis, Hochzeit) nur mit bestätigtem eigenem Kind (Nacht-Durchsicht 6.12.:
	// sonst stand ein Begräbnis als „Als Nächstes“ da, bei dem niemand aus der Familie dient).
	const termin = $derived(
		naechsterTermin(
			termineFuer(demo.termine, demo.rolle, demo.kind).filter(
				(t) => (!t.gottesdienst && !t.extra) || kinderFuerAnzeige(t, kinder).length > 0
			),
			heute
		)
	);
	const terminKinder = $derived(termin ? kinderFuerAnzeige(termin, kinder) : []);

	/*
	 * Wählbare Form von „Als Nächstes“ (Werkstatt, Entwurf 6.12.): „karte“ ist
	 * der Standard unten im Markup, die übrigen zeigt `AlsNaechstes`. Sie
	 * brauchen alle kommenden Termine, die die eigenen Kinder (bzw. einen
	 * selbst) betreffen oder für die ganze Pfarre sind.
	 */
	const form = $derived(design('startseite'));
	const kommende = $derived(
		termineFuer(demo.termine, demo.rolle, demo.kind)
			.filter((t) => t.start.slice(0, 10) >= heute)
			.filter((t) =>
				t.gottesdienst || t.extra
					? kinderFuerAnzeige(t, kinder).length > 0
					: t.gruppe === 'pfarre' || kinderFuerAnzeige(t, kinder).length > 0
			)
			.sort((a, b) => a.start.localeCompare(b.start))
	);
	// Jugendliche und Mitglieder: der nächste Gottesdienst der eigenen Dienstwoche (P9a).
	const minis = $derived(meineMiniIds());
	const dienst = $derived(
		jugend
			? naechsterDienst({
					wochen: demo.dienstwochen,
					gottesdienste: alleGottesdienste(),
					vertretungen: demo.vertretungen,
					miniIds: minis,
					jetzt: jetztLokal()
				})
			: undefined
	);
	// P9a (E-P9a-1): Eltern sehen statt „Zusagen“ die nächste Dienstwoche ihrer Minis.
	// Mit dem Kinder-Filter der Eltern nur die Minis unter den gezeigten Kindern.
	const gezeigteMinis = $derived(minis.filter((id) => kinder.some((k) => k.id === id)));
	const dienstwoche = $derived(
		naechsteDienstwoche(demo.dienstwochen, gezeigteMinis, alleGottesdienste(), jetztLokal())
	);
	// P9e: „Du bist dran“. Eltern immer, Jugendliche und Mitglieder nur, wenn die
	// Woche läuft oder geschafft ist (davor steht oben schon „Dein nächster Dienst“).
	const stand = $derived(
		dranVon({
			wochen: demo.dienstwochen,
			gottesdienste: alleGottesdienste(),
			vertretungen: demo.vertretungen,
			miniIds: gezeigteMinis,
			jetzt: jetztLokal()
		})
	);
	const standNamen = $derived(
		jugend || stand.zustand === 'keine'
			? []
			: kinder.filter((k) => stand.minis.includes(k.id)).map((k) => k.vorname)
	);
	const karteZeigen = $derived(
		minisBekannt() && (!jugend || stand.zustand === 'laeuft' || stand.zustand === 'geschafft')
	);
	const erlebnisStart = $derived(dienst?.gottesdienst.start ?? termin?.start);
	const monat = new Intl.DateTimeFormat('de-AT', { month: 'short' });
	const wochentag = new Intl.DateTimeFormat('de-AT', { weekday: 'short' });

	// Aufgaben: gemeinsame Quelle mit Leitungsraum und Glocke (Rework P5).
	/** Nur wenn die Aktion selbst heute ist: Auch eine Probe Wochen davor trägt ihre Kennung. */
	const heuteDran = (id?: string) =>
		alleAktionen().find(
			(a) => a.id === id && a.beginn.slice(0, 10) <= heute && heute <= a.ende.slice(0, 10)
		)?.id;
	const aufgaben = $derived<Aufgabe[]>(startAufgaben(heute, demo.kind));
	// Paket 5b Task 7: volljährige eigene Kinder ohne eigenes Konto, nur für Eltern-Konten.
	const volljaehrigeKinder = $derived(
		istElternKonto() ? vollKinder.filter((k) => volljaehrigFuerEltern(k, heute)) : []
	);

	// Neuigkeiten: der neueste Beitrag groß, der zweite klein (Brief §6.1).
	const neuigkeiten = $derived(meineNeuigkeiten(heute));
	const erste = $derived(neuigkeiten[0]);
	const zweite = $derived(neuigkeiten[1]);

	// Weitere Erlebnisse: Karten je Rolle, jede mit einer Zeile Live-Vorschau.
	const karten = $derived(erlebnisKarten(demo.rolle, minis.length > 0));
	const offeneAktionen = $derived(
		alleAktionen().filter((a) => aktionStatus(a, heute) !== 'geschlossen').length
	);
	// Wie auf der Minis-Seite: offene Vertretungen fremder Minis zu kommenden Gottesdiensten.
	const gesuche = $derived(
		offeneVertretungen(demo.vertretungen, alleGottesdienste(), jetztLokal()).filter(
			(v) => !minis.includes(v.von)
		).length
	);
	const neuesAlbum = $derived(neuigkeiten.find((n) => n.art === 'album'));
	const sichtbareAlben = $derived(alben()?.length ?? 0);
	const abzeichen = $derived(
		familie.kinder.reduce((summe, k) => summe + (demo.abzeichen[k.id]?.length ?? 0), 0)
	);
	const vorschau = $derived<Partial<Record<ErlebnisId, string>>>({
		aktivitaeten:
			offeneAktionen > 0
				? mehrzahl(offeneAktionen, 'Aktion', 'Aktionen') + ' mit offener Anmeldung'
				: 'Aktionen und Minis',
		minis:
			gesuche > 0
				? gesuche + (gesuche === 1 ? ' sucht' : ' suchen') + ' eine Vertretung'
				: dienstwoche
					? `Dienstwoche ${wochenZeitraum(dienstwoche.beginn)}`
					: 'Dienstwochen und wo Minis gebraucht werden',
		galerie: neuesAlbum
			? neuesAlbum.titel
			: sichtbareAlben > 0
				? mehrzahl(sichtbareAlben, 'Album', 'Alben')
				: 'Fotos von Aktionen',
		pass: mehrzahl(abzeichen, 'Abzeichen', 'Abzeichen') + ' gesammelt',
		spiele: mehrzahl(demo.spiele.length, 'Spiel', 'Spiele')
	});
</script>

<svelte:head><title>Start · Jungschar-Hub</title></svelte:head>

{#snippet kopf(mitKindern: boolean)}
	<header class="kopf">
		<span class="datum">{formatDatumLang(jetzt)}</span>
		<h1>Hallo, {meinKonto().name}</h1>
		<!-- Auf eigener Fläche, damit die Beschriftung auch vor den Hügeln lesbar bleibt. -->
		{#if mitKindern}<div class="kinder"><KindAuswahl /></div>{/if}
	</header>
{/snippet}

{#snippet volljaehrig()}
	<ul class="volljaehrig" aria-label="Hinweise zu deinen Kindern">
		{#each volljaehrigeKinder as kind (kind.id)}
			<li class="volljaehrig-karte">
				{kind.vorname} ist jetzt volljährig. Bitte melde dich bei der Jungschar-Leitung, damit
				{kind.vorname} ein eigenes Konto bekommt.
			</li>
		{/each}
	</ul>
{/snippet}

{#snippet kalenderblatt(start: string)}
	{@const d = new Date(start)}
	<span class="blatt" aria-hidden="true">
		<span class="blatt-monat">{monat.format(d).replace('.', '')}</span>
		<span class="blatt-tag">{d.getDate()}</span>
		<span class="blatt-wochentag">{wochentag.format(d).replace('.', '')}</span>
	</span>
{/snippet}

{#if demo.rolle === 'leitung'}
	<div class="leitung">
		{@render kopf(false)}
		<a class="weiter-leitung" href={resolve('/leitung')}>
			<span class="weiter-text">
				<strong>Zum Leitungsraum</strong>
				<span>Aufgaben, Gruppe und Termine</span>
			</span>
			<span class="pfeil" aria-hidden="true"><Icon name="chevron-right" groesse="1em" /></span>
		</a>
	</div>
	<Kulisse />
{:else}
	<div class="welt">
		<Landschaft />
		<div class="seite">
			{@render kopf(demo.rolle === 'eltern' && familie.kinder.length > 1)}

			<div class="erste"><ErsteSchritte /></div>
			<div class="raster form-{form}">
				{#if form !== 'karte'}
					<div class="naechstes-form">
						<AlsNaechstes
							{form}
							termine={kommende}
							kinderVon={(t) => kinderFuerAnzeige(t, kinder)}
							stand={karteZeigen && stand.zustand !== 'keine' ? stand : undefined}
							namen={standNamen}
							{aufgaben}
							{kinder}
							{heute}
							leer={jugend && minis.length ? 'Gerade kein Dienst geplant' : 'Gerade nichts geplant'}
						/>
						{#if volljaehrigeKinder.length}{@render volljaehrig()}{/if}
					</div>
				{:else}
					<section class="naechstes theme-karte" aria-labelledby="naechstes-titel">
						{#if erlebnisStart}{@render kalenderblatt(erlebnisStart)}{/if}
						<div class="naechstes-text">
							{#if dienst}
								<span class="naechstes-meta" id="naechstes-titel"
									>Dein nächster Dienst · {formatTag(dienst.gottesdienst.start)} · {formatUhrzeit(
										dienst.gottesdienst.start
									)}</span
								>
								<h2>{dienst.gottesdienst.titel}</h2>
								<p>
									{dienst.gottesdienst.ort} · {dienst.gottesdienst.hinweis ??
										'20 Minuten vorher in der Sakristei'}
								</p>
							{:else if termin}
								<span class="naechstes-meta" id="naechstes-titel"
									>Als Nächstes · {formatTag(termin.start)} · {formatUhrzeit(termin.start)}</span
								>
								<h2>{termin.titel}</h2>
								<p class="ort-hinweis">
									{[termin.ort, termin.hinweis].filter(Boolean).join(' · ')}
								</p>
								{#if terminKinder.length}
									<span class="fuer">
										{#each terminKinder as kind (kind.id)}<KindMarke {kind} groesse={20} />{/each}
										<span
											>{terminKinder.map((k) => k.vorname).join(', ')} · {gruppenMarke(
												termin.gruppe
											)}</span
										>
									</span>
								{/if}
							{:else}
								<span class="naechstes-meta" id="naechstes-titel">Als Nächstes</span>
								<h2>
									{jugend && minis.length ? 'Gerade kein Dienst geplant' : 'Gerade nichts geplant'}
								</h2>
							{/if}
							{#if dienst}
								<a class="naechstes-link" href={resolve('/minis')}
									>Zu den Dienstwochen <Icon name="chevron-right" groesse="1em" /></a
								>
							{:else}
								{@const heuteAktion = heuteDran(termin?.aktionId)}
								{#if heuteAktion}
									<a class="naechstes-link" href={resolve('/aktionen/[id]', { id: heuteAktion })}
										>Was heute dran ist <Icon name="chevron-right" groesse="1em" /></a
									>
								{:else}
									<a class="naechstes-link" href={resolve('/kalender')}
										>Im Kalender ansehen <Icon name="chevron-right" groesse="1em" /></a
									>
								{/if}
							{/if}
						</div>
					</section>

					<div class="daneben">
						{#if karteZeigen}
							<DienstKarte dran={stand} namen={standNamen} {heute} href={resolve('/minis')} />
						{/if}
						<section aria-labelledby="aufgaben-titel">
							<h2 class="vorlesen" id="aufgaben-titel">Aufgaben</h2>
							<AufgabenZeile {aufgaben} {kinder} />
						</section>

						{#if volljaehrigeKinder.length}{@render volljaehrig()}{/if}
					</div>
				{/if}

				{#if schnellAn()}
					<nav class="schnell" aria-label="Schnellzugriffe">
						<Schnellkacheln wege={meineSchnellwege('familie')} />
					</nav>
				{/if}

				<div class="gerade">
					<Umfragen nurOffene />
					<Adventkalender />
					<Jahresrueckblick ort="start" />
				</div>
				<section class="neuigkeiten" aria-labelledby="neuigkeiten-titel">
					<h2 class="etikett" id="neuigkeiten-titel">
						<Icon name="sparkles" groesse={14} /> Neuigkeiten
					</h2>
					{#if erste}
						<div class="beitraege theme-karte">
							<a class="beitrag gross" href={resolve(erste.pfad as '/')}>
								<span class="art {erste.art}" aria-hidden="true"
									><Icon name={neuigkeitIcon[erste.art]} groesse={24} /></span
								>
								<span class="beitrag-text">
									<span class="meta"
										>{neuigkeitArtText[erste.art]} · {relativeZeit(erste.zeit, jetzt)}</span
									>
									<strong>{erste.titel}</strong>
									<span>{erste.unter}</span>
								</span>
								<span class="pfeil" aria-hidden="true"
									><Icon name="chevron-right" groesse={20} /></span
								>
							</a>
							{#if zweite}
								<a class="beitrag" href={resolve(zweite.pfad as '/')}>
									<span class="art klein {zweite.art}" aria-hidden="true"
										><Icon name={neuigkeitIcon[zweite.art]} groesse={18} /></span
									>
									<span class="beitrag-text">
										<strong>{zweite.titel}</strong>
										<span>{neuigkeitArtText[zweite.art]} · {relativeZeit(zweite.zeit, jetzt)}</span>
									</span>
									<span class="pfeil" aria-hidden="true"
										><Icon name="chevron-right" groesse={18} /></span
									>
								</a>
							{/if}
						</div>
						<a class="alle" href={resolve('/neuigkeiten')}
							>Alle Neuigkeiten <Icon name="chevron-right" groesse="1em" /></a
						>
					{:else}
						<p class="still">Gerade gibt es nichts Neues.</p>
					{/if}
				</section>

				{#if karten.length}
					<section class="erlebnisse" aria-labelledby="erlebnisse-titel">
						<h2 class="etikett" id="erlebnisse-titel">
							<Icon name="entdecken" groesse={14} /> Weitere Erlebnisse
						</h2>
						<ErlebnisKarten {karten} {vorschau} />
					</section>
				{/if}
			</div>
		</div>
	</div>
{/if}

<style>
	/*
	 * Die Welt füllt den ganzen Inhaltsbereich (der Rahmen nimmt dafür Abstand
	 * und Höchstbreite zurück, siehe `AppRahmen`). Der Inhalt liegt über der
	 * Landschaft; unten bleibt der Lagerplatz frei.
	 */
	.welt {
		position: relative;
		isolation: isolate;
	}
	.seite {
		position: relative;
		z-index: 1;
		box-sizing: border-box;
		width: 100%;
		max-width: 1440px;
		margin: 0 auto;
		padding: var(--abstand-4) var(--abstand-4) 300px;
	}
	.leitung {
		max-width: 760px;
	}
	/* Lange Hinweise brechen um, eigene Zeilenumbrüche bleiben (wie in der Terminzeile). */
	.ort-hinweis {
		overflow-wrap: anywhere;
		white-space: pre-line;
	}

	/* Begrüßung: frei im Himmel, darunter Luft für Hügel und Waldrand. */
	.kopf {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		padding-bottom: var(--abstand-3);
	}
	.welt .kopf {
		min-height: 208px;
	}
	.datum {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	/*
	 * Auf dem Himmel der Landschaft (5.12.): tagsüber dunkle Schrift auch fürs
	 * Datum (der blaue Himmel trägt leise Schrift nicht), abends und nachts hell.
	 */
	.welt .datum {
		color: var(--text);
	}
	:global(:root[data-tageszeit='abend']) .welt .kopf,
	:global(:root[data-tageszeit='nacht']) .welt .kopf {
		color: #fbf8f1;
	}
	/* Nachts steht der Mond manchmal hinter dem Gruß (Sichtung 8.12.): leiser Schatten hält ihn lesbar. */
	:global(:root[data-tageszeit='nacht']) .welt .kopf {
		text-shadow:
			0 1px 2px rgb(8 16 32 / 0.6),
			0 0 16px rgb(8 16 32 / 0.5);
	}
	:global(:root[data-tageszeit='abend']) .welt .kopf {
		text-shadow:
			0 1px 2px rgb(38 30 66 / 0.45),
			0 0 14px rgb(38 30 66 / 0.35);
	}
	/* Die Auswahl hat eine eigene Fläche, dort würde der Schatten schmieren. */
	:global(:root[data-tageszeit='abend']) .welt .kopf .kinder,
	:global(:root[data-tageszeit='nacht']) .welt .kopf .kinder {
		text-shadow: none;
	}
	:global(:root[data-tageszeit='abend']) .welt .datum,
	:global(:root[data-tageszeit='nacht']) .welt .datum {
		color: #e7ecf3;
	}
	h1 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: clamp(32px, 6vw, 44px);
		line-height: 1.1;
	}
	.kinder {
		align-self: flex-start;
		max-width: 100%;
		margin-top: var(--abstand-2);
		padding: var(--abstand-1) var(--abstand-1) var(--abstand-1) var(--abstand-4);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
	}

	.raster {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--abstand-4);
	}
	.naechstes-form {
		display: grid;
		gap: var(--abstand-3);
		align-content: start;
	}
	.daneben {
		display: grid;
		gap: var(--abstand-3);
		align-content: start;
	}

	/* Nächstes Erlebnis: die eine farbige Karte der Seite, mit Kalenderblatt. */
	.naechstes {
		display: flex;
		align-items: flex-start;
		gap: var(--abstand-4);
		padding: var(--abstand-4);
		border-radius: var(--radius-blatt-a);
		background: linear-gradient(160deg, var(--akzent), var(--navigation) 140%);
		color: var(--akzent-text);
		box-shadow: var(--schatten-schwebend);
	}
	/* Dunkel (Runde 7.12.): tiefe, satte Akzentfläche statt grellem Pastell, helle Schrift. */
	:global(:root[data-modus='dunkel']) .naechstes {
		--akzent: var(--akzent-tief);
		--akzent-text: var(--text);
		--akzent-hell: var(--akzent-dunkel);
	}
	.blatt {
		flex-shrink: 0;
		width: 64px;
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: var(--abstand-2) 0;
		border-radius: var(--radius-mittel);
		background: rgba(255, 255, 255, 0.14);
		line-height: 1.1;
	}
	.blatt-monat,
	.blatt-wochentag {
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--akzent-hell);
	}
	.blatt-tag {
		font-family: var(--schrift-anzeige);
		font-size: 34px;
		font-variant-numeric: tabular-nums;
	}
	.naechstes-text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
	}
	.naechstes-meta {
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--akzent-hell);
	}
	.naechstes h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 26px;
		line-height: 1.15;
		overflow-wrap: anywhere;
	}
	.naechstes p {
		margin: 0;
		color: var(--akzent-hell);
	}
	.fuer {
		align-self: flex-start;
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		margin-top: var(--abstand-2);
		padding: var(--abstand-1) var(--abstand-3) var(--abstand-1) var(--abstand-1);
		border-radius: var(--radius-pille);
		background: rgba(255, 255, 255, 0.16);
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.naechstes-link {
		align-self: flex-start;
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		min-height: 44px;
		margin: var(--abstand-1) 0 calc(-1 * var(--abstand-2));
		color: var(--akzent-text);
		font-weight: 700;
		text-decoration: none;
	}
	.naechstes-link:hover {
		text-decoration: underline;
	}
	.naechstes-link:focus-visible {
		outline: 2px solid var(--akzent-text);
		outline-offset: 2px;
		border-radius: var(--radius-klein);
	}

	.volljaehrig {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-2);
	}
	.volljaehrig-karte {
		padding: var(--abstand-3) var(--abstand-4);
		border-radius: var(--radius-mittel);
		background: var(--akzent-hell);
		color: var(--text-stark);
		font-size: var(--text-lesen);
		line-height: 1.5;
	}

	/* Abschnittstitel als kleines Etikett auf Fläche, lesbar an jeder Stelle der Landschaft. */
	.etikett {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		margin: 0;
		padding: 6px var(--abstand-3);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--text-stark);
	}

	/* Neuigkeiten: eine Fläche, der neueste Beitrag groß, der zweite schmal. */
	/* Was es nur manchmal gibt: Umfrage, Adventkalender, Jahresrückblick, Erste Schritte. */
	.gerade {
		display: grid;
		gap: var(--abstand-3);
	}
	.gerade:empty {
		display: none;
	}
	.erste:not(:empty) {
		max-width: 640px;
		margin-bottom: var(--abstand-4);
	}
	.neuigkeiten,
	.erlebnisse {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--abstand-2);
		margin-top: var(--abstand-3);
	}
	.beitraege {
		align-self: stretch;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
		overflow: hidden;
	}
	.beitrag {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 60px;
		padding: var(--abstand-3) var(--abstand-4);
		color: var(--text);
		text-decoration: none;
		transition: background-color 0.15s;
	}
	.beitrag + .beitrag {
		border-top: 1px solid var(--farbe-linie);
	}
	.beitrag.gross {
		padding: var(--abstand-4);
	}
	.beitrag:hover,
	.beitrag:focus-visible {
		background: var(--flaeche-zart);
	}
	.beitrag:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: -3px;
	}
	.art {
		width: 56px;
		height: 56px;
		flex-shrink: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: var(--radius-mittel);
		background: var(--akzent-hell);
		color: var(--text-stark);
	}
	.art.klein {
		width: 36px;
		height: 36px;
		border-radius: var(--radius-klein);
	}
	.art.aktion {
		background: var(--zweit-flaeche);
		color: var(--zweit-text);
	}
	.art.album {
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
	}
	.beitrag-text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
		overflow-wrap: anywhere;
	}
	.beitrag-text span {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.beitrag.gross strong {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.2;
	}
	.pfeil {
		flex-shrink: 0;
		display: flex;
		color: var(--akzent);
	}
	.alle {
		align-self: flex-end;
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--akzent);
		font-weight: 700;
		text-decoration: none;
	}
	.alle:hover {
		background: var(--akzent-hell);
	}
	.still {
		align-self: stretch;
		margin: 0;
		padding: var(--abstand-4);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text-leise);
	}
	.erlebnisse > :global(ul) {
		align-self: stretch;
	}

	.vorlesen {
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

	.weiter-leitung {
		display: flex;
		align-items: center;
		justify-content: space-between;
		min-height: 64px;
		padding: var(--abstand-4) var(--abstand-5);
		border-radius: var(--radius-mittel);
		background: var(--navigation);
		color: var(--auf-navigation);
		text-decoration: none;
	}
	.weiter-text {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.weiter-text strong {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	.weiter-text span {
		font-size: var(--text-klein);
		color: var(--navigation-leise);
	}
	.weiter-leitung .pfeil {
		color: var(--hinweis);
		font-size: var(--text-h2);
	}

	/* Beim ersten Anzeigen blenden die Abschnitte nacheinander ein, ohne Bewegung. */
	@media (prefers-reduced-motion: no-preference) {
		.raster > * {
			animation: einblenden 0.28s ease-out both;
		}
		.raster > :nth-child(2) {
			animation-delay: 60ms;
		}
		.raster > :nth-child(3) {
			animation-delay: 120ms;
		}
		.raster > :nth-child(4) {
			animation-delay: 180ms;
		}
	}
	@keyframes einblenden {
		from {
			opacity: 0;
		}
	}

	@media (min-width: 720px) {
		.naechstes {
			padding: var(--abstand-5);
		}
		.naechstes h2 {
			font-size: 30px;
		}
	}
	@media (min-width: 960px) {
		.seite {
			padding: var(--abstand-5) 40px 340px;
		}
		.welt .kopf {
			min-height: 250px;
		}
		.raster {
			grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
			gap: var(--abstand-4) var(--abstand-5);
		}
		.schnell,
		.gerade,
		.neuigkeiten,
		.erlebnisse {
			grid-column: 1 / -1;
		}
		.naechstes-form {
			grid-column: 1 / -1;
		}
		/* Fahrplan: die Neuigkeiten rücken nach oben daneben. */
		.form-fahrplan .naechstes-form {
			grid-column: auto;
		}
		.form-fahrplan .neuigkeiten {
			grid-column: auto;
			margin-top: 0;
		}
		.blatt {
			width: 76px;
			padding: var(--abstand-3) 0;
		}
		.blatt-tag {
			font-size: 40px;
		}
	}
	/* Abreißkalender: steht ruhig da (User 13.12.: das Umklappen wirkte komisch). */
	.blatt {
		position: relative;
	}
</style>
