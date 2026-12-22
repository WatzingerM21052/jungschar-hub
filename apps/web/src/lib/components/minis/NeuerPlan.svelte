<script lang="ts">
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import type { RueckArt } from '#lib/rueckmeldung.ts';
	import { idsSortiert, minisSortiert } from '#lib/minis/sortierung.ts';
	import { miniName } from '#lib/minis/namen.ts';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Schalter from '#lib/components/Schalter.svelte';
	import AusgabeHeft from '#lib/components/minis/katalog/AusgabeHeft.svelte';
	import FerienAbfrageLeitung from '#lib/components/minis/FerienAbfrageLeitung.svelte';
	import FerienPflege from '#lib/components/minis/FerienPflege.svelte';
	import {
		abfrageBeenden,
		abfrageErinnern,
		abfrageStandJetzt,
		abfrageStarten,
		darfAbfrageErinnern,
		ferienAendern,
		ferienEntfernen,
		ferienErgaenzen,
		ferienJetzt,
		abfrageWochenImPlan,
		ferienLueckeImPlan,
		ferienZuruecksetzen,
		offeneAbfrage,
		planZeitraum,
		type FerienEingabe
	} from '#lib/demo/minisFerien.svelte.ts';
	import { entwurfsWochen, tagLang, wochenZeitraum } from '#lib/demo/minis.ts';
	import {
		alleGottesdienste,
		alleMinis,
		alleMinisMitEhemaligen,
		jetztLokal,
		planZeitraeume
	} from '#lib/demo/minisAktionen.svelte.ts';
	import {
		entwurfAbweichungen,
		entwurfErstellen,
		entwurfFerienHinweise,
		entwurfsHinweise,
		entwurfTextSetzen,
		entwurfVerwerfen,
		fruehesterStart,
		geschwisterVon,
		istFerienwocheJetzt,
		miniInTeamVerschieben,
		planVeroeffentlichen,
		wocheAnpassen,
		WOCHEN_MAX,
		WOCHEN_MIN
	} from '#lib/demo/minisPlanAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { formatTag } from '#lib/format.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { GRUSS_MAX, TITEL_MAX } from '#lib/minis/katalog.ts';
	import { ausgabeTitel, leitendeZeit } from '#lib/minis/kirchenjahr.ts';
	import {
		ferienHinweisText,
		gottesdiensteDerWoche,
		hinweisText,
		MINDESTENS_JE_WOCHE,
		minisZahl,
		tagPlus,
		verhindertInWoche,
		wochenBeginn,
		wochenEnde,
		type Dienstwoche
	} from '#lib/minis/dienstwochen.ts';
	import { feiern } from '#lib/feier.svelte.ts';

	/*
	 * Reiter „Neuer Plan“ im Leitungsraum (Rework P9b, Spez. §2): Vorschlag
	 * erstellen, Teams umstellen (Geschwister wandern mit), einzelne Wochen
	 * anpassen und veröffentlichen. Der Entwurf liegt in `demo.minisEntwurf`
	 * und überlebt den Reiterwechsel; veröffentlichte Wochen ändert er nie.
	 */
	const uid = $props.id();

	const entwurf = $derived(demo.minisEntwurf);
	// Wochen mit den aktuellen Zeiträumen „kann nicht“, genau so, wie sie veröffentlicht würden.
	const entwurfWochen = $derived(entwurf ? entwurfsWochen(entwurf, planZeitraeume()) : []);
	const minis = $derived(alleMinis());
	// P9f2b §3.3: Namen auch für Ehemalige (ein älterer Entwurf kann sie noch enthalten).
	const namen = $derived(new Map(alleMinisMitEhemaligen().map((m) => [m.id, m.name])));
	const name = (id: string) => miniName(namen, id);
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
	// P9f2c: Obermini → Minis → Neulinge, je alphabetisch (nur Anzeige).
	const fix = (ids: readonly string[]) =>
		idsSortiert(ids, minis).filter((id) => !inVorbereitung(id));
	const neu = (ids: readonly string[]) =>
		idsSortiert(ids, minis).filter((id) => inVorbereitung(id));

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

	/*
	 * P9f2b §2: Ferien und Ferien-Abfrage. Der Zeitraum ist der Entwurf bzw.
	 * die gewählte Startwoche mit der Anzahl, wie im Kopf.
	 */
	const heute = jetztLokal().slice(0, 10);
	const ferien = $derived(ferienJetzt());
	const zeitraum = $derived(planZeitraum(anzahl, start));
	// Fix-Runde: gefragt wird auch nach Teilwochen mit Gottesdienst in den Ferien (Ostern, Pfingsten).
	const ferienwochen = $derived(abfrageWochenImPlan(anzahl, start));
	const ferienLuecke = $derived(ferienLueckeImPlan(anzahl, start));
	const abfrage = $derived(offeneAbfrage());
	const abfrageStand = $derived(abfrageStandJetzt());
	const erinnernMoeglich = $derived(darfAbfrageErinnern());
	const ferienHinweise = $derived(entwurf ? entwurfFerienHinweise() : []);
	const nichtMoeglich = 'Das war nicht möglich.';
	function ferienNeu(e: FerienEingabe): boolean {
		const r = ferienErgaenzen(e);
		if (r) melden('Ferien ergänzt.', { rueckgaengig: r.umkehr });
		return !!r;
	}
	function ferienGeaendert(id: string, e: FerienEingabe): boolean {
		const u = ferienAendern(id, e);
		if (u) melden('Ferien gespeichert.', { rueckgaengig: u });
		return !!u;
	}
	function ferienWeg(id: string) {
		const u = ferienEntfernen(id);
		melden(u ? 'Ferien entfernt.' : nichtMoeglich, u ? { rueckgaengig: u } : undefined);
	}
	function ferienZurueck() {
		const u = ferienZuruecksetzen();
		melden(
			u ? 'Hinterlegte Ferien gelten wieder.' : 'Es gelten schon die hinterlegten Ferien.',
			u ? { rueckgaengig: u } : undefined
		);
	}
	function ferienFragen(frist: string): boolean {
		const u = abfrageStarten(frist, anzahl, start);
		if (u) melden('Die Familien sind gefragt.', { rueckgaengig: u });
		return !!u;
	}
	function erinnern() {
		melden(abfrageErinnern() ? 'Erinnert.' : nichtMoeglich);
	}
	function beenden() {
		const u = abfrageBeenden();
		melden(u ? 'Abfrage beendet.' : nichtMoeglich, u ? { rueckgaengig: u } : undefined);
	}

	// P9c: Titelblatt als Vorschau, Titel (leer = aus dem Kirchenjahr) und Gruß.
	const beginnTage = $derived(entwurfWochen.map((w) => w.beginn).sort());
	const autoTitel = $derived(ausgabeTitel(beginnTage));
	const titelText = $derived(demo.minisEntwurfText.titel ?? '');
	const grussText = $derived(demo.minisEntwurfText.gruss ?? '');
	const vorschauTitel = $derived(titelText.trim() || autoTitel);
	const textSetzen = (titel: string, gruss: string) => entwurfTextSetzen({ titel, gruss });

	// Hinweise je Woche live: Ziel ist die Größe des Teams, das dran ist (`entwurfsHinweise`).
	const mitHinweis = $derived(entwurfWochen.filter((w) => entwurfsHinweise(w).length > 0).length);
	const verhindert = (id: string, beginn: string) =>
		verhindertInWoche(planZeitraeume(), id, beginn);

	// Seit dem Vorschlag geändert (die Teams sind eingefroren)?
	const abweichung = $derived(entwurfAbweichungen());
	const gesperrt = $derived(abweichung.ohneTeam.length > 0 || abweichung.keinMini.length > 0);
	const abweichungsPunkte = $derived([
		...(abweichung.ohneTeam.length
			? [
					`${liste(abweichung.ohneTeam)} ${abweichung.ohneTeam.length > 1 ? 'stehen' : 'steht'} in keinem Team.`
				]
			: []),
		...(abweichung.keinMini.length
			? [
					abweichung.keinMini.length === 1
						? 'Ein Kind im Entwurf ist kein Mini mehr.'
						: `${abweichung.keinMini.length} Kinder im Entwurf sind keine Minis mehr.`
				]
			: []),
		...abweichung.getrennt.map(
			(g) => `${liste(g)} sind Geschwister, stehen aber in verschiedenen Teams.`
		),
		...(abweichung.merkmale.length
			? [`Obermini oder „in Vorbereitung“ geändert bei ${liste(abweichung.merkmale)}.`]
			: [])
	]);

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
		/** Rückmeldung am Bestätigen-Knopf, passend zur Handlung. */
		art: RueckArt;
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
			art: 'plan',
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
			art: 'loeschen',
			gefaehrlich: true,
			aktion: () => {
				const umkehr = entwurfVerwerfen();
				if (umkehr) melden('Entwurf verworfen.', { rueckgaengig: umkehr });
			}
		});
	}
	function veroeffentlichenFragen() {
		if (!entwurf) return;
		if (gesperrt) {
			fragen({
				titel: 'Erst neu vorschlagen',
				text: 'So lässt sich der Plan nicht veröffentlichen: Die Teams passen nicht mehr zu den Minis. Ein neuer Vorschlag bezieht alle ein, deine Änderungen am Entwurf gehen dabei verloren.',
				punkte: abweichungsPunkte,
				knopf: 'Neu vorschlagen',
				art: 'plan',
				gefaehrlich: true,
				aktion: () => {
					const umkehr = entwurfErstellen(start, anzahl);
					if (umkehr) melden('Neu vorgeschlagen.', { rueckgaengig: umkehr });
				}
			});
			return;
		}
		const wochen = entwurfWochen.length;
		const ab = entwurf.ab;
		const bis = wochenEnde(entwurfWochen[wochen - 1].beginn);
		fragen({
			titel: 'Plan veröffentlichen?',
			text: 'Der Plan gilt dann so, wie er hier steht.',
			punkte: [
				`Titel: „${vorschauTitel}“`,
				`${wochen} Wochen: ${tagLang(ab)} bis ${tagLang(bis)}`,
				mitHinweis === 0
					? 'Keine Woche mit Hinweis'
					: mitHinweis === 1
						? '1 Woche mit Hinweis'
						: `${mitHinweis} Wochen mit Hinweis`,
				...abweichungsPunkte.map((p) => `Seit dem Vorschlag: ${p}`),
				'Familien sehen den Plan sofort und bekommen eine Benachrichtigung.'
			],
			knopf: 'Veröffentlichen',
			art: 'verteilen',
			aktion: () => {
				if (planVeroeffentlichen({ titel: titelText, gruss: grussText })) {
					melden(`Veröffentlicht: Minis-Plan ab ${tagLang(ab)}.`);
					feiern();
				} else melden('Veröffentlichen hat nicht geklappt. Bitte den Entwurf prüfen.');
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
		else
			melden(
				`${name(verschiebenMini)} ließ sich nicht verschieben. Bitte ein anderes Team wählen.`
			);
	}
	const verschiebbar = $derived((entwurf?.teams.length ?? 0) >= 2);

	// Dialog „Anpassen“: Häkchen je Mini oder „Woche für alle“, Hinweise live.
	let anpassenOffen = $state(false);
	let anpassenWoche = $state<Dienstwoche | null>(null);
	let auswahl = $state<string[]>([]);
	let fuerAlle = $state(false);
	// Leere Auswahl ohne „für alle“: erst nach einem zweiten Tippen übernehmen (K4).
	let leerGefragt = $state(false);
	const anpassenHinweise = $derived(
		anpassenWoche && !fuerAlle ? entwurfsHinweise({ id: anpassenWoche.id, minis: auswahl }) : []
	);
	const leerUebernehmen = $derived(!fuerAlle && auswahl.length === 0);
	function anpassenOeffnen(w: Dienstwoche) {
		anpassenWoche = w;
		auswahl = [...w.minis];
		fuerAlle = !!w.alle;
		leerGefragt = false;
		anpassenOffen = true;
	}
	function umschalten(id: string, an: boolean) {
		auswahl = an ? [...auswahl, id] : auswahl.filter((x) => x !== id);
		leerGefragt = false;
	}
	function anpassenPruefen(): boolean {
		if (!leerUebernehmen || leerGefragt) return true;
		leerGefragt = true;
		return false;
	}
	function anpassen() {
		if (!anpassenWoche) return;
		const umkehr = wocheAnpassen(anpassenWoche.id, auswahl, fuerAlle);
		if (umkehr)
			melden(`Woche ${wochenZeitraum(anpassenWoche.beginn)} angepasst.`, { rueckgaengig: umkehr });
	}
	const alphabetisch = $derived(minisSortiert(minis));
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

<!-- Marke für Minis, die laut Abwesenheit in dieser Woche nicht können. -->
{#snippet kannNicht()}
	<span class="verhindert"><Icon name="triangle-alert" groesse="0.9em" /> abwesend</span>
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
			<ErfolgKnopf art="plan" ansage="Vorschlag erstellt" variante="haupt" onaktion={erstellen}
				>Vorschlag erstellen</ErfolgKnopf
			>
		</div>
	{/if}
</section>

<section class="ferien-teil" aria-labelledby="ferien-{uid}">
	<h2 class="abschnitt" id="ferien-{uid}">Ferien</h2>
	<div class="ferien-raster" class:mit-abfrage={!!abfrage || ferienwochen.length > 0}>
		<FerienPflege
			{ferien}
			von={zeitraum.von}
			bis={zeitraum.bis}
			luecke={ferienLuecke}
			onergaenzen={ferienNeu}
			onaendern={ferienGeaendert}
			onentfernen={ferienWeg}
			onzuruecksetzen={ferienZurueck}
		/>
		<FerienAbfrageLeitung
			wochen={ferienwochen}
			erster={zeitraum.von}
			{heute}
			{abfrage}
			stand={abfrageStand}
			darfErinnern={erinnernMoeglich}
			onstarten={ferienFragen}
			onbeenden={beenden}
			onerinnern={erinnern}
		/>
	</div>
</section>

{#if entwurf}
	{#if abweichungsPunkte.length}
		<div class="abweichung">
			<InfoBox art="achtung" titel="Seit dem Vorschlag hat sich bei den Minis etwas geändert">
				<ul class="punkte">
					{#each abweichungsPunkte as p (p)}<li>{p}</li>{/each}
				</ul>
				{#if gesperrt}
					<p class="dialog-text">Veröffentlichen geht erst nach einem neuen Vorschlag.</p>
				{/if}
			</InfoBox>
			<div><Knopf onclick={neuFragen}>Neu vorschlagen</Knopf></div>
		</div>
	{/if}

	<h2 class="abschnitt">Teams</h2>
	{#if verschiebbar}
		<p class="leise">Tippe auf einen Namen, um ihn in ein anderes Team zu verschieben.</p>
	{:else}
		<p class="leise">Es gibt nur ein Team, darum lässt sich niemand verschieben.</p>
	{/if}
	{#if ferienHinweise.length}
		<span class="pillen">
			{#each ferienHinweise as h (h.team)}<span class="pille"
					><Icon name="triangle-alert" groesse="0.9em" /> {ferienHinweisText(h)}</span
				>{/each}
		</span>
	{/if}
	<ul class="teams">
		{#each entwurf.teams as team, t (t)}
			<li class="karte team">
				<h3>
					Team {t + 1}
					<span class="zahl">· {minisZahl(fix(team).length)}</span>
				</h3>
				<ul class="namen">
					{#each geordnet(team) as id (id)}
						<li>
							{#if verschiebbar}
								<button
									type="button"
									class="name-knopf"
									aria-label="{name(id)}{istObermini(id) ? ' (Obermini)' : ''}{inVorbereitung(id)
										? ' (in Vorbereitung)'
										: ''} aus Team {t + 1} verschieben"
									onclick={() => verschiebenOeffnen(id)}>{@render person(id)}</button
								>
							{:else}
								<span class="name-fest">{@render person(id)}</span>
							{/if}
						</li>
					{/each}
				</ul>
			</li>
		{/each}
	</ul>

	<section class="vorschau" aria-labelledby="vorschau-{uid}">
		<h2 class="abschnitt" id="vorschau-{uid}">So sehen es die Familien</h2>
		<AusgabeHeft
			titel={vorschauTitel}
			ebene={3}
			beginn={start}
			ende={wochenEnde(entwurfWochen.at(-1)?.beginn ?? start)}
			anzahl={entwurfWochen.length}
			zeit={leitendeZeit(beginnTage)}
			gruss={grussText.trim() || undefined}
		/>
		<div class="felder beschriftung">
			<div class="feld">
				<label for="titel-{uid}">Titel</label>
				<input
					id="titel-{uid}"
					type="text"
					value={titelText}
					placeholder={autoTitel}
					maxlength={TITEL_MAX}
					aria-describedby="titel-hilfe-{uid}"
					oninput={(e) => textSetzen(e.currentTarget.value, grussText)}
				/>
				<span class="hilfe" id="titel-hilfe-{uid}"
					>Leer lassen: „{autoTitel}“ aus dem Kirchenjahr.</span
				>
			</div>
			<div class="feld">
				<label for="gruss-{uid}">Gruß an die Familien</label>
				<textarea
					id="gruss-{uid}"
					rows="2"
					maxlength={GRUSS_MAX}
					value={grussText}
					aria-describedby="gruss-hilfe-{uid}"
					oninput={(e) => textSetzen(titelText, e.currentTarget.value)}></textarea>
				<span class="hilfe" id="gruss-hilfe-{uid}"
					>Keine Gesundheits- oder Familiendaten. {grussText.length}/{GRUSS_MAX} Zeichen.</span
				>
			</div>
		</div>
	</section>

	<h2 class="abschnitt">Wochen</h2>
	<ul class="wochen">
		{#each entwurfWochen as w (w.id)}
			{@const feiertage = gottesdiensteDerWoche(gottesdienste, w.beginn).filter((g) => g.feiertag)}
			{@const hinweise = entwurfsHinweise(w)}
			{@const team = entwurf.teamJeWoche[w.id]}
			<li class="woche">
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
					{#if istFerienwocheJetzt(w.beginn)}<span class="ferien-marke"
							><Icon name="calendar-days" groesse="0.9em" /> Ferien</span
						>{/if}
				</div>
				<div class="woche-inhalt">
					{#if w.alle}
						<span class="alle">Wir bitten alle Minis zu ministrieren.</span>
					{:else if w.minis.length}
						<span class="wer"
							>{#each fix(w.minis) as id, i (id)}{i ? ', ' : ''}{@render person(
									id
								)}{#if verhindert(id, w.beginn)}{@render kannNicht()}{/if}{/each}{#each neu(w.minis) as id (id)}&nbsp;{@render person(
									id
								)}{#if verhindert(id, w.beginn)}{@render kannNicht()}{/if}{/each}</span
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
				</div>
				<button
					type="button"
					class="icon-knopf"
					aria-label="Woche {wochenZeitraum(w.beginn)} anpassen"
					title="Anpassen"
					onclick={() => anpassenOeffnen(w)}><Icon name="pencil" groesse={18} /></button
				>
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
	rueckmeldung="plan"
	titel="Zeitraum ändern"
	groesse="mittel"
	icon="calendar-days"
	bestaetigenText={entwurf ? 'Neu vorschlagen' : 'Übernehmen'}
	pruefen={aendernPruefen}
	onbestaetigen={aendernUebernehmen}
>
	<div class="felder">
		<label class="feld">
			<span>Erste Woche (Sonntag)</span>
			<input type="date" bind:value={startEingabe} min={minimum} />
		</label>
		<div class="feld">
			<span aria-hidden="true">Anzahl Wochen</span>
			<Klappwahl
				aria-label="Anzahl Wochen"
				art="feld"
				wert={String(anzahlEingabe)}
				optionen={Array.from({ length: WOCHEN_MAX - WOCHEN_MIN + 1 }, (_, i) => WOCHEN_MIN + i).map(
					(n) => ({ wert: String(n), text: `${n} Wochen` })
				)}
				onwahl={(w) => (anzahlEingabe = Number(w))}
			/>
		</div>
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
	rueckmeldung="verschieben"
	titel="{name(verschiebenMini)} in Team … verschieben"
	groesse="mittel"
	icon="arrow-left-right"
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
	rueckmeldung="plan"
	titel="Woche {anpassenWoche ? wochenZeitraum(anpassenWoche.beginn) : ''} anpassen"
	groesse="mittel"
	icon="users"
	bestaetigenText={leerGefragt && leerUebernehmen ? 'Leer übernehmen' : 'Übernehmen'}
	pruefen={anpassenPruefen}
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
				{fix(auswahl).length === 1 ? '1 fixer Mini' : `${fix(auswahl).length} fixe Minis`} gewählt{anpassenHinweise.length
					? `: ${anpassenHinweise.map((h) => hinweisText[h]).join(', ')}`
					: ', alles passt.'}
			</p>
			{#if leerGefragt && leerUebernehmen}
				<p class="fehler" role="alert">
					Diese Woche ist dann leer: Niemand ist eingeteilt. Wenn alle kommen sollen, „Woche für
					alle“ einschalten. Sonst noch einmal auf „Leer übernehmen“ tippen.
				</p>
			{/if}
			<fieldset class="haekchen">
				<legend>Wer ist in dieser Woche dran?</legend>
				{#each alphabetisch as m (m.id)}
					<label class="wahl">
						<input
							type="checkbox"
							checked={auswahl.includes(m.id)}
							onchange={(e) => umschalten(m.id, e.currentTarget.checked)}
						/>
						<span
							>{@render person(
								m.id
							)}{#if verhindert(m.id, woche.beginn)}{@render kannNicht()}{/if}</span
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
		rueckmeldung={frage.art}
		titel={frage.titel}
		groesse="klein"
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
	.teams {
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
	}
	/* Wochen als kompakte Zeilen wie im Reiter „Plan“: Zeitraum, Namen, Stift. */
	.wochen {
		list-style: none;
		margin: var(--abstand-3) 0 0;
		padding: 0;
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		max-width: 960px;
	}
	.woche {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		grid-template-areas: 'kopf knopf' 'inhalt knopf';
		align-items: center;
		gap: 2px var(--abstand-2);
		padding: var(--abstand-2) var(--abstand-2) var(--abstand-2) var(--abstand-4);
		border-top: 1px solid var(--farbe-linie);
	}
	.woche:first-child {
		border-top: none;
	}
	.woche-kopf {
		grid-area: kopf;
	}
	.woche-inhalt {
		grid-area: inhalt;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 2px var(--abstand-2);
		min-width: 0;
	}
	.woche .icon-knopf {
		grid-area: knopf;
	}
	@media (min-width: 760px) {
		.woche {
			grid-template-columns: 15rem minmax(0, 1fr) auto;
			grid-template-areas: 'kopf inhalt knopf';
		}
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
		transition:
			background-color 0.15s,
			color 0.15s;
	}
	.icon-knopf:is(:hover, :focus-visible) {
		background: var(--zweit-flaeche);
		color: var(--text);
	}
	/* Nicht verschiebbar (nur ein Team): sieht bewusst nicht wie ein Knopf aus. */
	.name-fest {
		padding: var(--abstand-1) var(--abstand-3);
		border-radius: var(--radius-pille);
		background: var(--zweit-flaeche);
		font-weight: 700;
		display: inline-flex;
		align-items: center;
	}
	.abweichung {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		margin-top: var(--abstand-4);
		max-width: 720px;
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
		font-weight: 700;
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
		color: var(--text-stark);
	}
	/* P9f2b §2.1: Marke „Ferien“ an der Woche. */
	.ferien-marke {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-size: var(--text-etikett);
		font-weight: 700;
		padding: 2px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--navigation) 12%, var(--flaeche));
		color: var(--text-stark);
	}
	.ferien-teil {
		container-type: inline-size;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		min-width: 0;
	}
	.ferien-raster {
		display: grid;
		gap: var(--abstand-3);
		align-items: start;
	}
	@container (min-width: 760px) {
		.ferien-raster.mit-abfrage {
			grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
		}
	}
	.wer {
		overflow-wrap: anywhere;
	}
	.alle {
		font-style: italic;
	}
	.feiertag {
		color: var(--farbe-wappen-rot);
		font-weight: 700;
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
	.vorschau {
		max-width: 960px;
	}
	.vorschau .abschnitt {
		margin-bottom: var(--abstand-3);
	}
	.beschriftung {
		margin-top: var(--abstand-3);
		max-width: 720px;
	}
	.hilfe {
		font-weight: 400;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.beschriftung input,
	textarea {
		font: inherit;
		font-weight: 400;
		min-height: 44px;
		padding: var(--abstand-2) var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		max-width: 100%;
	}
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
		font-weight: 700;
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
