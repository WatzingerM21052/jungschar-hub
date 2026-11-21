<script lang="ts">
	import { nachRolleUndName } from '#lib/minis/sortierung.ts';
	import { MINI_GELOESCHT, MINI_GELOESCHT_NAME } from '#lib/demo/minisLoeschen.svelte.ts';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import VorDienstEinstellung from './VorDienstEinstellung.svelte';
	import AbschiedDialog from './AbschiedDialog.svelte';
	import MinisStatus from './MinisStatus.svelte';
	import Zeile from '#lib/components/Zeile.svelte';
	import {
		abschiedFolgenJetzt,
		dankesblattDaten,
		darfVerabschieden,
		ehemalige,
		hoertAuf,
		kommtZurueck,
		offeneAbschiede,
		verabschieden
	} from '#lib/demo/minisAbschied.svelte.ts';
	import { abschiedFolgenText, tagMonat } from '#lib/minis/abschied.ts';
	import { gewandSetzen, vorDienstTextSetzen } from '#lib/demo/minisGewand.svelte.ts';
	import {
		GEWAND_MAX_ZEICHEN,
		GEWAND_MESSHINWEIS,
		GEWAND_VORSCHLAEGE,
		gewandGleich,
		gewandNormal,
		gewandText
	} from '#lib/minis/gewand.ts';
	import Auswahlfeld from '#lib/components/Auswahlfeld.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import { ich } from '#lib/demo/auswahl.svelte.ts';
	import {
		alleGottesdienste,
		alleMinis,
		alleMinisMitEhemaligen,
		ersatzVorschau,
		zeitraumEintragen,
		zeitraumLoeschen
	} from '#lib/demo/minisAktionen.svelte.ts';
	import {
		geschwisterLoesen,
		geschwisterVerbinden,
		geschwisterVon,
		handVerbunden,
		merkmalSetzen,
		type Merkmal
	} from '#lib/demo/minisPlanAktionen.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { formatTag, formatUhrzeit } from '#lib/format.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { minisZahl, type Mini } from '#lib/minis/dienstwochen.ts';
	import { einsaetzeJetzt } from '#lib/demo/minisAnwesenheit.svelte.ts';
	import {
		diensteJahrText,
		dienstZaehlung,
		durchschnitt,
		nichtDaText,
		vergleich,
		vergleichWort,
		type Vergleich
	} from '#lib/minis/gerechtigkeit.ts';
	import type { IconName } from '#lib/icons.ts';
	import { istVerwaltung } from '#lib/verwaltung/rechte.ts';

	/*
	 * Reiter „Minis“ im Leitungsraum (Rework P9b, Spez. §3): alle Minis mit
	 * ihren Merkmalen (Obermini, in Vorbereitung), Geschwistern und Zeiten, in
	 * denen sie nicht können. Merkmale gelten sofort, mit Rückgängig in der
	 * Meldung. Jede Aktion prüft selbst, ob das Konto den Plan führen darf.
	 */
	const uid = $props.id();
	const heute = demoStichtag(tagSchluessel(new Date()));

	/*
	 * Gerechtigkeit (P9f1, Spez. §2): je fixem Mini ein Balken mit den
	 * Diensten der letzten 12 Monate, relativ zum Höchstwert, mit feiner
	 * Markierung für den Durchschnitt. Wort und Icon sagen dasselbe wie der
	 * Balken. Sortierbar nach Name oder „seltener zuerst“.
	 */
	const zaehlung = $derived(einsaetzeJetzt());
	const dienste = $derived(dienstZaehlung(zaehlung));
	const schnitt = $derived(durchschnitt(dienste, alleMinis()));
	const hoechst = $derived(
		Math.max(
			1,
			...alleMinis()
				.filter((m) => !m.inVorbereitung)
				.map((m) => dienste.get(m.id) ?? 0)
		)
	);
	const vergleichIcon: Record<Vergleich, IconName> = {
		seltener: 'arrow-down',
		schnitt: 'equal',
		oefter: 'arrow-up'
	};
	type Sortierung = 'name' | 'seltener';
	let sortierung = $state<Sortierung>('name');
	const prozent = (n: number) => `${Math.round((n / hoechst) * 100)}%`;

	const minis = $derived(
		[...alleMinis()].sort(
			(a, b) =>
				(sortierung === 'seltener'
					? Number(!!a.inVorbereitung) - Number(!!b.inVorbereitung) ||
						(dienste.get(a.id) ?? 0) - (dienste.get(b.id) ?? 0)
					: nachRolleUndName(a, b)) || a.name.localeCompare(b.name, 'de')
		)
	);
	// P9f2b §3.3: Namen auch für Ehemalige.
	const namen = $derived(new Map(alleMinisMitEhemaligen().map((m) => [m.id, m.name])));
	const name = (id: string) =>
		id === MINI_GELOESCHT ? MINI_GELOESCHT_NAME : (namen.get(id) ?? 'Unbekannt');
	const oberminis = $derived(minis.filter((m) => m.obermini).length);
	const vorbereitung = $derived(minis.filter((m) => m.inVorbereitung).length);
	const zaehlerRest = $derived(
		`, davon ${oberminis} ${oberminis === 1 ? 'Obermini' : 'Oberminis'} und ${vorbereitung} in Vorbereitung`
	);
	const liste = (ids: readonly string[]) =>
		ids.length < 2 ? ids.join('') : `${ids.slice(0, -1).join(', ')} und ${ids.at(-1)}`;

	const geschwister = (id: string) => geschwisterVon(id).filter((x) => x !== id);
	/** Geschwister über das gemeinsame Eltern-Konto (lassen sich hier nicht trennen). */
	function kontoGeschwister(id: string): string[] {
		const konto = demo.kinder.find((k) => k.id === id)?.eltern[0];
		if (!konto) return [];
		return minis
			.filter((m) => m.id !== id && demo.kinder.find((k) => k.id === m.id)?.eltern[0] === konto)
			.map((m) => m.id);
	}
	const zeitraeumeVon = (id: string) =>
		demo.zeitraeume.filter((z) => z.miniId === id).sort((a, b) => a.von.localeCompare(b.von));
	const tagKurz = (tag: string) => formatTag(`${tag}T12:00`);

	const merkmalText: Record<Merkmal, string> = {
		obermini: 'Obermini',
		inVorbereitung: 'in Vorbereitung'
	};
	function merkmal(m: Mini, welches: Merkmal, wert: boolean) {
		const anderes = welches === 'obermini' ? m.inVorbereitung : m.obermini;
		if (wert && anderes) {
			melden(
				welches === 'obermini'
					? `${m.name} ist in Vorbereitung und kann darum kein Obermini sein.`
					: `${m.name} ist Obermini und kann darum nicht in Vorbereitung sein.`
			);
			return;
		}
		const umkehr = merkmalSetzen(m.id, welches, wert);
		if (umkehr)
			melden(
				wert
					? `${m.name} ist jetzt ${merkmalText[welches]}.`
					: `${m.name} ist nicht mehr ${merkmalText[welches]}.`,
				{ rueckgaengig: umkehr }
			);
	}

	// P9f2b §4.2: Klick auf den Namen (auch bei Ehemaligen) öffnet den Verlauf.
	const verlaufPfad = (id: string) => resolve('/leitung/minis/verlauf/[kind]', { kind: id });

	function eintraege(m: Mini) {
		return [
			m.obermini
				? { text: 'Kein Obermini mehr', aktion: () => merkmal(m, 'obermini', false) }
				: { text: 'Als Obermini markieren', aktion: () => merkmal(m, 'obermini', true) },
			m.inVorbereitung
				? { text: 'Nicht mehr in Vorbereitung', aktion: () => merkmal(m, 'inVorbereitung', false) }
				: { text: 'In Vorbereitung setzen', aktion: () => merkmal(m, 'inVorbereitung', true) },
			{ text: 'Geschwister verbinden …', aktion: () => verbindenOeffnen(m.id) },
			...(handVerbunden(m.id)
				? [{ text: 'Geschwister-Verbindung lösen', aktion: () => loesen(m.id), gefahr: true }]
				: []),
			{ text: 'Abwesenheiten', aktion: () => zeitOeffnen(m.id) },
			{ text: 'Gewandgröße ändern', aktion: () => gewandOeffnen(m.id) },
			{ text: 'Verlauf', aktion: () => goto(verlaufPfad(m.id)) },
			...abschiedEintraege(m.id)
		];
	}

	/*
	 * Abschied (P9f2b §3.2/§3.3): „Verabschieden …“ für aktive Minis ohne
	 * Abschied; mit bestätigtem Abschied, dessen Tag noch kommt, „Kommt
	 * zurück …“. Hat die Familie schon gemeldet, entscheidet die Leitung in
	 * „Bitte erledigen“. Ehemalige stehen eingeklappt unter der Liste.
	 */
	function abschiedEintraege(id: string) {
		if (darfVerabschieden(id))
			return [{ text: 'Verabschieden …', aktion: () => abschiedOeffnen(id) }];
		if (demo.minisMerkmale[id]?.ausgeschieden)
			return [{ text: 'Kommt zurück …', aktion: () => zurueckFragen(id) }];
		return [];
	}
	const gemeldet = $derived(new Set(offeneAbschiede().map((a) => a.miniId)));
	const ehemaligeListe = $derived(
		[...ehemalige()].sort((a, b) => a.name.localeCompare(b.name, 'de'))
	);
	let ehemaligeAuf = $state(false);
	let abschiedMini = $state('');
	let abschiedOffen = $state(false);
	let abschiedNr = $state(0);
	function abschiedOeffnen(id: string) {
		abschiedMini = id;
		abschiedNr += 1;
		abschiedOffen = true;
	}
	function folgenText(id: string, ab: string): string | null {
		const f = abschiedFolgenJetzt(id, ab);
		return f ? abschiedFolgenText(name(id), f) : null;
	}
	function verabschiedenSpeichern(id: string, ab: string): boolean {
		const umkehr = verabschieden(id, ab);
		if (umkehr)
			melden(
				ab > heute ? `${name(id)} hört ab ${tagMonat(ab)} auf.` : `${name(id)} ist verabschiedet.`,
				{ rueckgaengig: umkehr }
			);
		return !!umkehr;
	}
	let zurueckOffen = $state(false);
	let zurueckMini = $state('');
	function zurueckFragen(id: string) {
		zurueckMini = id;
		zurueckOffen = true;
	}
	function zurueckHolen() {
		const umkehr = kommtZurueck(zurueckMini);
		if (umkehr) melden(`${name(zurueckMini)} ist wieder dabei.`, { rueckgaengig: umkehr });
		else melden('Das war nicht möglich.');
	}

	/*
	 * Gewandgröße (P9f2b §1.1, P9f2c): Freitext mit Vorschlägen im Dialog
	 * (mittel). Leer = „nicht bekannt“. Unverändert (ohne Groß/Klein und
	 * Leerzeichen): Hinweis statt stillem Knopf.
	 */
	let gewandOffen = $state(false);
	let gewandMini = $state('');
	let gewandWahl = $state('');
	let gewandFehler = $state('');
	const gewandJetzt = (id: string) => demo.minisMerkmale[id]?.gewand;
	function gewandOeffnen(id: string) {
		gewandMini = id;
		const g = gewandJetzt(id);
		gewandWahl = g ?? '';
		gewandFehler = '';
		gewandOffen = true;
	}
	function gewandPruefen(): boolean {
		const g = gewandJetzt(gewandMini);
		const neu = gewandNormal(gewandWahl);
		gewandFehler =
			neu.length > GEWAND_MAX_ZEICHEN
				? `Höchstens ${GEWAND_MAX_ZEICHEN} Zeichen.`
				: (neu === '' ? g === undefined : gewandGleich(g, neu))
					? 'Das ist schon die eingetragene Größe.'
					: '';
		return !gewandFehler;
	}
	function gewandSpeichern() {
		const roh = gewandNormal(gewandWahl);
		const wahl = roh === '' ? null : roh;
		const umkehr = gewandSetzen(gewandMini, wahl);
		if (umkehr)
			melden(`Gewandgröße von ${name(gewandMini)}: ${gewandText(wahl ?? undefined)}.`, {
				rueckgaengig: umkehr
			});
		else melden('Das war nicht möglich.');
	}

	// Einstellung „Vor dem Dienst“ (P9f2b §1.2).
	function vorDienstSpeichern(t: string | null): boolean {
		const umkehr = vorDienstTextSetzen(t);
		if (umkehr)
			melden(t === null ? 'Standardtext gilt wieder.' : 'Gespeichert.', { rueckgaengig: umkehr });
		else melden('Das war nicht möglich.');
		return !!umkehr;
	}

	// Geschwister verbinden: Auswahl eines anderen Minis.
	let verbindenOffen = $state(false);
	let verbindenMini = $state('');
	let partner = $state('');
	const partnerAuswahl = $derived(
		minis.filter((m) => m.id !== verbindenMini && !geschwister(verbindenMini).includes(m.id))
	);
	function verbindenOeffnen(id: string) {
		verbindenMini = id;
		partner = '';
		verbindenOffen = true;
	}
	const verbindenPruefen = () => !!partner;
	function verbinden() {
		const umkehr = geschwisterVerbinden(verbindenMini, partner);
		if (umkehr)
			melden(`${name(verbindenMini)} und ${name(partner)} sind jetzt als Geschwister verbunden.`, {
				rueckgaengig: umkehr
			});
	}
	function loesen(id: string) {
		const umkehr = geschwisterLoesen(id);
		if (umkehr) melden(`Verbindung von ${name(id)} gelöst.`, { rueckgaengig: umkehr });
	}

	// „Wann kann {Name} nicht?“: Zeiträume eintragen und löschen.
	let zeitOffen = $state(false);
	let zeitMini = $state('');
	let von = $state('');
	let bis = $state('');
	let zeitFehler = $state('');
	const gottesdienste = $derived(alleGottesdienste());
	const vorschau = $derived(von && bis && zeitMini ? ersatzVorschau(zeitMini, von, bis) : []);
	function zeitOeffnen(id: string) {
		zeitMini = id;
		von = '';
		bis = '';
		zeitFehler = '';
		loeschenFrage = null;
		zeitOffen = true;
	}
	function zeitPruefen(): boolean {
		zeitFehler =
			!von || !bis
				? 'Bitte „von“ und „bis“ ausfüllen.'
				: von > bis
					? '„Bis“ darf nicht vor „von“ liegen.'
					: '';
		return !zeitFehler;
	}
	function zeitEintragen() {
		const ersatz = vorschau.length;
		const umkehr = zeitraumEintragen(zeitMini, von, bis);
		if (umkehr)
			melden(
				ersatz
					? `Eingetragen. Für ${ersatz === 1 ? '1 Gottesdienst' : `${ersatz} Gottesdienste`} wird Ersatz gesucht.`
					: 'Eingetragen.',
				{ rueckgaengig: umkehr }
			);
	}
	// Löschen fragt direkt in der Zeile nach: Ein Rückgängig in der Meldung wäre
	// hinter dem offenen Dialog nicht erreichbar (Fix-Runde W4).
	let loeschenFrage = $state<string | null>(null);
	function zeitLoeschen(id: string) {
		loeschenFrage = null;
		if (zeitraumLoeschen(id)) melden('Zeitraum gelöscht.');
	}

	// „Zur Verwaltung“ nur, wenn das Konto die Verwaltung auch öffnen darf.
	const verwaltung = $derived(demo.rolle === 'leitung' && istVerwaltung(ich()));
