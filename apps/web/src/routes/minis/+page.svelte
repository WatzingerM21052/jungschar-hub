<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import OffiziellLink from '#lib/components/OffiziellLink.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import { meineMiniIds } from '#lib/demo/familie.svelte.ts';
	import {
		wocheKommend,
		wochenDerMinis,
		wochenZeitraum,
		type PlanGottesdienst
	} from '#lib/demo/minis.ts';
	import {
		alleGottesdienste,
		alleMinis,
		ersatzVorschau,
		jetztLokal,
		kannNichtMelden,
		meldungZurueckziehen,
		uebernahmeZurueckziehen,
		vertretungUebernehmen,
		zeitraumEintragen,
		zeitraumLoeschen
	} from '#lib/demo/minisAktionen.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { formatTag, formatUhrzeit } from '#lib/format.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		darfUebernehmen,
		gottesdiensteDerWoche,
		kannMelden,
		kurzfristig,
		type Dienstwoche,
		type Vertretung
	} from '#lib/minis/dienstwochen.ts';
	import { minisGlossar, wortschatz } from '#lib/wortschatz.ts';

	/*
	 * Minis nach Dienstwochen (Rework P9a, Spez. §4): drei Reiter „Meine
	 * Wochen“, „Plan“ und „Vertretung (n)“. Eingeteilt wird für die ganze Woche,
	 * „Ich kann nicht“ gilt je Gottesdienst. Eltern handeln für ihre
	 * Mini-Kinder, Jugendliche und Mitglieder für sich. Die Leitung ohne eigene
	 * Minis sieht Plan und Vertretung ohne Knöpfe; bestätigt wird im
	 * Leitungsraum.
	 */
	const heute = demoStichtag(tagSchluessel(new Date()));
	const jetzt = jetztLokal();

	const minis = $derived(meineMiniIds());
	const mehrereMinis = $derived(minis.length > 1);
	const alle = $derived(alleMinis());
	const namen = $derived(new Map(alle.map((m) => [m.id, m.name])));
	const name = (id: string | undefined) => (id ? (namen.get(id) ?? 'Unbekannt') : '');
	const inVorbereitung = $derived(new Set(alle.filter((m) => m.inVorbereitung).map((m) => m.id)));
	const gottesdienste = $derived(alleGottesdienste());
	const derWoche = (w: Dienstwoche): PlanGottesdienst[] =>
		gottesdiensteDerWoche(gottesdienste, w.beginn);
	const gd = (id: string) => gottesdienste.find((g) => g.id === id);
	const wann = (g: PlanGottesdienst) => `${formatTag(g.start)} · ${formatUhrzeit(g.start)}`;

	type Bereich = 'meine' | 'plan' | 'vertretung';
	// Ohne eigene Minis (Leitung) gibt es keine eigenen Wochen: gleich der Plan.
	let bereich = $state<Bereich>(meineMiniIds().length ? 'meine' : 'plan');

	// Meine Wochen: die nächste offen, weitere kommende und Vergangenes eingeklappt.
	const meineWochen = $derived(minis.length ? wochenDerMinis(demo.dienstwochen, minis) : []);
	const kommende = $derived(meineWochen.filter((w) => wocheKommend(w, heute)));
	const naechste = $derived(kommende.find((w) => !w.alle));
	const weitere = $derived(kommende.filter((w) => w !== naechste));
	const vergangene = $derived(meineWochen.filter((w) => !wocheKommend(w, heute)));

	const meldungVon = (w: Dienstwoche, g: PlanGottesdienst, mini: string) =>
		demo.vertretungen.find(
			(v) => v.dienstwocheId === w.id && v.gottesdienstId === g.id && v.von === mini
		);

	// Vertretung: offene Meldungen fremder Minis zu kommenden Gottesdiensten.
	const offene = $derived(
		demo.vertretungen
			.filter((v) => {
				const g = gd(v.gottesdienstId);
				return (
					!v.uebernimmt && !v.bestaetigt && !!g && kannMelden(g, jetzt) && !minis.includes(v.von)
				);
			})
			.sort((a, b) => gd(a.gottesdienstId)!.start.localeCompare(gd(b.gottesdienstId)!.start))
	);
	const offenNachGottesdienst = $derived(
		offene.reduce<{ g: PlanGottesdienst; liste: Vertretung[] }[]>((gruppen, v) => {
			const letzte = gruppen.at(-1);
			if (letzte?.g.id === v.gottesdienstId) letzte.liste.push(v);
			else gruppen.push({ g: gd(v.gottesdienstId)!, liste: [v] });
			return gruppen;
		}, [])
	);
	const eigeneUebernahmen = $derived(
		demo.vertretungen.filter((v) => {
			const g = gd(v.gottesdienstId);
			return !!v.uebernimmt && minis.includes(v.uebernimmt) && !!g && kommenderTag(g);
		})
	);
	/** Der Tag zählt: am Tag des Gottesdienstes noch sichtbar. */
	function kommenderTag(g: PlanGottesdienst): boolean {
		return g.start.slice(0, 10) >= heute;
	}

	// Wer übernimmt: bei einem Mini dieser, bei mehreren die Auswahl oben.
	const uid = $props.id();
	let uebernehmerWahl = $state('');
	const uebernehmer = $derived(
		minis.includes(uebernehmerWahl) ? uebernehmerWahl : (minis[0] ?? '')
	);
	function darfIch(v: Vertretung): boolean {
		const woche = demo.dienstwochen.find((w) => w.id === v.dienstwocheId);
		const g = gd(v.gottesdienstId);
		if (!uebernehmer || !woche || !g) return false;
		return darfUebernehmen({
			vertretung: v,
			miniId: uebernehmer,
			woche,
			gottesdienst: g,
			vertretungen: demo.vertretungen,
			zeitraeume: demo.zeitraeume
		});
	}

	// Ein Bestätigungsdialog für „Ich kann nicht“, Übernehmen und Zeitraum löschen.
	type Frage = {
		titel: string;
		text: string;
		hinweis?: string;
		knopf: string;
		gefaehrlich?: boolean;
		aktion: () => void;
	};
	let frage = $state<Frage | null>(null);
	let frageOffen = $state(false);
	function fragen(f: Frage) {
		frage = f;
		frageOffen = true;
	}

	function kannNichtFragen(w: Dienstwoche, g: PlanGottesdienst, mini: string) {
		const wer = mehrereMinis ? name(mini) : 'Du';
		fragen({
			titel: 'Für diesen Gottesdienst abmelden?',
			text: `${mehrereMinis ? `${wer} meldet sich` : 'Du meldest dich'} für ${formatTag(g.start)} (${g.titel}) ab. Die anderen Minis werden gefragt, die Verantwortlichen bestätigen.`,
			hinweis: kurzfristig(g, jetztLokal())
				? 'Der Gottesdienst ist in weniger als 24 Stunden: Bitte sagt zusätzlich direkt den Minis-Verantwortlichen Bescheid.'
				: undefined,
			knopf: 'Abmelden',
			aktion: () => {
				const umkehr = kannNichtMelden(w.id, g.id, mini);
				if (umkehr)
					melden('Abgemeldet. Die anderen Minis werden gefragt.', { rueckgaengig: umkehr });
			}
		});
	}

	function meldungZurueck(v: Vertretung) {
		const umkehr = meldungZurueckziehen(v.id);
		if (umkehr) melden('Abmeldung zurückgezogen.', { rueckgaengig: umkehr });
	}

	function uebernehmenFragen(v: Vertretung, g: PlanGottesdienst) {
		const wer = uebernehmer;
		fragen({
			titel: 'Vertretung übernehmen?',
			text: `${mehrereMinis ? `${name(wer)} übernimmt` : 'Du übernimmst'} am ${formatTag(g.start)} (${g.titel}) für ${name(v.von)}. Erst wenn die Minis-Verantwortlichen bestätigen, gilt es.`,
			knopf: 'Übernehmen',
			aktion: () => {
				const umkehr = vertretungUebernehmen(v.id, wer);
				if (umkehr)
					melden('Danke! Die Minis-Verantwortlichen bestätigen die Vertretung.', {
						rueckgaengig: umkehr
					});
			}
		});
	}

	function uebernahmeZurueck(v: Vertretung) {
		const umkehr = uebernahmeZurueckziehen(v.id);
		if (umkehr) melden('Übernahme zurückgezogen.', { rueckgaengig: umkehr });
	}

	// Wann ich nicht kann: Zeiträume der eigenen Minis.
	const tagKurz = (tag: string) => formatTag(`${tag}T12:00`);
	const meineZeitraeume = $derived(
		demo.zeitraeume
			.filter((z) => minis.includes(z.miniId))
			.sort((a, b) => a.von.localeCompare(b.von))
	);

	function zeitraumLoeschenFragen(id: string, von: string, bis: string) {
		fragen({
			titel: 'Zeitraum löschen?',
			text: `Der Zeitraum ${tagKurz(von)} bis ${tagKurz(bis)} wird gelöscht. Abmeldungen, die daraus schon entstanden sind, bleiben stehen.`,
			knopf: 'Löschen',
			gefaehrlich: true,
			aktion: () => {
				const umkehr = zeitraumLoeschen(id);
				if (umkehr) melden('Zeitraum gelöscht.', { rueckgaengig: umkehr });
			}
		});
	}

	let zeitraumOffen = $state(false);
	let zeitraumMini = $state('');
	let zeitraumVon = $state('');
	let zeitraumBis = $state('');
	let zeitraumFehler = $state('');
	const zeitraumFuer = $derived(minis.includes(zeitraumMini) ? zeitraumMini : (minis[0] ?? ''));
	const vorschau = $derived(
		zeitraumVon && zeitraumBis && zeitraumFuer
			? ersatzVorschau(zeitraumFuer, zeitraumVon, zeitraumBis)
			: []
	);

	function zeitraumOeffnen() {
		zeitraumMini = minis[0] ?? '';
		zeitraumVon = '';
		zeitraumBis = '';
		zeitraumFehler = '';
		zeitraumOffen = true;
	}
	function zeitraumPruefen(): boolean {
		zeitraumFehler =
			!zeitraumVon || !zeitraumBis
				? 'Bitte „von“ und „bis“ ausfüllen.'
				: zeitraumVon > zeitraumBis
					? '„Bis“ darf nicht vor „von“ liegen.'
					: '';
		return !zeitraumFehler;
	}
	function zeitraumSpeichern() {
		const ersatz = vorschau.length;
		const umkehr = zeitraumEintragen(zeitraumFuer, zeitraumVon, zeitraumBis);
		if (umkehr)
			melden(
				ersatz
					? `Eingetragen. Für ${ersatz === 1 ? '1 Gottesdienst' : `${ersatz} Gottesdienste`} wird Ersatz gesucht.`
					: 'Eingetragen.',
				{ rueckgaengig: umkehr }
			);
	}
