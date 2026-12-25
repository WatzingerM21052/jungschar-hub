<script lang="ts">
	import type { RueckArt } from '#lib/rueckmeldung.ts';
	import { asset, resolve } from '$app/paths';
	import { szeneBild, vignetteBild, vignetten } from '#lib/bilder.ts';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Buehne from '#lib/components/Buehne.svelte';
	import Datumsmarke from '#lib/components/Datumsmarke.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import Namensmarke from '#lib/components/Namensmarke.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import StatusChip from '#lib/components/StatusChip.svelte';
	import Zeile from '#lib/components/Zeile.svelte';
	import { zeitAm, zeitFarbe, zeitName } from '#lib/minis/kirchenjahr.ts';

	/*
	 * Musterseite (D1, Spez. §4): alle neuen Bausteine in ihren Zuständen, mit
	 * Fantasiedaten. Nirgends verlinkt, `noindex`, ohne Anmeldung erreichbar
	 * (wie die Rechtstexte, `lib/demo/freieSeiten.ts`). Sie dient der Sichtung
	 * bei 390 und 1440 px und als Nachschlagewerk für D3 bis D6.
	 *
	 * D2 (Spez. §5): Abschnitte „Vignetten“ und „Szene“; die Bühnen zeigen
	 * jetzt Vignetten (Zelt bei „Lager 2027“).
	 *
	 * D3 (Designbild §9.2): „Du bist dran“ zeigt die Lage selbst (markierter
	 * Kalender) und trägt ein Icon in der Überzeile. Das Raster „Vignetten“
	 * zeigt auch die drei Kalender (dran, erledigt, leer).
	 */

	/** Tage mit ihrer Zeit im Kirchenjahr: Farbe und Name aus `kirchenjahr.ts`. */
	const tage = ['2026-11-22', '2026-12-06', '2026-12-27', '2027-05-16'].map((datum) => {
		const zeit = zeitAm(datum);
		return { datum, ton: zeitFarbe[zeit], name: zeitName[zeit] };
	});
	const zeitraeume = [
		{ von: '2026-12-13', bis: '2026-12-19' },
		{ von: '2026-11-29', bis: '2026-12-05' },
		{ von: '2027-01-03', bis: '2027-01-09' }
	].map((z) => {
		const zeit = zeitAm(z.von);
		return { ...z, ton: zeitFarbe[zeit], name: zeitName[zeit] };
	});

	const namen = [
		{ vorname: 'Emil', farbe: 'var(--farbe-kind-1)' },
		{ vorname: 'Ida', farbe: 'var(--farbe-kind-2)' },
		{ vorname: 'Mila', farbe: 'var(--farbe-kind-3)' },
		{ vorname: 'Paul' }
	];

	let dialogOffen = $state(false);
	let angetippt = $state(0);
	let zugesagt = $state(false);

	const MUSTER_RUECK: {
		art: RueckArt;
		knopf: string;
		wofuer: string;
		variante: 'haupt' | 'neben' | 'gefahr';
	}[] = [
		{ art: 'speichern', knopf: 'Speichern', wofuer: 'Speichern, Ändern', variante: 'haupt' },
		{ art: 'senden', knopf: 'Antrag senden', wofuer: 'An eine Stelle senden', variante: 'haupt' },
		{
			art: 'verteilen',
			knopf: 'Info schicken',
			wofuer: 'An viele, veröffentlichen',
			variante: 'haupt'
		},
		{ art: 'erinnern', knopf: 'Erinnern', wofuer: 'Erinnern, Nachfragen', variante: 'neben' },
		{ art: 'aufnehmen', knopf: 'Aufnehmen', wofuer: 'Jemand kommt dazu', variante: 'haupt' },
		{ art: 'tauschen', knopf: 'Übernehmen', wofuer: 'Vertretung übernehmen', variante: 'haupt' },
		{ art: 'verschieben', knopf: 'Verschieben', wofuer: 'Woche, Team wechseln', variante: 'haupt' },
		{
			art: 'kalender',
			knopf: 'In meinen Kalender',
			wofuer: 'Eintragen, Kalender',
			variante: 'neben'
		},
		{ art: 'herunterladen', knopf: 'Herunterladen', wofuer: 'Datei holen', variante: 'neben' },
		{
			art: 'wiederherstellen',
			knopf: 'Wiederherstellen',
			wofuer: 'Aus dem Papierkorb',
			variante: 'neben'
		},
		{
			art: 'einwilligen',
			knopf: 'Einwilligen',
			wofuer: 'Einwilligen, Zustimmen',
			variante: 'haupt'
		},
		{
			art: 'erzeugen',
			knopf: 'Code erstellen',
			wofuer: 'Code oder Link erstellen',
			variante: 'neben'
		},
		{ art: 'feiern', knopf: 'Abzeichen vergeben', wofuer: 'Große Momente', variante: 'haupt' },
		{ art: 'loeschen', knopf: 'Löschen', wofuer: 'Wirklich löschen', variante: 'gefahr' },
		{ art: 'absagen', knopf: 'Absagen', wofuer: 'Absagen, Abmelden', variante: 'gefahr' },
		{ art: 'ablehnen', knopf: 'Ablehnen', wofuer: 'Ablehnen, Widersprechen', variante: 'neben' },
		{
			art: 'zurueckziehen',
			knopf: 'Zurückziehen',
			wofuer: 'Zurückziehen, Widerrufen',
			variante: 'neben'
		},
		{
			art: 'verlassen',
			knopf: 'Aus der Gruppe nehmen',
			wofuer: 'Rolle nehmen, verabschieden',
			variante: 'neben'
		},
		{ art: 'zusagen', knopf: 'Kommt', wofuer: 'Ich komme, ich kann', variante: 'haupt' },
		{ art: 'passt', knopf: 'Passt', wofuer: 'Passt, alles aktuell', variante: 'haupt' },
		{ art: 'abhaken', knopf: 'Erledigt', wofuer: 'Aufgabe erledigt', variante: 'haupt' },
		{ art: 'gelesen', knopf: 'Verstanden', wofuer: 'Zur Kenntnis genommen', variante: 'neben' },
		{ art: 'anwesenheit', knopf: 'Speichern', wofuer: 'Wer war da', variante: 'haupt' },
		{ art: 'hochladen', knopf: 'Hochladen', wofuer: 'Erklärung hochladen', variante: 'haupt' },
		{ art: 'foto', knopf: 'Übernehmen', wofuer: 'Fotos erlauben', variante: 'haupt' },
		{ art: 'oeffentlich', knopf: 'Ja, öffentlich', wofuer: 'Für alle sichtbar', variante: 'haupt' },
		{ art: 'gruenden', knopf: 'Anlegen', wofuer: 'Gruppe anlegen', variante: 'haupt' },
		{ art: 'schluessel', knopf: 'Zuweisen', wofuer: 'Zuweisen, weitergeben', variante: 'haupt' },
		{ art: 'entsperren', knopf: 'Sperre aufheben', wofuer: 'Sperre aufheben', variante: 'neben' },
		{ art: 'sperren', knopf: 'Speichern', wofuer: 'Rechte einschränken', variante: 'haupt' },
		{
			art: 'plan',
			knopf: 'Vorschlag erstellen',
			wofuer: 'Plan, Woche übernehmen',
			variante: 'haupt'
		},
		{ art: 'abschliessen', knopf: 'Beenden', wofuer: 'Abfrage beenden', variante: 'haupt' },
		{ art: 'bewahren', knopf: 'Doch behalten', wofuer: 'Löschung abwenden', variante: 'neben' },
		{ art: 'abholen', knopf: 'Hinzufügen', wofuer: 'Wer darf abholen', variante: 'haupt' },
		{ art: 'karte', knopf: 'Speichern', wofuer: 'Stammdaten, Notfallkarte', variante: 'haupt' },
		{ art: 'verbinden', knopf: 'Verbinden', wofuer: 'Geschwister verbinden', variante: 'haupt' },
		{ art: 'gewand', knopf: 'Speichern', wofuer: 'Gewandgröße', variante: 'haupt' },
		{ art: 'fundstueck', knopf: 'Das gehört uns!', wofuer: 'Fundbüro', variante: 'neben' },
		{
			art: 'kopieren',
			knopf: 'Link kopieren',
			wofuer: 'Einladungslink, Gruppen-Code',
			variante: 'neben'
		},
		{ art: 'daheim', knopf: 'Kommt nicht', wofuer: 'Kommt nicht', variante: 'neben' }
	];