</script>

<p class="zaehler">
	<strong>{minisZahl(minis.length)}</strong>{zaehlerRest}
</p>

<p class="gezaehlt">
	<Icon name="circle-info" groesse={18} />
	<span
		>Gezählt werden die Gottesdienste der letzten 12 Monate. Wo abgehakt wurde, zählt, wer wirklich
		da war.</span
	>
</p>
<div class="sortierung" role="group" aria-label="Sortieren">
	<button
		type="button"
		class="pille"
		aria-pressed={sortierung === 'name'}
		onclick={() => (sortierung = 'name')}>Nach Name</button
	>
	<button
		type="button"
		class="pille"
		aria-pressed={sortierung === 'seltener'}
		onclick={() => (sortierung = 'seltener')}>Seltener zuerst</button
	>
</div>

<ul class="liste">
	{#each minis as m (m.id)}
		{@const g = geschwister(m.id)}
		{@const zeiten = zeitraeumeVon(m.id).length}
		{@const n = dienste.get(m.id) ?? 0}
		{@const nichtDa = zaehlung.get(m.id)?.nichtDa ?? 0}
		{@const v = vergleich(n, schnitt)}
		<li class="zeile">
			<div class="wer">
				<a class="name" href={verlaufPfad(m.id)} aria-label="Verlauf von {m.name}">{m.name}</a>
				<span class="marken">
					{#if m.obermini}<span class="marke obermini"
							><Icon name="shield-check" groesse="0.95em" /> Obermini</span
						>{/if}
					{#if m.inVorbereitung}<span class="marke vorbereitung">+ in Vorbereitung</span>{/if}
				</span>
				{#if g.length || zeiten}
					<span class="leise">
						{#if g.length}Geschwister: {liste(g.map(name))}{handVerbunden(m.id)
								? ' (von Hand verbunden)'
								: ''}{/if}{#if g.length && zeiten}
							·
						{/if}{#if zeiten}{zeiten === 1 ? '1 Abwesenheit' : `${zeiten} Abwesenheiten`}{/if}
					</span>
				{/if}
				<span class="leise">Gewand: {gewandText(demo.minisMerkmale[m.id]?.gewand)}</span>
				{#if hoertAuf(m.id)}
					<span class="abschied"
						><MinisStatus ton="wartet" text="Hört auf ab {tagMonat(hoertAuf(m.id)!)}" /></span
					>
				{:else if gemeldet.has(m.id)}
					<span class="abschied"><MinisStatus ton="wartet" text="Abschied gemeldet" /></span>
				{/if}
				{#if !m.inVorbereitung}
					<span class="gerecht">
						<span class="balken" aria-hidden="true"
							><span class="fuellung ist-{v}" style:width={prozent(n)}></span><span
								class="mittel"
								style:left={prozent(schnitt)}
							></span></span
						>
						<span class="dienste">{diensteJahrText(n)}</span>
						<span class="vergleich ist-{v}"
							><Icon name={vergleichIcon[v]} groesse="0.95em" />{vergleichWort[v]}</span
						>
						{#if nichtDa > 0}<span class="nicht-da">{nichtDaText(nichtDa)}</span>{/if}
					</span>
				{/if}
			</div>
			<MehrMenue bezeichnung={m.name} eintraege={eintraege(m)} />
		</li>
	{/each}
</ul>

{#if ehemaligeListe.length}
	<div class="ehemalige">
		<Zeile
			titel="Ehemalige ({ehemaligeListe.length})"
			aufgeklappt={ehemaligeAuf}
			onclick={() => (ehemaligeAuf = !ehemaligeAuf)}
		/>
		{#if ehemaligeAuf}
			<ul class="liste" aria-label="Ehemalige">
				{#each ehemaligeListe as m (m.id)}
					<li class="zeile">
						<div class="wer">
							<a class="name" href={verlaufPfad(m.id)} aria-label="Verlauf von {m.name}">{m.name}</a
							>
							<span class="marken"><MinisStatus ton="gut" text="Ehemalige*r Mini" /></span>
						</div>
						<MehrMenue
							bezeichnung={m.name}
							eintraege={[
								{ text: 'Verlauf', aktion: () => goto(verlaufPfad(m.id)) },
								...(dankesblattDaten(m.id)
									? [
											{
												text: 'Dankesblatt drucken',
												aktion: () => goto(resolve('/minis/danke/[kind]', { kind: m.id }))
											}
										]
									: []),
								{ text: 'Kommt zurück …', aktion: () => zurueckFragen(m.id) }
							]}
						/>
					</li>
				{/each}
			</ul>
		{/if}
	</div>
{/if}

<InfoBox>
	{#if verwaltung}
		Neue Minis kommen über die Kinder-Verwaltung dazu: Kind anlegen bzw. der Gruppe „Minis“
		zuordnen.
		<a href={resolve('/leitung/verwaltung')}>Zur Verwaltung</a>
	{:else}
		Neue Minis trägt die Jungschar-Verwaltung ein (Gruppe „Minis“).
	{/if}
</InfoBox>

<section class="einstellungen" aria-labelledby="einstellungen-{uid}">
	<h2 class="ueberzeile" id="einstellungen-{uid}">Einstellungen</h2>
	<h3 class="unter">Vor dem Dienst</h3>
	<p class="leise">
		Diese Karte sehen die Familien ab dem Sonntag vor ihrer Dienstwoche, mit Gewandgröße und
		Obermini.
	</p>
	<VorDienstEinstellung text={demo.minisVorDienstText} onspeichern={vorDienstSpeichern} />
</section>

{#if abschiedMini}
	{@const id = abschiedMini}
	{#key abschiedNr}
		<AbschiedDialog
			bind:offen={abschiedOffen}
			name={name(id)}
			fuer="leitung"
			{heute}
			folgen={(ab) => folgenText(id, ab)}
			onmelden={(e) => verabschiedenSpeichern(id, e.ab)}
		/>
	{/key}
{/if}

<Bestaetigung
	bind:offen={zurueckOffen}
	titel="{name(zurueckMini)} kommt zurück?"
	bestaetigenText="Kommt zurück"
	onbestaetigen={zurueckHolen}
>
	{name(zurueckMini)} ist wieder aktiver Mini. Die Einteilungen im Plan kommen nicht automatisch zurück.
</Bestaetigung>

<Bestaetigung
	bind:offen={gewandOffen}
	titel="Gewandgröße von {name(gewandMini)}"
	groesse="mittel"
	icon="shirt"
	erklaerung={GEWAND_MESSHINWEIS}
	bestaetigenText="Speichern"
	pruefen={gewandPruefen}
	onbestaetigen={gewandSpeichern}
>
	<div class="felder">
		<Feld
			id="gewand-groesse"
			label="Größe"
			hilfe="Länge in cm, Größe oder Nummer, z. B. 140, M oder 2. Leer lassen = nicht bekannt."
			fehler={gewandFehler}
		>
			{#snippet children(a)}
				<Auswahlfeld
					{...a}
					vorschlaege={GEWAND_VORSCHLAEGE}
					listeName="Gewandgrößen"
					maxlength={GEWAND_MAX_ZEICHEN}
					placeholder="nicht bekannt"
					bind:wert={gewandWahl}
					oneingabe={() => (gewandFehler = '')}
				/>
			{/snippet}
		</Feld>
	</div>
</Bestaetigung>

<Bestaetigung
	bind:offen={verbindenOffen}
	titel="Geschwister von {name(verbindenMini)} verbinden"
	groesse="mittel"
	icon="users"
	bestaetigenText="Verbinden"
	pruefen={verbindenPruefen}
	onbestaetigen={verbinden}
>
	<div class="felder">
		<p class="dialog-text">
			Geschwister dienen immer im selben Team. Für Geschwister mit gemeinsamem Eltern-Konto passiert
			das von selbst.
		</p>
		<label class="feld">
			<span>Geschwister</span>
			<select bind:value={partner}>
				<option value="" disabled>Bitte wählen</option>
				{#each partnerAuswahl as p (p.id)}
					<option value={p.id}>{p.name}</option>
				{/each}
			</select>
		</label>
		{#if kontoGeschwister(verbindenMini).length}
			<InfoBox>
				Mit {liste(kontoGeschwister(verbindenMini).map(name))} über das Eltern-Konto verbunden. Das lässt
				sich hier nicht trennen.
			</InfoBox>
		{/if}
	</div>
</Bestaetigung>

<Bestaetigung
	bind:offen={zeitOffen}
	titel="Abwesenheiten von {name(zeitMini)}"
	groesse="mittel"
	icon="calendar-x"
	bestaetigenText="Eintragen"
	pruefen={zeitPruefen}
	onbestaetigen={zeitEintragen}
>
	<div class="felder">
		{#if zeitraeumeVon(zeitMini).length}
			<ul class="zeitraeume">
				{#each zeitraeumeVon(zeitMini) as z (z.id)}
					{@const zeitraum = `${tagKurz(z.von)} bis ${tagKurz(z.bis)}`}
					<li>
						<span>{zeitraum}</span>
						{#if loeschenFrage === z.id}
							<span class="nachfrage" role="group" aria-label="Abwesenheit {zeitraum} löschen?">
								<strong>Wirklich löschen?</strong>
								<Knopf
									variante="gefahr"
									aria-label="Abwesenheit {zeitraum} löschen"
									onclick={() => zeitLoeschen(z.id)}>Löschen</Knopf
								>
								<Knopf variante="leise" onclick={() => (loeschenFrage = null)}>Abbrechen</Knopf>
							</span>
						{:else}
							<button
								type="button"
								class="icon-knopf"
								aria-label="Abwesenheit {zeitraum} löschen …"
								onclick={() => (loeschenFrage = z.id)}><Icon name="x" groesse={18} /></button
							>
						{/if}
					</li>
				{/each}
			</ul>
		{:else}
			<p class="dialog-text">Noch keine Abwesenheit eingetragen.</p>
		{/if}
		<div class="von-bis">
			<label class="feld">
				<span>Von</span>
				<input id="von-{uid}" type="date" bind:value={von} min={heute} />
			</label>
			<label class="feld">
				<span>Bis</span>
				<input type="date" bind:value={bis} min={von || heute} />
			</label>
		</div>
		{#if zeitFehler}<p class="fehler" role="alert">{zeitFehler}</p>{/if}
		{#if vorschau.length}
			<InfoBox art="achtung" titel="Dafür wird Ersatz gesucht">
				<ul class="ersatz">
					{#each vorschau as v (v.id)}
						{@const gd = gottesdienste.find((x) => x.id === v.gottesdienstId)}
						{#if gd}<li>{formatTag(gd.start)} · {formatUhrzeit(gd.start)} · {gd.titel}</li>{/if}
					{/each}
				</ul>
			</InfoBox>
		{/if}
	</div>
</Bestaetigung>

<style>
	.zaehler {
		margin: 0 0 var(--abstand-3);
	}
	.abschied {
		flex-basis: 100%;
	}
	.ehemalige {
		max-width: 720px;
		margin: 0 0 var(--abstand-4);
	}
	.ehemalige .liste {
		margin-top: var(--abstand-2);
	}
	.gezaehlt {
		display: flex;
		align-items: flex-start;
		gap: var(--abstand-2);
		margin: 0 0 var(--abstand-3);
		max-width: 720px;
		color: var(--text-leise);
		font-size: 14px;
	}
	.gezaehlt :global(svg) {
		flex-shrink: 0;
		margin-top: 1px;
		color: var(--akzent-dunkel);
	}
	.sortierung {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
		margin: 0 0 var(--abstand-3);
	}
	.pille {
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.15s,
			border-color 0.15s;
	}
	.pille:hover {
		border-color: var(--akzent);
	}
	.pille[aria-pressed='true'] {
		background: var(--navigation);
		border-color: var(--navigation);
		color: var(--flaeche);
	}
	/* Gerechtigkeit (P9f1, Spez. §2): Balken, Zahl, Wort mit Icon. */
	.gerecht {
		flex-basis: 100%;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-1) var(--abstand-2);
		font-size: 14px;
	}
	.balken {
		position: relative;
		flex: 0 0 120px;
		height: 8px;
		border-radius: var(--radius-pille);
		background: var(--zweit-flaeche);
		overflow: visible;
	}
	.fuellung {
		position: absolute;
		inset: 0 auto 0 0;
		border-radius: var(--radius-pille);
		background: var(--akzent);
	}
	.fuellung.ist-seltener {
		background: var(--akzent-dunkel);
	}
	.fuellung.ist-oefter {
		background: var(--hinweis-text);
	}
	.mittel {
		position: absolute;
		top: -3px;
		bottom: -3px;
		width: 2px;
		margin-left: -1px;
		background: var(--text);
		border-radius: 1px;
	}
	.dienste {
		color: var(--text);
	}
	.vergleich {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 2px var(--abstand-2);
		border-radius: var(--radius-pille);
		font-size: var(--text-etikett);
		font-weight: 700;
		background: var(--zweit-flaeche);
		color: var(--text-leise);
	}
	.vergleich.ist-seltener {
		background: var(--farbe-petrol-50);
		color: var(--akzent-dunkel);
	}
	.vergleich.ist-oefter {
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
	}
	.nicht-da {
		color: var(--text-leise);
		font-size: var(--text-etikett);
	}
	.liste {
		list-style: none;
		margin: 0 0 var(--abstand-4);
		padding: 0;
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		max-width: 720px;
	}
	.zeile {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
		padding: var(--abstand-2) var(--abstand-2) var(--abstand-2) var(--abstand-4);
		border-top: 1px solid var(--farbe-linie);
	}
	.zeile:first-child {
		border-top: none;
	}
	.wer {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 2px var(--abstand-2);
		min-width: 0;
	}
	.name {
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	a.name {
		/* Ziel mindestens 44 px, ohne die Zeile höher zu machen als nötig. */
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		margin-block: -10px;
		color: var(--text);
		text-decoration: underline;
		text-decoration-color: var(--farbe-linie);
		text-underline-offset: 3px;
	}
	a.name:is(:hover, :focus-visible) {
		color: var(--akzent);
		text-decoration-color: currentColor;
	}
	.marken {
		display: inline-flex;
		flex-wrap: wrap;
		gap: var(--abstand-1);
	}
	.marke {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-size: var(--text-etikett);
		font-weight: 700;
		padding: 2px var(--abstand-2);
		border-radius: var(--radius-pille);
	}
	.marke.obermini {
		background: var(--akzent-hell);
		color: var(--navigation);
	}
	.marke.vorbereitung {
		background: var(--zweit-flaeche);
		color: var(--text-leise);
	}
	/* P9f2b: Einstellungen unter der Liste (Karte „Vor dem Dienst“). */
	.einstellungen {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		margin-top: var(--abstand-6);
	}
	.ueberzeile {
		margin: 0;
		font-family: var(--schrift-text);
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--akzent);
	}
	.unter {
		margin: var(--abstand-2) 0 0;
		font-size: var(--text-h3);
	}
	.einstellungen > .leise {
		margin: 0;
		max-width: 720px;
	}
	.leise {
		flex-basis: 100%;
		color: var(--text-leise);
		font-size: 14px;
		overflow-wrap: anywhere;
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
	.von-bis {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-3);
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
	.dialog-text {
		margin: 0;
	}
	.fehler {
		margin: 0;
		color: var(--warnung);
		font-weight: 600;
	}
	.zeitraeume {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.zeitraeume li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
		color: var(--text);
		border-top: 1px solid var(--farbe-linie);
	}
	.zeitraeume li:first-child {
		border-top: none;
	}
	.nachfrage {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: flex-end;
		gap: var(--abstand-1) var(--abstand-2);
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
	.ersatz {
		margin: 0;
		padding-left: 1.2em;
	}
</style>