</script>

<svelte:head><title>Minis · Jungschar-Hub</title></svelte:head>

<SeitenKopf titel="Minis" untertitel="Dienstwochen, Plan und Vertretung.">
	{#snippet info()}
		<Erklaerung begriff="minis">
			<dl class="glossar">
				{#each minisGlossar as s (s)}
					<div>
						<dt>{wortschatz[s].name}</dt>
						<dd>{wortschatz[s].erklaerung}</dd>
					</div>
				{/each}
			</dl>
		</Erklaerung>
	{/snippet}
</SeitenKopf>

<div class="werkzeug">
	<Umschalter
		bezeichnung="Bereich"
		optionen={[
			...(minis.length ? [{ id: 'meine' as const, label: 'Meine Wochen' }] : []),
			{ id: 'plan', label: 'Plan' },
			{ id: 'vertretung', label: `Vertretung (${offene.length})` }
		]}
		bind:wert={bereich}
	/>
</div>

<!-- Status einer Abmeldung: Icon und Farbe, kurz. -->
{#snippet status(v: Vertretung)}
	{#if v.bestaetigt}
		<span class="status gut"
			><Icon name="circle-check" groesse="1.1em" /> {name(v.uebernimmt)} übernimmt</span
		>
	{:else if v.uebernimmt}
		<span class="status wartet"
			><Icon name="clock" groesse="1.1em" />
			{name(v.uebernimmt)} übernimmt, wartet auf Bestätigung</span
		>
	{:else}
		<span class="status gesucht"
			><Icon name="triangle-alert" groesse="1.1em" /> Vertretung gesucht</span
		>
	{/if}
{/snippet}

<!-- Die Gottesdienste einer Woche, je eigenem Mini mit „Ich kann nicht“ oder Status. -->
{#snippet woche(w: Dienstwoche, mitKnoepfen: boolean)}
	{@const eigene = w.minis.filter((id) => minis.includes(id))}
	<ul class="gottesdienste">
		{#each derWoche(w) as g (g.id)}
			<li class:feiertag={g.feiertag}>
				<div class="gd-kopf">
					<span class="gd-zeit">{wann(g)}</span>
					<span class="gd-titel">{g.titel}</span>
				</div>
				{#each eigene as mini (mini)}
					{@const meldung = meldungVon(w, g, mini)}
					<div class="gd-zeile">
						{#if mehrereMinis}<span class="wer">{name(mini)}</span>{/if}
						{#if meldung}
							{@render status(meldung)}
							{#if mitKnoepfen && !meldung.bestaetigt && kannMelden(g, jetzt)}
								<Knopf variante="leise" onclick={() => meldungZurueck(meldung)}>Zurückziehen</Knopf>
							{/if}
						{:else if mitKnoepfen && kannMelden(g, jetzt)}
							{@const text = mehrereMinis ? `${name(mini)} kann nicht` : 'Ich kann nicht'}
							<Knopf
								aria-label="{text}: {formatTag(g.start)}"
								onclick={() => kannNichtFragen(w, g, mini)}>{text}</Knopf
							>
						{/if}
					</div>
				{/each}
			</li>
		{:else}
			<li class="leise">In dieser Woche stehen keine Gottesdienste im Kalender.</li>
		{/each}
	</ul>
{/snippet}

{#snippet wochenKopf(w: Dienstwoche)}
	{@const eigene = w.minis.filter((id) => minis.includes(id))}
	<span class="datum">{wochenZeitraum(w.beginn)}</span>
	{#if w.alle}
		<h2>Woche für alle Minis</h2>
		<p class="leise">Wir bitten alle Minis zu ministrieren.</p>
	{:else}
		<h2>Dienstwoche{mehrereMinis ? ` von ${eigene.map(name).join(', ')}` : ''}</h2>
	{/if}
{/snippet}

{#if bereich === 'meine'}
	{#if naechste}
		<section class="karte haupt-karte" aria-labelledby="naechste-titel">
			<span class="ueber" id="naechste-titel">Nächste Dienstwoche</span>
			{@render wochenKopf(naechste)}
			{@render woche(naechste, true)}
		</section>
	{:else}
		<Leer
			titel={vergangene.length ? 'Keine kommende Dienstwoche' : 'Noch keine Dienstwoche'}
			text="Sobald der Plan veröffentlicht ist, steht deine Woche hier."
		/>
	{/if}

	{#if weitere.length}
		<details class="aufklapp">
			<summary>Weitere Wochen ({weitere.length})</summary>
			<ul class="liste">
				{#each weitere as w (w.id)}
					<li class="karte">
						{@render wochenKopf(w)}
						{#if !w.alle}{@render woche(w, true)}{:else}{@render woche(w, false)}{/if}
					</li>
				{/each}
			</ul>
		</details>
	{/if}

	{#if vergangene.length}
		<!-- Vergangenes eingeklappt und ohne Knöpfe. -->
		<details class="aufklapp">
			<summary>Vergangen ({vergangene.length})</summary>
			<ul class="liste">
				{#each vergangene as w (w.id)}
					<li class="karte">
						{@render wochenKopf(w)}
						{@render woche(w, false)}
					</li>
				{/each}
			</ul>
		</details>
	{/if}

	<section class="karte zeitraeume" aria-labelledby="zeitraum-titel">
		<h2 id="zeitraum-titel">Wann ich nicht kann</h2>
		<p class="leise">
			Urlaub, Skikurs, Prüfungen: In diesen Zeiten wirst du nicht eingeteilt. Trifft ein Zeitraum
			eine schon geplante Woche, wird für diese Gottesdienste Ersatz gesucht.
		</p>
		{#if meineZeitraeume.length}
			<ul class="zeitraum-liste">
				{#each meineZeitraeume as z (z.id)}
					<li>
						<span>
							{#if mehrereMinis}<strong>{name(z.miniId)}</strong> ·
							{/if}{tagKurz(z.von)} bis {tagKurz(z.bis)}
						</span>
						<button
							type="button"
							class="icon-knopf"
							aria-label="Zeitraum {tagKurz(z.von)} bis {tagKurz(z.bis)} löschen"
							onclick={() => zeitraumLoeschenFragen(z.id, z.von, z.bis)}
							><Icon name="x" groesse={18} /></button
						>
					</li>
				{/each}
			</ul>
		{/if}
		<div>
			<Knopf onclick={zeitraumOeffnen}>Zeitraum eintragen</Knopf>
		</div>
	</section>
{:else if bereich === 'plan'}
	{@const wochen = demo.dienstwochen
		.filter((w) => w.veroeffentlicht)
		.sort((a, b) => a.beginn.localeCompare(b.beginn))}
	{#if wochen.length === 0}
		<Leer titel="Noch kein Plan" text="Sobald der Plan veröffentlicht ist, steht er hier." />
	{:else}
		<table class="plan">
			<caption class="vorlesen">Minis-Plan nach Dienstwochen</caption>
			<thead>
				<tr><th scope="col">Woche</th><th scope="col">Minis</th></tr>
			</thead>
			<tbody>
				{#each wochen as w (w.id)}
					{@const feiertage = derWoche(w).filter((g) => g.feiertag)}
					<tr class:eigene={w.minis.some((id) => minis.includes(id))}>
						<th scope="row">{wochenZeitraum(w.beginn)}</th>
						<td>
							<div class="zelle">
								{#if w.alle}
									<span class="alle">Wir bitten alle Minis zu ministrieren.</span>
								{:else}
									<span class="namen">
										{#each w.minis.filter((id) => !inVorbereitung.has(id)) as id, i (id)}{i
												? ', '
												: ''}<span class:ich={minis.includes(id)}>{name(id)}</span>{/each}
										{#each w.minis.filter((id) => inVorbereitung.has(id)) as id (id)}
											+ <span class:ich={minis.includes(id)}>{name(id)}</span>{/each}
									</span>
								{/if}
								{#each feiertage as g (g.id)}
									<span class="feiertag-zeile">{g.titel} · {formatTag(g.start)}</span>
								{/each}
							</div>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
		<p class="leise legende">„+“ steht vor Minis in Vorbereitung, sie laufen zusätzlich mit.</p>
	{/if}
{:else if bereich === 'vertretung'}
	<InfoBox
		>Abmeldungen gehen immer an alle Minis, nie an eine einzelne Person. Die Minis-Verantwortlichen
		bestätigen jede Vertretung.</InfoBox
	>
	{#if mehrereMinis && offene.length}
		<div class="wer-wahl">
			<label for="wer-{uid}">Wer übernimmt?</label>
			<select id="wer-{uid}" bind:value={uebernehmerWahl}>
				{#each minis as mini (mini)}
					<option value={mini}>{name(mini)}</option>
				{/each}
			</select>
		</div>
	{/if}

	{#if offenNachGottesdienst.length === 0}
		<Leer
			titel="Gerade wird keine Vertretung gesucht"
			text="Sobald jemand nicht kann, steht es hier."
		/>
	{:else}
		<ul class="liste abstand">
			{#each offenNachGottesdienst as gruppe (gruppe.g.id)}
				<li class="karte" class:feiertag-karte={gruppe.g.feiertag}>
					<span class="datum">{wann(gruppe.g)}</span>
					<h2>{gruppe.g.titel}</h2>
					<ul class="offen-liste">
						{#each gruppe.liste as v (v.id)}
							<li>
								<span>{name(v.von)} kann nicht</span>
								{#if minis.length && darfIch(v)}
									<Knopf onclick={() => uebernehmenFragen(v, gruppe.g)}
										>{mehrereMinis
											? `${name(uebernehmer)} übernimmt`
											: 'Ich kann übernehmen'}</Knopf
									>
								{:else if minis.length}
									<span class="leise">Schon eingeteilt oder verhindert</span>
								{/if}
							</li>
						{/each}
					</ul>
				</li>
			{/each}
		</ul>
	{/if}

	{#if eigeneUebernahmen.length}
		<h2 class="abschnitt">{mehrereMinis ? 'Übernahmen eurer Minis' : 'Meine Übernahmen'}</h2>
		<ul class="liste">
			{#each eigeneUebernahmen as v (v.id)}
				{@const g = gd(v.gottesdienstId)!}
				<li class="karte">
					<span class="datum">{wann(g)}</span>
					<h2>{g.titel}</h2>
					<div class="gd-zeile">
						<span>Für {name(v.von)}:</span>
						{@render status(v)}
						{#if !v.bestaetigt && kannMelden(g, jetzt)}
							<Knopf variante="leise" onclick={() => uebernahmeZurueck(v)}>Zurückziehen</Knopf>
						{/if}
					</div>
				</li>
			{/each}
		</ul>
	{/if}
{/if}

{#if frage}
	<Bestaetigung
		bind:offen={frageOffen}
		titel={frage.titel}
		bestaetigenText={frage.knopf}
		gefaehrlich={frage.gefaehrlich}
		onbestaetigen={frage.aktion}
	>
		<p class="dialog-text">{frage.text}</p>
		{#if frage.hinweis}<InfoBox art="achtung">{frage.hinweis}</InfoBox>{/if}
	</Bestaetigung>
{/if}

<Bestaetigung
	bind:offen={zeitraumOffen}
	titel="Zeitraum eintragen"
	bestaetigenText="Eintragen"
	pruefen={zeitraumPruefen}
	onbestaetigen={zeitraumSpeichern}
>
	<div class="felder">
		{#if mehrereMinis}
			<label class="feld">
				<span>Für wen?</span>
				<select bind:value={zeitraumMini}>
					{#each minis as mini (mini)}
						<option value={mini}>{name(mini)}</option>
					{/each}
				</select>
			</label>
		{/if}
		<div class="von-bis">
			<label class="feld">
				<span>Von</span>
				<input type="date" bind:value={zeitraumVon} min={heute} />
			</label>
			<label class="feld">
				<span>Bis</span>
				<input type="date" bind:value={zeitraumBis} min={zeitraumVon || heute} />
			</label>
		</div>
		{#if zeitraumFehler}<p class="fehler" role="alert">{zeitraumFehler}</p>{/if}
		{#if vorschau.length}
			<InfoBox art="achtung" titel="Dafür wird Ersatz gesucht">
				<ul class="ersatz">
					{#each vorschau as v (v.id)}
						{@const g = gd(v.gottesdienstId)}
						{#if g}<li>{wann(g)} · {g.titel}</li>{/if}
					{/each}
				</ul>
			</InfoBox>
		{/if}
	</div>
</Bestaetigung>

<div class="offiziell">
	<OffiziellLink name="Mini-App der KJSÖ" url="https://einteilung.minis.at" />
</div>

<style>
	.werkzeug {
		padding-bottom: var(--abstand-4);
		overflow-x: auto;
		scrollbar-width: none;
	}
	.liste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-3);
	}
	.abstand {
		margin-top: var(--abstand-3);
	}
	@media (min-width: 760px) {
		.liste {
			grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
			gap: var(--abstand-4);
		}
	}
	.karte {
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		padding: var(--abstand-4);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		min-width: 0;
	}
	.haupt-karte {
		max-width: 720px;
	}
	.ueber {
		font-size: var(--text-ueberzeile, var(--text-klein));
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--akzent);
	}
	.datum {
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--text-leise);
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.15;
		overflow-wrap: anywhere;
	}
	.abschnitt {
		margin: var(--abstand-5) 0 var(--abstand-2);
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
		font-size: 14px;
	}
	.gottesdienste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
	}
	.gottesdienste > li {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		padding: var(--abstand-2) 0;
		border-top: 1px solid var(--farbe-linie);
	}
	.gottesdienste > li:first-child {
		border-top: none;
	}
	.gd-kopf {
		display: flex;
		flex-wrap: wrap;
		gap: 0 var(--abstand-2);
		align-items: baseline;
	}
	.gd-zeit {
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--text-leise);
	}
	.gd-titel {
		font-weight: 600;
		overflow-wrap: anywhere;
	}
	/* Feiertage wie am Papierplan rot hervorgehoben. */
	.feiertag .gd-titel,
	.feiertag .gd-zeit,
	.feiertag-karte h2 {
		color: var(--farbe-wappen-rot);
	}
	.gd-zeile {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-1) var(--abstand-3);
		min-width: 0;
	}
	.wer {
		font-weight: 700;
		font-size: 14px;
	}
	.status {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		font-size: 14px;
		font-weight: 600;
		overflow-wrap: anywhere;
	}
	.status.gut {
		color: var(--erfolg);
	}
	.status.wartet {
		color: var(--hinweis-text);
	}
	.status.gesucht {
		color: var(--warnung);
	}
	.aufklapp {
		margin-top: var(--abstand-4);
	}
	.aufklapp summary {
		display: flex;
		align-items: center;
		min-height: 44px;
		font-weight: 700;
		color: var(--text-leise);
		cursor: pointer;
	}
	.aufklapp .liste {
		margin-top: var(--abstand-2);
	}
	.zeitraeume {
		margin-top: var(--abstand-5);
		max-width: 720px;
	}
	.zeitraum-liste {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.zeitraum-liste li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
		border-top: 1px solid var(--farbe-linie);
	}
	.zeitraum-liste li:first-child {
		border-top: none;
	}
	.icon-knopf {
		min-width: 44px;
		min-height: 44px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		border: none;
		border-radius: var(--radius-pille);
		background: none;
		color: var(--text-leise);
		cursor: pointer;
	}
	.icon-knopf:hover,
	.icon-knopf:focus-visible {
		background: var(--zweit-flaeche);
		color: var(--text);
	}

	/* Plan: Tabelle wie am Papier, am Handy als Liste. */
	.plan {
		width: 100%;
		max-width: 960px;
		border-collapse: collapse;
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		overflow: hidden;
	}
	.plan th,
	.plan td {
		text-align: left;
		vertical-align: top;
		padding: var(--abstand-2) var(--abstand-3);
		border-top: 1px solid var(--farbe-linie);
	}
	.plan thead th {
		border-top: none;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.plan tbody th {
		white-space: nowrap;
		font-weight: 700;
	}
	.zelle {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		min-width: 0;
	}
	.plan tr.eigene {
		background: var(--akzent-hell);
	}
	.namen {
		overflow-wrap: anywhere;
	}
	.ich {
		font-weight: 700;
		color: var(--navigation);
	}
	.alle {
		font-style: italic;
	}
	.feiertag-zeile {
		color: var(--farbe-wappen-rot);
		font-weight: 600;
		font-size: 14px;
	}
	.legende {
		margin-top: var(--abstand-2);
	}
	@media (max-width: 759px) {
		.plan,
		.plan tbody,
		.plan tr,
		.plan th,
		.plan td {
			display: block;
		}
		.plan thead {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
		}
		.plan tr {
			border-top: 1px solid var(--farbe-linie);
			padding: var(--abstand-2) var(--abstand-3);
		}
		.plan tbody tr:first-child {
			border-top: none;
		}
		.plan th,
		.plan td {
			border-top: none;
			padding: 0;
		}
	}
	.vorlesen {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	.wer-wahl {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
		margin-top: var(--abstand-3);
	}
	.wer-wahl label {
		font-size: 14px;
		font-weight: 700;
		color: var(--text-leise);
	}
	select,
	input[type='date'] {
		font: inherit;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		max-width: 100%;
	}
	.offen-liste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
	}
	.offen-liste li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
	}
	.glossar {
		display: grid;
		gap: var(--abstand-2);
		margin: 0;
	}
	dt {
		font-weight: 700;
		color: var(--text);
	}
	dd {
		margin: 0;
	}
	.dialog-text {
		margin: 0 0 var(--abstand-2);
	}
	.felder {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.von-bis {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-3);
	}
	.feld {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		font-weight: 700;
		color: var(--text);
		min-width: 0;
	}
	.fehler {
		margin: 0;
		color: var(--warnung);
		font-weight: 600;
	}
	.ersatz {
		margin: 0;
		padding-left: 1.2em;
	}
	.offiziell {
		padding-top: var(--abstand-5);
	}
</style>