</script>

<svelte:head>
	<title>Muster · Jungschar-Hub</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<SeitenKopf
	ueber="Muster"
	titel="Bausteine"
	untertitel="Alle Bausteine aus D1 und die Grafikserie aus D2 mit Fantasiedaten, zum Nachschlagen."
/>

<div class="stapel-abschnitte">
	<section class="abschnitt" aria-labelledby="m-buehne">
		<h2 id="m-buehne">Bühne</h2>
		<div class="raster">
			<Buehne
				ueber="Du bist dran"
				ueberIcon="calendar-clock"
				titel="22.–28. November"
				text="in 6 Tagen · mit Hannah und Jonas"
				bild={vignetteBild('kalender-dran')}
			>
				<div class="weisse-zeile">
					<Zeile titel="Christkönig" text="9:30 · Pfarrkirche · 15 Min. vorher da sein">
						{#snippet vorne()}<Datumsmarke datum={tage[0].datum} ton={tage[0].ton} />{/snippet}
					</Zeile>
				</div>
				{#snippet aktionen()}
					<Knopf variante="neben" onclick={() => (dialogOffen = true)}>Ich kann nicht</Knopf>
					<Knopf variante="haupt">In meinen Kalender</Knopf>
				{/snippet}
			</Buehne>
			<Buehne
				ueber="Als Nächstes"
				titel="Gruppenstunde Füchse"
				text="Freitag, 16:00 · Pfarrheim"
				ueberschrift="h3"
			/>
			<Buehne
				titel="Lager 2027"
				text="Anmeldung bis 15. März"
				bild={vignetteBild('zelt')}
				bildGroesse="klein"
				ueberschrift="h3"
			/>
		</div>
	</section>

	<section class="abschnitt" aria-labelledby="m-datum">
		<h2 id="m-datum">Datumsmarken</h2>
		<div class="raster">
			<div class="karte stapel-zeile">
				<h3>Ein Tag</h3>
				<ul class="marken">
					<li><Datumsmarke datum="2026-11-20" /><span>Neutral · Gruppenstunde</span></li>
					{#each tage as t (t.datum)}
						<li><Datumsmarke datum={t.datum} ton={t.ton} /><span>{t.name}</span></li>
					{/each}
				</ul>
			</div>
			<div class="karte stapel-zeile">
				<h3>Zeitraum</h3>
				<ul class="marken">
					{#each zeitraeume as z (z.von)}
						<li><Datumsmarke von={z.von} bis={z.bis} ton={z.ton} /><span>{z.name}</span></li>
					{/each}
					<li>
						<Datumsmarke von="2026-10-26" bis="2026-11-01" /><span
							>Neutral · über den Monatswechsel</span
						>
					</li>
				</ul>
			</div>
		</div>
	</section>

	<section class="abschnitt" aria-labelledby="m-namen">
		<h2 id="m-namen">Namensmarken</h2>
		<div class="karte stapel-karte">
			<div class="namen">
				{#each namen as n (n.vorname)}<Namensmarke {...n} />{/each}
			</div>
			<div class="namen">
				{#each namen as n (n.vorname)}<Namensmarke {...n} mitName={false} groesse={36} />{/each}
			</div>
		</div>
	</section>

	<section class="abschnitt" aria-labelledby="m-zeilen">
		<h2 id="m-zeilen">Zeilen</h2>
		<div class="karte zeilen">
			<Zeile titel="3. Adventwoche" text="2 Gottesdienste · Link" href={resolve('/kalender')}>
				{#snippet vorne()}<Datumsmarke von="2026-12-13" bis="2026-12-19" ton="violett" />{/snippet}
			</Zeile>
			<Zeile
				titel="Meine Abwesenheiten"
				text={angetippt ? `Knopf, angetippt: ${angetippt}` : 'Knopf'}
				onclick={() => angetippt++}
			>
				{#snippet vorne()}<span class="kachel"><Icon name="calendar" groesse={20} /></span
					>{/snippet}
			</Zeile>
			<Zeile titel="Sommerlager" text="Mit Knöpfen hinten, ohne Pfeil">
				{#snippet vorne()}<Namensmarke
						vorname="Ida"
						farbe="var(--farbe-kind-2)"
						mitName={false}
					/>{/snippet}
				{#snippet hinten()}
					{#if zugesagt}
						<StatusChip status="offen" />
					{:else}
						<ErfolgKnopf
							art="zusagen"
							ansage="Zugesagt"
							variante="haupt"
							onaktion={() => (zugesagt = true)}>Zusagen</ErfolgKnopf
						>
					{/if}
				{/snippet}
			</Zeile>
			<Zeile titel="Pfarrheim" text="Nur Text, nicht klickbar">
				{#snippet vorne()}<span class="kachel"><Icon name="start" groesse={20} /></span>{/snippet}
			</Zeile>
		</div>
	</section>

	<section class="abschnitt" aria-labelledby="m-leer">
		<h2 id="m-leer">Leerzustand</h2>
		<div class="raster">
			<Leer
				titel="Gerade keine Dienstwoche"
				text="Sobald der neue Plan da ist, steht deine nächste Woche hier."
			>
				{#snippet aktion()}<a href={resolve('/minis')}>Zum Plan</a>{/snippet}
			</Leer>
			<Leer titel="Noch keine Fotos" text="Hier erscheinen die Alben der Gruppe." bild="lichtung" />
		</div>
	</section>

	<section class="abschnitt" aria-labelledby="m-vignetten">
		<h2 id="m-vignetten">Vignetten</h2>
		<ul class="vignetten">
			{#each vignetten as name (name)}
				<li>
					<img src={asset(vignetteBild(name))} alt="" width="160" height="160" />
					<code>{name}</code>
				</li>
			{/each}
		</ul>
	</section>

	<section class="abschnitt" aria-labelledby="m-szene">
		<h2 id="m-szene">Szene</h2>
		<div class="stapel-karte">
			<figure class="szene">
				<img class="breit" src={asset(szeneBild('kirchweg'))} alt="" width="1312" height="300" />
				<figcaption class="leise">Kirchweg · 1312 x 300 px</figcaption>
			</figure>
			<figure class="szene">
				<img
					class="schmal"
					src={asset(szeneBild('kirchweg-schmal'))}
					alt=""
					width="390"
					height="96"
				/>
				<figcaption class="leise">Kirchweg schmal · 390 x 96 px, fürs Handy</figcaption>
			</figure>
		</div>
	</section>

	<section class="abschnitt" aria-labelledby="m-hinweis">
		<h2 id="m-hinweis">Hinweise</h2>
		<div class="stapel-zeile">
			<InfoBox art="auskunft">Eine Vertretung gilt erst, wenn die Leitung sie bestätigt.</InfoBox>
			<InfoBox art="fehlt">Am 6. Dez. fehlt noch ein Mini.</InfoBox>
			<InfoBox art="dringend" titel="Dafür wird Ersatz gesucht">So., 27. Dez. · 9:30</InfoBox>
		</div>
	</section>

	<section class="abschnitt" aria-labelledby="m-dialog">
		<h2 id="m-dialog">Bestätigungsdialog</h2>
		<div>
			<Knopf variante="neben" onclick={() => (dialogOffen = true)}>Dialog öffnen</Knopf>
		</div>
	</section>

	<!-- Haken app-weit (28.11.): je Handlung eine eigene, ruhige Rückmeldung. -->
	<section class="abschnitt" aria-labelledby="m-rueckmeldung">
		<h2 id="m-rueckmeldung">Rückmeldung am Knopf</h2>
		<p class="leise">
			Jede Rückmeldung zeigt, was der Knopf tut. Kleine Handgriffe in Listen (Zeile entfernen,
			Rückgängig, Zurücksetzen) haben keine.
		</p>
		<div class="rueckmeldungen">
			{#each MUSTER_RUECK as m (m.art)}
				<div class="karte stapel-zeile">
					<span class="leise">{m.wofuer}</span>
					<div>
						<ErfolgKnopf variante={m.variante} art={m.art} onaktion={() => {}}
							>{m.knopf}</ErfolgKnopf
						>
					</div>
				</div>
			{/each}
		</div>
	</section>

	<section class="abschnitt" aria-labelledby="m-abstand">
		<h2 id="m-abstand">Abstände</h2>
		<div class="raster">
			{#each [['stapel-zeile', '8 px · Zeilen in einer Karte'], ['stapel-karte', '16 px · Teile einer Karte'], ['stapel-karten', '24 px · Karten untereinander'], ['stapel-abschnitte', '32 px · Abschnitte']] as [klasse, text] (klasse)}
				<div class="karte stapel-zeile">
					<code>.{klasse}</code>
					<span class="leise">{text}</span>
					<div class={klasse}>
						<span class="probe"></span><span class="probe"></span><span class="probe"></span>
					</div>
				</div>
			{/each}
		</div>
	</section>
</div>

<Bestaetigung
	bind:offen={dialogOffen}
	rueckmeldung="absagen"
	titel="Ich kann nicht"
	bestaetigenText="Absagen"
	onbestaetigen={() => {}}
>
	So., 22. Nov. · 9:30 · Christkönig. Die anderen Minis werden gefragt, wer übernimmt.
</Bestaetigung>

<style>
	.abschnitt {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-4);
		min-width: 0;
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	h3 {
		margin: 0;
		font-size: var(--text-h3);
	}
	.raster {
		display: grid;
		gap: var(--abstand-karten);
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
		align-items: start;
	}
	.rueckmeldungen {
		display: grid;
		gap: var(--abstand-4);
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
	}
	.karte {
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		padding: var(--abstand-4);
		min-width: 0;
	}
	.zeilen {
		padding: var(--abstand-2);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
	}
	.weisse-zeile {
		background: var(--flaeche);
		border-radius: var(--radius-mittel);
	}
	.marken {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
	}
	.marken li {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		font-weight: 700;
		font-size: var(--text-lesen);
	}
	.namen {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2) var(--abstand-4);
	}
	.kachel {
		width: 44px;
		height: 44px;
		border-radius: 12px;
		background: var(--zweit-flaeche);
		color: var(--zweit-text);
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.leise {
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	.vignetten {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-4) var(--abstand-3);
		grid-template-columns: repeat(auto-fill, minmax(112px, 1fr));
	}
	.vignetten li {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--abstand-2);
		min-width: 0;
	}
	.vignetten img {
		display: block;
		width: 100%;
		max-width: 160px;
		height: auto;
		aspect-ratio: 1;
		object-fit: contain;
		background: var(--flaeche-zart);
		border-radius: var(--radius-mittel);
	}
	.vignetten code {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.szene {
		margin: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		min-width: 0;
	}
	.szene img {
		display: block;
		width: 100%;
		height: auto;
		object-fit: cover;
		border-radius: var(--radius-mittel);
	}
	.szene .breit {
		aspect-ratio: 1312 / 300;
	}
	.szene .schmal {
		max-width: 390px;
		aspect-ratio: 390 / 96;
	}
	.probe {
		display: block;
		height: 12px;
		border-radius: var(--radius-klein);
		background: var(--akzent-hell);
	}
</style>
