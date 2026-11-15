<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Schalter from '#lib/components/Schalter.svelte';
	import { entwurfsWochen, tagLang, wochenZeitraum } from '#lib/demo/minis.ts';
	import { alleGottesdienste, alleMinis } from '#lib/demo/minisAktionen.svelte.ts';
	import {
		entwurfErstellen,
		entwurfVerwerfen,
		fruehesterStart,
		geschwisterVon,
		miniInTeamVerschieben,
		planVeroeffentlichen,
		wocheAnpassen,
		WOCHEN_MAX,
		WOCHEN_MIN
	} from '#lib/demo/minisPlanAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { formatTag } from '#lib/format.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		gottesdiensteDerWoche,
		hinweisText,
		MINDESTENS_JE_WOCHE,
		tagPlus,
		verhindertInWoche,
		wochenBeginn,
		wochenEnde,
		wochenHinweise,
		zielGroesse,
		type Dienstwoche,
		type WochenHinweis
	} from '#lib/minis/dienstwochen.ts';

	/*
	 * Reiter „Neuer Plan“ im Leitungsraum (Rework P9b, Spez. §2): Vorschlag
	 * erstellen, Teams umstellen (Geschwister wandern mit), einzelne Wochen
	 * anpassen und veröffentlichen. Der Entwurf liegt in `demo.minisEntwurf`
	 * und überlebt den Reiterwechsel; veröffentlichte Wochen ändert er nie.
	 */
	const uid = $props.id();

	const entwurf = $derived(demo.minisEntwurf);
	// Wochen mit den aktuellen Zeiträumen „kann nicht“, genau so, wie sie veröffentlicht würden.
	const entwurfWochen = $derived(entwurf ? entwurfsWochen(entwurf, demo.zeitraeume) : []);
	const minis = $derived(alleMinis());
	const namen = $derived(new Map(minis.map((m) => [m.id, m.name])));
	const name = (id: string) => namen.get(id) ?? 'Unbekannt';
	const istObermini = (id: string) => !!minis.find((m) => m.id === id)?.obermini;
	const inVorbereitung = (id: string) => !!minis.find((m) => m.id === id)?.inVorbereitung;
	const fixeAnzahl = $derived(minis.filter((m) => !m.inVorbereitung).length);
	const gottesdienste = $derived(alleGottesdienste());
	const geordnet = (ids: readonly string[]) =>
		[...ids].sort((a, b) => Number(inVorbereitung(a)) - Number(inVorbereitung(b)));
	/** „Valentin und Magdalena“ bzw. „A, B und C“. */
	const liste = (ids: readonly string[]) => {
		const n = ids.map(name);
		return n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} und ${n.at(-1)}`;
	};
	const fix = (ids: readonly string[]) => ids.filter((id) => !inVorbereitung(id));
	const neu = (ids: readonly string[]) => ids.filter((id) => inVorbereitung(id));

	// Kopf: Startwoche und Anzahl, solange es keinen Entwurf gibt.
	let startWahl = $state(fruehesterStart());
	let anzahlWahl = $state(WOCHEN_MAX);
	// Ohne Entwurf nie vor dem frühesten Start (er rückt nach dem Veröffentlichen weiter).
	const minimum = $derived(fruehesterStart());
	const start = $derived(
		entwurf?.ab ?? (wochenBeginn(startWahl) < minimum ? minimum : wochenBeginn(startWahl))
	);
	const anzahl = $derived(entwurf?.anzahl ?? anzahlWahl);
	const ende = $derived(tagPlus(start, 7 * anzahl - 1));

	// Hinweise je Woche live aus den Minis (Ziel wie im Vorschlag, `zielGroesse`).
	function hinweiseFuer(w: Pick<Dienstwoche, 'minis'>, n: number): WochenHinweis[] {
		return wochenHinweise(w, minis, zielGroesse(fixeAnzahl, n));
	}
	const nummer = $derived(
		new Map(entwurfWochen.filter((w) => !w.alle).map((w, n): [string, number] => [w.id, n]))
	);
	const mitHinweis = $derived(
		entwurfWochen.filter((w) => !w.alle && hinweiseFuer(w, nummer.get(w.id) ?? 0).length > 0).length
	);

	function erstellen() {
		const umkehr = entwurfErstellen(start, anzahl);
		if (umkehr) melden('Vorschlag erstellt. Er ist noch nicht veröffentlicht.');
		else melden('Der Vorschlag ließ sich nicht erstellen. Bitte Startwoche prüfen.');
	}

	// Dialog „Ändern“: Startwoche und Anzahl.
	let aendernOffen = $state(false);
	let startEingabe = $state('');
	let anzahlEingabe = $state(WOCHEN_MAX);
	let aendernFehler = $state('');
	function aendernOeffnen() {
		startEingabe = start;
		anzahlEingabe = anzahl;
		aendernFehler = '';
		aendernOffen = true;
	}
	function aendernPruefen(): boolean {
		aendernFehler = !startEingabe
			? 'Bitte eine Startwoche wählen.'
			: wochenBeginn(startEingabe) < minimum
				? `Frühestens ab ${tagLang(minimum)}: Die Wochen davor sind schon veröffentlicht oder laufen.`
				: '';
		return !aendernFehler;
	}
	function aendernUebernehmen() {
		startWahl = wochenBeginn(startEingabe);
		anzahlWahl = anzahlEingabe;
		if (entwurf) {
			const umkehr = entwurfErstellen(startWahl, anzahlWahl);
			if (umkehr) melden('Neu vorgeschlagen.', { rueckgaengig: umkehr });
		}
	}

	// Ein Bestätigungsdialog für Neu vorschlagen, Verwerfen und Veröffentlichen.
	type Frage = {
		titel: string;
		text: string;
		punkte?: string[];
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

	function neuFragen() {
		fragen({
			titel: 'Neu vorschlagen?',
			text: 'Teams und Wochen werden neu berechnet. Deine Änderungen am Entwurf gehen dabei verloren.',
			knopf: 'Neu vorschlagen',
			gefaehrlich: true,
			aktion: () => {
				const umkehr = entwurfErstellen(start, anzahl);
				if (umkehr) melden('Neu vorgeschlagen.', { rueckgaengig: umkehr });
			}
		});
	}
	function verwerfenFragen() {
		fragen({
			titel: 'Entwurf verwerfen?',
			text: 'Der Entwurf wird gelöscht. Der veröffentlichte Plan bleibt, wie er ist.',
			knopf: 'Verwerfen',
			gefaehrlich: true,
			aktion: () => {
				const umkehr = entwurfVerwerfen();
				if (umkehr) melden('Entwurf verworfen.', { rueckgaengig: umkehr });
			}
		});
	}
	function veroeffentlichenFragen() {
		if (!entwurf) return;
		const wochen = entwurfWochen.length;
		const ab = entwurf.ab;
		const bis = wochenEnde(entwurfWochen[wochen - 1].beginn);
		fragen({
			titel: 'Plan veröffentlichen?',
			text: 'Der Plan gilt dann so, wie er hier steht.',
			punkte: [
				`${wochen} Wochen: ${tagLang(ab)} bis ${tagLang(bis)}`,
				mitHinweis === 0
					? 'Keine Woche mit Hinweis'
					: mitHinweis === 1
						? '1 Woche mit Hinweis'
						: `${mitHinweis} Wochen mit Hinweis`,
				'Familien sehen den Plan sofort und bekommen eine Benachrichtigung.'
			],
			knopf: 'Veröffentlichen',
			aktion: () => {
				if (planVeroeffentlichen()) melden(`Veröffentlicht: Minis-Plan ab ${tagLang(ab)}.`);
			}
		});
	}

	// Dialog „Verschieben“: ein Mini (mit Geschwistern) in ein anderes Team.
	let verschiebenOffen = $state(false);
	let verschiebenMini = $state('');
	let zielTeam = $state(-1);
	const mitwandern = $derived(verschiebenMini ? geschwisterVon(verschiebenMini) : []);
	const aktuellesTeam = $derived(
		entwurf?.teams.findIndex((t) => t.includes(verschiebenMini)) ?? -1
	);
	function verschiebenOeffnen(id: string) {
		verschiebenMini = id;
		const jetzt = entwurf?.teams.findIndex((t) => t.includes(id)) ?? -1;
		zielTeam = jetzt === 0 ? 1 : 0;
		verschiebenOffen = true;
	}
	function verschieben() {
		const umkehr = miniInTeamVerschieben(verschiebenMini, zielTeam);
		if (umkehr)
			melden(
				`${liste(mitwandern)} ${mitwandern.length > 1 ? 'sind' : 'ist'} jetzt in Team ${zielTeam + 1}.`,
				{
					rueckgaengig: umkehr
				}
			);
	}

	// Dialog „Anpassen“: Häkchen je Mini oder „Woche für alle“, Hinweise live.
	let anpassenOffen = $state(false);
	let anpassenWoche = $state<Dienstwoche | null>(null);
	let auswahl = $state<string[]>([]);
	let fuerAlle = $state(false);
	const anpassenHinweise = $derived(
		anpassenWoche && !fuerAlle
			? hinweiseFuer({ minis: auswahl }, nummer.get(anpassenWoche.id) ?? 0)
			: []
	);
	function anpassenOeffnen(w: Dienstwoche) {
		anpassenWoche = w;
		auswahl = [...w.minis];
		fuerAlle = !!w.alle;
		anpassenOffen = true;
	}
	function umschalten(id: string, an: boolean) {
		auswahl = an ? [...auswahl, id] : auswahl.filter((x) => x !== id);
	}
	function anpassen() {
		if (!anpassenWoche) return;
		const umkehr = wocheAnpassen(anpassenWoche.id, auswahl, fuerAlle);
		if (umkehr)
			melden(`Woche ${wochenZeitraum(anpassenWoche.beginn)} angepasst.`, { rueckgaengig: umkehr });
	}
	const alphabetisch = $derived([...minis].sort((a, b) => a.name.localeCompare(b.name, 'de')));
</script>

<!-- Ein Name mit Obermini-Symbol bzw. „+“ für Minis in Vorbereitung. -->
{#snippet person(id: string)}
	{#if inVorbereitung(id)}+&nbsp;{/if}{name(id)}{#if istObermini(id)}<span
			class="obermini"
			aria-hidden="true"><Icon name="shield-check" groesse="0.85em" /></span
		><span class="vorlesen"> (Obermini)</span>{/if}{#if inVorbereitung(id)}<span class="vorlesen">
			(in Vorbereitung)</span
		>{/if}
{/snippet}

<section class="kopf karte" aria-labelledby="kopf-{uid}">
	<div class="kopf-zeile">
		<h2 id="kopf-{uid}">
			ab {tagLang(start)} · {anzahl} Wochen
		</h2>
		<Knopf
			variante="leise"
			aria-label="Startwoche und Anzahl der Wochen ändern"
			onclick={aendernOeffnen}>Ändern</Knopf
		>
	</div>
	<p class="leise">Bis {tagLang(ende)}. Der veröffentlichte Plan bleibt, wie er ist.</p>
	{#if fixeAnzahl < MINDESTENS_JE_WOCHE}
		<InfoBox art="achtung"
			>Es gibt weniger als 5 fixe Minis. Der Vorschlag geht trotzdem, dann sind jede Woche alle
			dran.</InfoBox
		>
	{/if}
	{#if !entwurf}
		<p class="erklaerung">
			Der Vorschlag bildet feste Teams, gerecht nach den bisherigen Dienstwochen, und wechselt sie
			Woche für Woche ab. Du kannst danach alles umstellen. Erst mit „Veröffentlichen“ sehen ihn die
			Familien.
		</p>
		<div>
			<Knopf variante="haupt" onclick={erstellen}>Vorschlag erstellen</Knopf>
		</div>
	{/if}
</section>

{#if entwurf}
	<h2 class="abschnitt">Teams</h2>
	<p class="leise">Tippe auf einen Namen, um ihn in ein anderes Team zu verschieben.</p>
	<ul class="teams">
		{#each entwurf.teams as team, t (t)}
			<li class="karte team">
				<h3>
					Team {t + 1}
					<span class="zahl">· {team.filter((id) => !inVorbereitung(id)).length} Minis</span>
				</h3>
				<ul class="namen">
					{#each geordnet(team) as id (id)}
						<li>
							<button
								type="button"
								class="name-knopf"
								aria-label="{name(id)}{istObermini(id) ? ' (Obermini)' : ''}{inVorbereitung(id)
									? ' (in Vorbereitung)'
									: ''} aus Team {t + 1} verschieben"
								onclick={() => verschiebenOeffnen(id)}>{@render person(id)}</button
							>
						</li>
					{/each}
				</ul>
			</li>
		{/each}
	</ul>

	<h2 class="abschnitt">Wochen</h2>
	<ul class="wochen">
		{#each entwurfWochen as w (w.id)}
			{@const feiertage = gottesdiensteDerWoche(gottesdienste, w.beginn).filter((g) => g.feiertag)}
			{@const hinweise = w.alle ? [] : hinweiseFuer(w, nummer.get(w.id) ?? 0)}
			{@const team = entwurf.teamJeWoche[w.id]}
			<li class="karte woche">
				<div class="woche-kopf">
					<strong class="zeitraum">{wochenZeitraum(w.beginn)}</strong>
					<span class="team-marke"
						>{w.alle
							? 'Für alle'
							: team !== undefined
								? `Team ${team + 1}`
								: 'Eigene Auswahl'}</span
					>
					{#if entwurf.angepasst.includes(w.id)}<span class="angepasst">angepasst</span>{/if}
				</div>
				{#if w.alle}
					<span class="alle">Wir bitten alle Minis zu ministrieren.</span>
				{:else if w.minis.length}
					<span class="wer"
						>{#each fix(w.minis) as id, i (id)}{i ? ', ' : ''}{@render person(
								id
							)}{/each}{#each neu(w.minis) as id (id)}&nbsp;{@render person(id)}{/each}</span
					>
				{:else}
					<span class="leise">Noch niemand eingeteilt.</span>
				{/if}
				{#each feiertage as g (g.id)}
					<span class="feiertag">{g.titel} · {formatTag(g.start)}</span>
				{/each}
				{#if hinweise.length}
					<span class="pillen">
						{#each hinweise as h (h)}<span class="pille"
								><Icon name="triangle-alert" groesse="0.9em" /> {hinweisText[h]}</span
							>{/each}
					</span>
				{/if}
				<div>
					<Knopf
						variante="neben"
						aria-label="Woche {wochenZeitraum(w.beginn)} anpassen"
						onclick={() => anpassenOeffnen(w)}>Anpassen</Knopf
					>
				</div>
			</li>
		{/each}
	</ul>

	<div class="aktionen">
		<Knopf variante="haupt" onclick={veroeffentlichenFragen}>Plan veröffentlichen …</Knopf>
		<Knopf onclick={neuFragen}>Neu vorschlagen</Knopf>
		<Knopf variante="gefahr" onclick={verwerfenFragen}>Entwurf verwerfen</Knopf>
	</div>
{/if}

<Bestaetigung
	bind:offen={aendernOffen}
	titel="Zeitraum ändern"
	bestaetigenText={entwurf ? 'Neu vorschlagen' : 'Übernehmen'}
	pruefen={aendernPruefen}
	onbestaetigen={aendernUebernehmen}
>
	<div class="felder">
		<label class="feld">
			<span>Erste Woche (Sonntag)</span>
			<input type="date" bind:value={startEingabe} min={minimum} />
		</label>
		<label class="feld">
			<span>Anzahl Wochen</span>
			<select bind:value={anzahlEingabe}>
				{#each Array.from({ length: WOCHEN_MAX - WOCHEN_MIN + 1 }, (_, i) => WOCHEN_MIN + i) as n (n)}
					<option value={n}>{n} Wochen</option>
				{/each}
			</select>
		</label>
		{#if aendernFehler}<p class="fehler" role="alert">{aendernFehler}</p>{/if}
		{#if entwurf}
			<InfoBox art="achtung"
				>Der Entwurf wird neu vorgeschlagen, deine Änderungen gehen verloren.</InfoBox
			>
		{/if}
	</div>
</Bestaetigung>

<Bestaetigung
	bind:offen={verschiebenOffen}
	titel="{name(verschiebenMini)} in Team … verschieben"
	bestaetigenText="Verschieben"
	onbestaetigen={verschieben}
>
	{#if entwurf}
		<fieldset class="team-wahl">
			<legend class="vorlesen">Ziel-Team</legend>
			{#each entwurf.teams as team, t (t)}
				{#if t !== aktuellesTeam}
					<label class="wahl">
						<input type="radio" name="team-{uid}" value={t} bind:group={zielTeam} />
						<span><strong>Team {t + 1}</strong> · {liste(geordnet(team))}</span>
					</label>
				{/if}
			{/each}
		</fieldset>
		{#if mitwandern.length > 1}
			<InfoBox
				>{liste(mitwandern)} sind Geschwister und wandern gemeinsam. Alle Wochen der Teams ändern sich
				mit, von Hand angepasste Wochen bleiben.</InfoBox
			>
		{:else}
			<p class="dialog-text">
				Alle Wochen der Teams ändern sich mit, von Hand angepasste Wochen bleiben.
			</p>
		{/if}
	{/if}
</Bestaetigung>

<Bestaetigung
	bind:offen={anpassenOffen}
	titel="Woche {anpassenWoche ? wochenZeitraum(anpassenWoche.beginn) : ''} anpassen"
	bestaetigenText="Übernehmen"
	onbestaetigen={anpassen}
>
	<div class="felder">
		<Schalter
			id="alle-{uid}"
			label="Woche für alle"
			beschreibung="Niemand wird eigens eingeteilt, alle Minis sind gebeten zu kommen."
			bind:an={fuerAlle}
		/>
		{#if !fuerAlle && anpassenWoche}
			{@const woche = anpassenWoche}
			<p class="stand" class:warnung={anpassenHinweise.length > 0} aria-live="polite">
				<Icon name={anpassenHinweise.length ? 'triangle-alert' : 'circle-check'} groesse="1em" />
				{auswahl.filter((id) => !inVorbereitung(id)).length} fixe Minis gewählt{anpassenHinweise.length
					? `: ${anpassenHinweise.map((h) => hinweisText[h]).join(', ')}`
					: ', alles passt.'}
			</p>
			<fieldset class="haekchen">
				<legend>Wer ist in dieser Woche dran?</legend>
				{#each alphabetisch as m (m.id)}
					{@const verhindert = verhindertInWoche(demo.zeitraeume, m.id, woche.beginn)}
					<label class="wahl">
						<input
							type="checkbox"
							checked={auswahl.includes(m.id)}
							onchange={(e) => umschalten(m.id, e.currentTarget.checked)}
						/>
						<span
							>{@render person(m.id)}{#if verhindert}<span class="verhindert"
									><Icon name="triangle-alert" groesse="0.9em" /> kann nicht</span
								>{/if}</span
						>
					</label>
				{/each}
			</fieldset>
		{/if}
	</div>
</Bestaetigung>

{#if frage}
	<Bestaetigung
		bind:offen={frageOffen}
		titel={frage.titel}
		bestaetigenText={frage.knopf}
		gefaehrlich={frage.gefaehrlich}
		onbestaetigen={frage.aktion}
	>
		<p class="dialog-text">{frage.text}</p>
		{#if frage.punkte}
			<ul class="punkte">
				{#each frage.punkte as p (p)}<li>{p}</li>{/each}
			</ul>
		{/if}
	</Bestaetigung>
{/if}

<style>
	.karte {
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		padding: var(--abstand-4);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		min-width: 0;
	}
	.kopf {
		max-width: 720px;
	}
	.kopf-zeile {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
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
		margin: var(--abstand-5) 0 var(--abstand-1);
	}
	h3 {
		margin: 0;
		font-size: 17px;
		font-weight: 700;
	}
	.zahl {
		font-weight: 400;
		color: var(--text-leise);
		font-size: 14px;
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
		font-size: 14px;
	}
	.erklaerung {
		margin: 0;
		line-height: 1.5;
	}
	.teams,
	.wochen {
		list-style: none;
		margin: var(--abstand-3) 0 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-3);
	}
	@media (min-width: 760px) {
		.teams {
			grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
		}
		.wochen {
			grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
		}
	}
	.namen {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-1);
	}
	.name-knopf {
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-weight: 600;
		cursor: pointer;
		display: inline-flex;
		align-items: center;
		transition:
			background-color 0.15s,
			border-color 0.15s;
	}
	.name-knopf:is(:hover, :focus-visible) {
		border-color: var(--akzent);
		background: var(--akzent-hell);
	}
	.obermini {
		display: inline-flex;
		margin-left: 2px;
		color: var(--akzent);
	}
	.woche-kopf {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-1) var(--abstand-2);
	}
	.zeitraum {
		font-weight: 700;
	}
	.team-marke,
	.angepasst {
		font-size: var(--text-etikett);
		font-weight: 700;
		padding: 2px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--zweit-flaeche);
		color: var(--text-leise);
	}
	.angepasst {
		background: var(--akzent-hell);
		color: var(--navigation);
	}
	.wer {
		overflow-wrap: anywhere;
	}
	.alle {
		font-style: italic;
	}
	.feiertag {
		color: var(--farbe-wappen-rot);
		font-weight: 600;
		font-size: 14px;
	}
	.pillen {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-1);
	}
	.pille {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-size: var(--text-etikett);
		font-weight: 700;
		padding: var(--abstand-1) var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--warnung-flaeche);
		color: var(--warnung);
	}
	.aktionen {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
		margin-top: var(--abstand-5);
	}
	.felder {
		display: flex;
		flex-direction: column;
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
	.fehler {
		margin: 0;
		color: var(--warnung);
		font-weight: 600;
	}
	fieldset {
		border: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	legend {
		font-weight: 700;
		color: var(--text);
		padding: 0;
		margin-bottom: var(--abstand-1);
	}
	.wahl {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		color: var(--text);
		cursor: pointer;
	}
	.wahl input {
		width: 20px;
		height: 20px;
		flex: none;
		accent-color: var(--akzent);
	}
	.wahl span {
		overflow-wrap: anywhere;
	}
	.verhindert {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		margin-left: var(--abstand-2);
		font-size: var(--text-etikett);
		font-weight: 700;
		color: var(--warnung);
	}
	.dialog-text {
		margin: 0 0 var(--abstand-2);
	}
	.stand {
		margin: 0;
		display: flex;
		align-items: center;
		gap: var(--abstand-1);
		font-size: 14px;
		font-weight: 700;
		color: var(--erfolg);
	}
	.stand.warnung {
		color: var(--warnung);
	}
	.punkte {
		margin: 0;
		padding-left: 1.2em;
		color: var(--text);
	}
	.vorlesen {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
