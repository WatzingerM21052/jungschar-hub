<script lang="ts">
	import { resolve } from '$app/paths';
	import { leerBild } from '#lib/bilder.ts';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Buehne from '#lib/components/Buehne.svelte';
	import Datumsmarke from '#lib/components/Datumsmarke.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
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
</script>

<svelte:head>
	<title>Muster · Jungschar-Hub</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<SeitenKopf
	ueber="Muster"
	titel="Bausteine"
	untertitel="Alle Bausteine aus D1 mit Fantasiedaten, zum Nachschlagen."
/>

<div class="stapel-abschnitte">
	<section class="abschnitt" aria-labelledby="m-buehne">
		<h2 id="m-buehne">Bühne</h2>
		<div class="raster">
			<Buehne
				ueber="Du bist dran"
				titel="22.–28. November"
				text="in 6 Tagen · mit Hannah und Jonas"
				bild={leerBild('lagerfeuer')}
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
				bild={leerBild('lichtung')}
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
				titel="Wann ich nicht kann"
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
						<Knopf variante="haupt" onclick={() => (zugesagt = true)}>Zusagen</Knopf>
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
		font-size: 15px;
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
	.probe {
		display: block;
		height: 12px;
		border-radius: var(--radius-klein);
		background: var(--akzent-hell);
	}
</style>
