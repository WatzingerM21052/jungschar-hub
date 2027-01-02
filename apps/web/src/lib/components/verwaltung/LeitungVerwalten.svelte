<script lang="ts">
	import { gruppenEmoji } from '#lib/gruppe/symbol.ts';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import EinteilungAnlegen, {
		zeitraumText
	} from '#lib/components/verwaltung/EinteilungAnlegen.svelte';
	import RechteMarken from '#lib/components/verwaltung/RechteMarken.svelte';
	import RechteEinschraenken from '#lib/components/verwaltung/RechteEinschraenken.svelte';
	import { ich } from '#lib/demo/auswahl.svelte.ts';
	import {
		einteilungAnlegen,
		einteilungEntfernen,
		einteilungenVon
	} from '#lib/demo/einteilungAktionen.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import {
		adminHerabstufen,
		ursprungAbgeben,
		ursprungWeitergeben,
		weitererUrsprung,
		zumAdminErnennen,
		type UrsprungModus
	} from '#lib/demo/uebergabeAktionen.svelte.ts';
	import {
		glEntfernen,
		glErnennen,
		minisEntziehen,
		minisVergeben,
		personAnlegen,
		rolleNehmen,
		stufeSetzen
	} from '#lib/demo/verwaltungAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		GL_RECHTE,
		STUFE_TEXT,
		type Einteilung,
		type KontoArt,
		type Person,
		type Stufe,
		type Verwaltungsgruppe
	} from '#lib/verwaltung/modell.ts';
	import {
		istAdmin,
		istEingeschraenkt,
		istMinisVerantwortlich,
		istVerwaltung
	} from '#lib/verwaltung/rechte.ts';
	import { wortschatz } from '#lib/wortschatz.ts';

	/*
	 * Teil „Leitung“ der Verwaltung (Paket 5a, Spez. §1.1, §1.2): alle Personen
	 * mit Leitungsrolle, ihre Stufe und Gruppen. GL ernennen und entfernen
	 * dürfen Verantwortliche und Admin, Stufen ändern nur der Admin. Für einen
	 * selbst und für Admins gibt es kein Menü, außer für den Ursprungs-Admin
	 * bei anderen Admins (Paket 7: herabstufen, Ursprungs-Rolle weitergeben).
	 * „Person hinzufügen“ steht im Seitenkopf und öffnet über `neuOeffnen`.
	 *
	 * Paket 5b Task 6 (Spez. §1): Der Admin schränkt die Rechte einer GL ein
	 * (Marken mit Schloss), die Verwaltung teilt eine GL für eine Aktion ein.
	 * Einteilungen stehen als Marken an der Person, entfernen und neu einteilen
	 * (damit spätere Anmeldungen dazukommen) gehen über das ⋯-Menü.
	 */
	/** Wie `PERSON_NAME_MAX` in verwaltungAktionen.svelte.ts. */
	const NAME_MAX = 40;

	const uid = $props.id();
	const ichSelbst = $derived(ich());
	const admin = $derived(istAdmin(ichSelbst));
	const heute = demoStichtag(tagSchluessel(new Date()));

	const stufeText = STUFE_TEXT;

	const rolleText = (p: Person) => stufeText[p.stufe];
	const gesperrt = (p: Person) =>
		istEingeschraenkt(p)
			? GL_RECHTE.filter((r) => p.eingeschraenkt?.includes(r.recht)).map((r) => r.titel)
			: [];

	/** Termin zur Einteilung (`aktionId` ist die ID des Termins in `demo.termine`). */
	const terminVon = (e: Einteilung) => demo.termine.find((t) => t.id === e.aktionId);
	const aktionTitel = (e: Einteilung) => terminVon(e)?.titel ?? 'Aktion';
	// Die Marke zeigt die Tage der Aktion, nicht den Vorlauf (Paket 5c): `von`
	// liegt bis zu 30 Tage davor. Ohne Termin bleibt nur die Einteilung selbst.
	const markeText = (e: Einteilung) => {
		const t = terminVon(e);
		const zeitraum = t
			? zeitraumText(t.start.slice(0, 10), (t.ende ?? t.start).slice(0, 10))
			: zeitraumText(e.von, e.bis);
		return `${aktionTitel(e)} (${zeitraum})`;
	};

	const gruppenVon = (p: Person) => demo.gruppen.filter((g) => g.leitung.includes(p.id));
	const freieGruppen = (p: Person) => demo.gruppen.filter((g) => !g.leitung.includes(p.id));
	const gruppeText = (g: Verwaltungsgruppe) => `${gruppenEmoji(g.symbol)} ${g.name}`;

	/*
	 * Rework P12c (E-P12c-1): Suche in Name und Gruppenname, dazu eine Rolle
	 * als Filter. Die Zahlen an den Rollen zählen alle Personen, unabhängig von
	 * der Suche. „Minis“ zählt Stufe und Zusatzrolle, darum ist die Summe der
	 * Rollen größer als „Alle“.
	 */
	type Rolle = 'alle' | 'gl' | 'verantwortlich' | 'minis' | 'admin';
	const inRolle: Record<Rolle, (p: Person) => boolean> = {
		alle: () => true,
		gl: (p) => p.stufe === 'gl',
		verantwortlich: (p) => p.stufe === 'verantwortlich',
		minis: (p) => istMinisVerantwortlich(p),
		admin: (p) => p.stufe === 'admin'
	};
	const rollenNamen: Record<Rolle, string> = {
		alle: 'Alle',
		gl: 'GL',
		verantwortlich: 'Verantwortliche',
		minis: 'Minis',
		admin: 'Admin'
	};
	let rolle = $state<Rolle>('alle');
	let suche = $state('');
	const rollenOptionen = $derived(
		(Object.keys(rollenNamen) as Rolle[]).map((id) => ({
			id,
			label: `${rollenNamen[id]} (${demo.personen.filter(inRolle[id]).length})`
		}))
	);
	const klein = (t: string) => t.trim().toLocaleLowerCase('de-AT');
	const treffer = $derived.by(() => {
		const q = klein(suche);
		return demo.personen.filter(
			(p) =>
				inRolle[rolle](p) &&
				(!q || klein(p.name).includes(q) || gruppenVon(p).some((g) => klein(g.name).includes(q)))
		);
	});
	const gefiltert = $derived(!!suche.trim() || rolle !== 'alle');
	const leerSatz = $derived(
		suche.trim()
			? `Niemand passt zu „${suche.trim()}“${rolle === 'alle' ? '' : ` unter ${rollenNamen[rolle]}`}.`
			: `Niemand unter ${rollenNamen[rolle]}.`
	);

	let gewaehlt = $state<Person>();

	/** Menü nur für andere, nie für Admins; Verantwortliche ändert nur der Admin. */
	const mitMenue = (p: Person) =>
		istVerwaltung(ichSelbst) &&
		p.id !== ichSelbst.id &&
		p.stufe !== 'admin' &&
		(p.stufe === 'gl' || p.stufe === 'minis' || admin);

	/*
	 * Paket 7/7b: Ursprungs-Admins haben ein Menü bei anderen Admins ohne
	 * Ursprungs-Rolle: herabstufen oder die Ursprungs-Rolle weitergeben.
	 * Andere Ursprungs-Admins haben kein Menü, niemand nimmt einem anderen die
	 * Rolle. Beim eigenen Eintrag gibt es „abgeben“, wenn noch ein weiterer
	 * Ursprungs-Admin da ist.
	 */
	const mitAdminMenue = (p: Person) =>
		admin && !!ichSelbst.ursprung && p.id !== ichSelbst.id && p.stufe === 'admin' && !p.ursprung;
	const mitAbgebenMenue = (p: Person) =>
		p.id === ichSelbst.id && !!ichSelbst.ursprung && weitererUrsprung();

	/** Ein ⋯-Menü je Person: das passende der drei Menüs, sonst leer. */
	const menueVon = (p: Person) =>
		mitMenue(p)
			? eintraege(p)
			: mitAdminMenue(p)
				? adminEintraege(p)
				: mitAbgebenMenue(p)
					? abgebenEintraege()
					: [];

	/*
	 * Paket 1 (Wunschliste 30.11.): Personen anklickbar. Der Dialog zeigt
	 * Rolle mit Erklärung, Gruppen (Link zur Gruppe), Minis, Einteilungen,
	 * Rechte und ein verknüpftes Konto; dazu „Ändern“ (dieselben Einträge wie
	 * ⋯) und den Protokoll-Filter auf diese Person.
	 */
	let detailId = $state<string>();
	let detailOffen = $state(false);
	const detailPerson = $derived(demo.personen.find((p) => p.id === detailId));
	let detailAendern = $state(false);
	function detailOeffnen(id: string) {
		detailId = id;
		detailAendern = false;
		detailOffen = true;
	}
	const rollenBegriff = {
		gl: 'rolleGl',
		minis: 'rolleMinis',
		verantwortlich: 'rolleVerantwortlich',
		admin: 'rolleAdmin'
	} as const satisfies Record<Stufe, keyof typeof wortschatz>;
	const kontoArtText: Record<KontoArt, string> = {
		eltern: 'Elternkonto',
		jugend: 'Jugendkonto',
		mitglied: 'Mitgliedskonto'
	};
	const kontoVon = (p: Person) => demo.konten.find((k) => k.personId === p.id);

	let herabOffen = $state(false);
	let abgebenOffen = $state(false);

	// Weitergeben in zwei Schritten (Entscheidung 30.10.): 1. eigenen Namen und
	// den der Zielperson eintippen, eigenes Passwort eingeben; 2. wählen, ob
	// zusätzlich oder als Ersatz.
	let ursprungOffen = $state(false);
	let eigenerName = $state('');
	let zielName = $state('');
	let ursprungVersucht = $state(false);
	let passwort = $state('');
	let wahlOffen = $state(false);
	let modus = $state<UrsprungModus>();
	let wahlVersucht = $state(false);
	const eigenerFehler = $derived(
		ursprungVersucht && eigenerName.trim() !== ichSelbst.name
			? `Bitte tippe genau „${ichSelbst.name}“ ein.`
			: undefined
	);
	const zielNameFehler = $derived(
		ursprungVersucht && gewaehlt && zielName.trim() !== gewaehlt.name
			? `Bitte tippe genau „${gewaehlt.name}“ ein.`
			: undefined
	);
	const passwortFehler = $derived(
		ursprungVersucht && !passwort ? 'Bitte gib dein Passwort ein.' : undefined
	);
	const modusFehler = $derived(
		wahlVersucht && !modus ? 'Bitte wähle eine Möglichkeit.' : undefined
	);

	const adminEintraege = (p: Person) => [
		{
			text: 'Ursprungs-Rolle weitergeben…',
			aktion: () => {
				gewaehlt = p;
				eigenerName = '';
				zielName = '';
				ursprungVersucht = false;
				passwort = '';
				ursprungOffen = true;
			}
		},
		{
			text: 'Zur Verantwortlichen herabstufen…',
			aktion: () => {
				gewaehlt = p;
				herabOffen = true;
			},
			gefahr: true
		}
	];

	const abgebenEintraege = () => [
		{ text: 'Ursprungs-Rolle abgeben…', aktion: () => (abgebenOffen = true), gefahr: true }
	];

	function herabstufen() {
		if (!gewaehlt) return;
		if (adminHerabstufen(gewaehlt.id)) melden(`${gewaehlt.name} ist jetzt Verantwortliche*r.`);
		else melden('Das war nicht möglich.');
	}

	function ursprungPruefen(): boolean {
		ursprungVersucht = true;
		if (eigenerName.trim() !== ichSelbst.name) {
			document.getElementById(`ursprung-eigen-${uid}`)?.focus();
			return false;
		}
		if (!gewaehlt || zielName.trim() !== gewaehlt.name) {
			document.getElementById(`ursprung-name-${uid}`)?.focus();
			return false;
		}
		if (!passwort) {
			document.getElementById(`ursprung-passwort-${uid}`)?.focus();
			return false;
		}
		return true;
	}

	function zurWahl() {
		modus = undefined;
		wahlVersucht = false;
		wahlOffen = true;
	}

	function wahlPruefen(): boolean {
		wahlVersucht = true;
		if (modus) return true;
		document.getElementById(`ursprung-wahl-${uid}`)?.focus();
		return false;
	}

	function weitergeben() {
		if (!gewaehlt || !modus) return;
		const name = gewaehlt.name;
		const ok = ursprungWeitergeben(gewaehlt.id, eigenerName, zielName, passwort, modus);
		passwort = '';
		if (ok)
			melden(
				modus === 'ersetzen'
					? `${name} ist jetzt Ursprungs-Admin, du bist normaler Admin.`
					: `${name} ist jetzt zusätzlich Ursprungs-Admin.`
			);
		else melden('Das war nicht möglich.');
	}

	function abgeben() {
		if (ursprungAbgeben()) melden('Du bist jetzt normaler Admin.');
		else melden('Das war nicht möglich.');
	}

	// „Zum Admin machen…“ (Paket 7c): nur Ursprungs-Admins, sofort, mit Passwort.
	let ernennenOffen = $state(false);
	let ernennenPasswort = $state('');
	let ernennenVersucht = $state(false);
	const ernennenFehler = $derived(
		ernennenVersucht && !ernennenPasswort ? 'Bitte gib dein Passwort ein.' : undefined
	);
	/** Hat die gewählte Person einen offenen Antrag auf Admin-Übergabe? */
	const ernennenMitAntrag = $derived(
		!!gewaehlt &&
			demo.uebergaben.some(
				(a) => (a.status === 'entwurf' || a.status === 'laeuft') && a.zielId === gewaehlt?.id
			)
	);

	function ernennenPruefen(): boolean {
		ernennenVersucht = true;
		if (ernennenPasswort) return true;
		document.getElementById(`ernennen-passwort-${uid}`)?.focus();
		return false;
	}

	function ernennen() {
		if (!gewaehlt) return;
		const name = gewaehlt.name;
		const ok = zumAdminErnennen(gewaehlt.id, ernennenPasswort);
		ernennenPasswort = '';
		if (ok) melden(`${name} ist jetzt zusätzlich Admin.`);
		else melden('Das war nicht möglich.');
	}

	let zuweisenOffen = $state(false);
	let rolleOffen = $state(false);
	let rechteOffen = $state(false);
	let einteilenOffen = $state(false);

	// „Gruppe zuweisen…“
	let ziel = $state('');
	let zielVersucht = $state(false);
	const zielFehler = $derived(zielVersucht && !ziel ? 'Bitte wähle eine Gruppe.' : undefined);

	function eintraege(p: Person) {
		const frei = freieGruppen(p);
		return [
			...(frei.length
				? [
						{
							text: 'Gruppe zuweisen…',
							aktion: () => {
								gewaehlt = p;
								ziel = frei.length === 1 ? frei[0].id : '';
								zielVersucht = false;
								zuweisenOffen = true;
							}
						}
					]
				: []),
			...gruppenVon(p).map((g) => ({
				text: `Aus ${g.name} nehmen`,
				aktion: () => {
					if (glEntfernen(p.id, g.id))
						melden(`${p.name} leitet die Gruppe ${g.name} nicht mehr.`, {
							rueckgaengig: () => glErnennen(p.id, g.id)
						});
					else melden('Das war nicht möglich.');
				}
			})),
			...(p.stufe === 'gl'
				? [
						{
							text: 'Für eine Aktion einteilen…',
							aktion: () => {
								gewaehlt = p;
								einteilenOffen = true;
							}
						}
					]
				: []),
			...einteilungEintraege(p),
			// P0b: Zusatzrolle, nicht bei „nur Minis“ (dort ist sie die Stufe).
			...(p.stufe !== 'minis'
				? [
						p.minis
							? { text: 'Minis-Verantwortung entziehen', aktion: () => minis(p, false) }
							: { text: 'Minis-Verantwortung geben', aktion: () => minis(p, true) }
					]
				: []),
			...(admin && p.stufe === 'gl'
				? [
						{
							text: 'Rechte einschränken…',
							aktion: () => {
								gewaehlt = p;
								rechteOffen = true;
							}
						}
					]
				: []),
			...(admin && p.stufe === 'gl'
				? [{ text: 'Zu Verantwortlichen machen', aktion: () => stufe(p, 'verantwortlich') }]
				: []),
			...(admin && p.stufe === 'verantwortlich'
				? [{ text: 'Zur GL machen', aktion: () => stufe(p, 'gl') }]
				: []),
			...(admin && !!ichSelbst.ursprung && p.stufe === 'verantwortlich'
				? [
						{
							text: 'Zum Admin machen…',
							aktion: () => {
								gewaehlt = p;
								ernennenPasswort = '';
								ernennenVersucht = false;
								ernennenOffen = true;
							}
						}
					]
				: []),
			{
				text: 'Rolle nehmen…',
				aktion: () => {
					gewaehlt = p;
					rolleOffen = true;
				},
				gefahr: true
			}
		];
	}

	/**
	 * Je Einteilung „entfernen“ und „Neu einteilen“. Mit mehreren Einteilungen
	 * steht der Name der Aktion auch bei „Neu einteilen“, sonst wären die
	 * Einträge nicht zu unterscheiden.
	 */
	function einteilungEintraege(p: Person) {
		const liste = einteilungenVon(p.id);
		return liste.flatMap((e) => [
			{ text: `Einteilung ${aktionTitel(e)} entfernen`, aktion: () => entfernen(p, e) },
			{
				text: liste.length === 1 ? 'Neu einteilen' : `${aktionTitel(e)} neu einteilen`,
				aktion: () => neuEinteilen(p, e)
			}
		]);
	}

	function entfernen(p: Person, e: Einteilung) {
		const titel = aktionTitel(e);
		if (einteilungEntfernen(e.id)) melden(`${p.name} ist nicht mehr für ${titel} eingeteilt.`);
		else melden('Das war nicht möglich.');
	}

	/**
	 * Entfernen und neu anlegen, damit neue Anmeldungen dazukommen. Erst prüfen
	 * (auch die Stufe, wie `einteilungAnlegen`), dann entfernen: nie zuerst
	 * löschen und danach einen Fehler melden.
	 */
	function neuEinteilen(p: Person, e: Einteilung) {
		const termin = terminVon(e);
		if (p.stufe !== 'gl' || !termin || !termin.fuer?.length) {
			melden('Das war nicht möglich.');
			return;
		}
		// Derselbe Vorlauf wie vorher (Paket 5c), alte Einteilungen ohne Angabe: 0.
		if (!einteilungEntfernen(e.id) || !einteilungAnlegen(p.id, termin.id, e.vorlaufTage ?? 0)) {
			melden('Das war nicht möglich.');
			return;
		}
		melden(`${p.name} ist neu für ${termin.titel} eingeteilt.`);
	}

	function minis(p: Person, geben: boolean) {
		const ok = geben ? minisVergeben(p.id) : minisEntziehen(p.id);
		if (!ok) melden('Das war nicht möglich.');
		else
			melden(
				geben
					? `${p.name} ist jetzt auch Minis-Verantwortliche*r.`
					: `${p.name} ist nicht mehr Minis-Verantwortliche*r.`
			);
	}

	function stufe(p: Person, neu: 'gl' | 'verantwortlich') {
		if (stufeSetzen(p.id, neu)) melden(`${p.name} ist jetzt ${stufeText[neu]}.`);
		else melden('Das war nicht möglich.');
	}

	function zuweisenPruefen(): boolean {
		zielVersucht = true;
		if (ziel) return true;
		document.querySelector<HTMLInputElement>(`#zuweisen-${uid} input`)?.focus();
		return false;
	}

	function zuweisen() {
		if (!gewaehlt) return;
		const name = demo.gruppen.find((g) => g.id === ziel)?.name ?? ziel;
		if (glErnennen(gewaehlt.id, ziel)) melden(`${gewaehlt.name} leitet jetzt die Gruppe ${name}.`);
		else melden('Das war nicht möglich.');
	}

	function rolleWeg() {
		if (!gewaehlt) return;
		const name = gewaehlt.name;
		if (rolleNehmen(gewaehlt.id)) melden(`${name} hat keine Leitungsrolle mehr.`);
		else melden('Das war nicht möglich.');
	}

	// „Person hinzufügen“
	let neuOffen = $state(false);
	let neuName = $state('');
	let neuGruppe = $state('');
	let neuStufe = $state<'gl' | 'minis'>('gl');
	let neuVersucht = $state(false);
	const neuFehler = $derived.by(() => {
		if (!neuVersucht) return undefined;
		const n = neuName.trim();
		if (!n) return 'Bitte gib einen Namen ein.';
		if (n.length > NAME_MAX) return `Höchstens ${NAME_MAX} Zeichen.`;
		return undefined;
	});

	export function neuOeffnen() {
		neuName = '';
		neuGruppe = '';
		neuStufe = 'gl';
		neuVersucht = false;
		neuOffen = true;
	}

	function neuPruefen(): boolean {
		neuVersucht = true;
		const n = neuName.trim();
		if (n && n.length <= NAME_MAX) return true;
		document.getElementById(`neu-name-${uid}`)?.focus();
		return false;
	}

	function hinzufuegen() {
		const n = neuName.trim();
		const id = personAnlegen(n, neuStufe);
		if (!id) {
			melden('Das war nicht möglich.');
			return;
		}
		if (neuStufe === 'gl' && neuGruppe && glErnennen(id, neuGruppe)) {
			const g = demo.gruppen.find((x) => x.id === neuGruppe);
			melden(`${n} hinzugefügt und leitet jetzt die Gruppe ${g?.name ?? neuGruppe}.`);
		} else {
			melden(`${n} hinzugefügt.`);
		}
	}
</script>

<div class="filter">
	<div class="suche">
		<label class="unsichtbar" for="l-suche-{uid}">Leitung durchsuchen</label>
		<Icon name="search" groesse={18} />
		<input
			id="l-suche-{uid}"
			type="search"
			placeholder="Name oder Gruppe"
			autocomplete="off"
			bind:value={suche}
		/>
	</div>
	<div class="rollen-filter">
		<!-- Design-Runde B2 (L-43, L-44, L-52): was die Rollen dürfen, warum ⋯ fehlt. -->
		<Erklaerung begriff="rollen">
			<dl class="rollen">
				{#each ['rolleGl', 'rolleMinis', 'rolleVerantwortlich', 'rolleAdmin', 'ursprungsAdmin'] as const as s (s)}
					<div>
						<dt>{wortschatz[s].name}</dt>
						<dd>{wortschatz[s].erklaerung}</dd>
					</div>
				{/each}
			</dl>
		</Erklaerung>
		<Umschalter bezeichnung="Rolle" optionen={rollenOptionen} bind:wert={rolle} />
	</div>
</div>
<!-- Bleibt immer im DOM, damit Screenreader die neue Zahl vorlesen. -->
<p class="unsichtbar" aria-live="polite">
	{gefiltert ? `${treffer.length} von ${demo.personen.length} Personen` : ''}
</p>

{#if treffer.length === 0}
	<p class="keine">{leerSatz}</p>
{:else}
	<ul class="personen">
		{#each treffer as p (p.id)}
			<li class="person">
				<div class="text">
					<!-- Paket 1 (30.11.): Die ganze Zeile öffnet die Details der Person. -->
					<strong
						><button
							type="button"
							class="oeffnen"
							aria-haspopup="dialog"
							onclick={() => detailOeffnen(p.id)}
							>{p.name}{p.id === ichSelbst.id ? ' (du)' : ''}</button
						></strong
					>
					{#if p.ursprung}
						<span class="stufe ursprung">
							{rolleText(p)} · Ursprungs-Admin
							<Erklaerung begriff="ursprungsAdmin" />
						</span>
					{:else}
						<span class="stufe">{rolleText(p)}</span>
					{/if}
					{#if p.minis || gruppenVon(p).length || einteilungenVon(p.id).length}
						<div class="marken">
							{#if p.minis}<span class="marke minis">Minis</span>{/if}
							{#each gruppenVon(p) as g (g.id)}<span class="marke">{gruppeText(g)}</span>{/each}
							{#each einteilungenVon(p.id) as e (e.id)}<span class="marke einteilung"
									><Icon name="calendar" groesse="1em" /> {markeText(e)}</span
								>{/each}
						</div>
					{/if}
					<RechteMarken titel={gesperrt(p)} />
				</div>
				{#if menueVon(p).length}<span class="menue-platz"
						><MehrMenue bezeichnung={p.name} eintraege={menueVon(p)} /></span
					>{/if}
			</li>
		{/each}
	</ul>
{/if}

{#if detailPerson}
	{@const d = detailPerson}
	{@const gruppen = gruppenVon(d)}
	{@const einteilungen = einteilungenVon(d.id)}
	{@const entzogen = GL_RECHTE.filter((r) => d.eingeschraenkt?.includes(r.recht))}
	{@const konto = kontoVon(d)}
	{@const aktionen = menueVon(d)}
	<Bestaetigung
		bind:offen={detailOffen}
		titel="{d.name}{d.id === ichSelbst.id ? ' (du)' : ''}"
		groesse="mittel"
		icon="user"
		erklaerung="{rolleText(d)}{d.ursprung ? ' · Ursprungs-Admin' : ''}"
		abbrechen={false}
		bestaetigenText="Fertig"
		onbestaetigen={() => {}}
	>
		{#if detailAendern}
			<!-- „Ändern“: dieselben Einträge wie ⋯, als Liste im Dialog (kein Aufklappmenü, das abgeschnitten wird). -->
			<ul class="aktionen" aria-label="Ändern: {d.name}">
				{#each aktionen as a (a.text)}
					<li>
						<button
							type="button"
							class="aktion"
							class:gefahr={a.gefahr}
							onclick={() => {
								detailOffen = false;
								a.aktion();
							}}>{a.text}</button
						>
					</li>
				{/each}
			</ul>
		{:else}
			<dl class="fakten">
				<div>
					<dt>Rolle</dt>
					<dd class="zeile-mit-info">
						{rolleText(d)}<Erklaerung begriff={rollenBegriff[d.stufe]} />
						{#if d.ursprung}<span class="leise">· Ursprungs-Admin</span><Erklaerung
								begriff="ursprungsAdmin"
							/>{/if}
					</dd>
				</div>
				{#if d.stufe !== 'minis'}
					<div>
						<dt>Gruppen</dt>
						<dd>
							{#if gruppen.length}
								<ul class="verweise">
									{#each gruppen as g (g.id)}
										<li>
											<a href="{resolve('/leitung/gruppe')}?gruppe={encodeURIComponent(g.id)}"
												>{gruppeText(g)}</a
											>
										</li>
									{/each}
								</ul>
							{:else}
								<span class="leise">Leitet noch keine Gruppe.</span>
							{/if}
						</dd>
					</div>
				{/if}
				<div>
					<dt>Minis</dt>
					<dd>
						{#if istMinisVerantwortlich(d)}
							<span class="marke minis">Minis-Verantwortung</span>
						{:else}
							<span class="leise">Keine Minis-Verantwortung</span>
						{/if}
					</dd>
				</div>
				{#if einteilungen.length}
					<div>
						<dt>Eingeteilt</dt>
						<dd>
							<ul class="verweise">
								{#each einteilungen as e (e.id)}<li>{markeText(e)}</li>{/each}
							</ul>
						</dd>
					</div>
				{/if}
				{#if d.stufe === 'gl'}
					<div>
						<dt>Rechte</dt>
						<dd>
							{#if entzogen.length}
								<RechteMarken titel={entzogen.map((r) => r.titel)} />
							{:else}
								<span class="leise">Alle Rechte einer GL</span>
							{/if}
						</dd>
					</div>
				{/if}
				{#if konto}
					<div>
						<dt>Konto</dt>
						<dd>Zugleich {kontoArtText[konto.art]}</dd>
					</div>
				{/if}
			</dl>
		{/if}
		{#snippet fuss()}
			<div class="detail-fuss">
				{#if detailAendern}
					<button type="button" class="fuss-knopf" onclick={() => (detailAendern = false)}
						><Icon name="arrow-left" groesse={18} /> Zurück zu den Details</button
					>
				{:else}
					{#if aktionen.length}
						<button type="button" class="fuss-knopf" onclick={() => (detailAendern = true)}
							><Icon name="pencil" groesse={18} /> Ändern</button
						>
					{/if}
					<a
						class="fuss-knopf"
						href="{resolve('/leitung/verwaltung/protokoll')}?person={encodeURIComponent(d.id)}"
						><Icon name="history" groesse={18} /> Im Protokoll ansehen</a
					>
				{/if}
			</div>
		{/snippet}
	</Bestaetigung>
{/if}

{#if gewaehlt}
	{#if admin}<RechteEinschraenken person={gewaehlt} bind:offen={rechteOffen} />{/if}
	<EinteilungAnlegen person={gewaehlt} stichtag={heute} bind:offen={einteilenOffen} />

	<Bestaetigung
		bind:offen={zuweisenOffen}
		rueckmeldung="schluessel"
		titel="{gewaehlt.name} eine Gruppe zuweisen"
		bestaetigenText="Zuweisen"
		pruefen={zuweisenPruefen}
		onbestaetigen={zuweisen}
	>
		<fieldset
			id="zuweisen-{uid}"
			class="ziele"
			aria-describedby={zielFehler ? `zuweisen-${uid}-fehler` : undefined}
		>
			<legend>Gruppe</legend>
			{#each freieGruppen(gewaehlt) as g (g.id)}
				<label class="ziel" class:gewaehlt={ziel === g.id}>
					<input type="radio" name="zuweisen-{uid}" value={g.id} bind:group={ziel} />
					<span class="ziel-name">{gruppeText(g)}</span>
				</label>
			{/each}
			{#if zielFehler}<span class="fehler" id="zuweisen-{uid}-fehler">{zielFehler}</span>{/if}
		</fieldset>
	</Bestaetigung>

	<Bestaetigung
		bind:offen={rolleOffen}
		rueckmeldung="verlassen"
		titel="{gewaehlt.name} die Rolle nehmen?"
		bestaetigenText="Rolle nehmen"
		gefaehrlich
		onbestaetigen={rolleWeg}
	>
		{gewaehlt.name} sieht danach keine Kinder mehr und kommt nicht mehr in den Leitungsraum.
	</Bestaetigung>

	<Bestaetigung
		bind:offen={herabOffen}
		rueckmeldung="verlassen"
		titel="{gewaehlt.name} herabstufen?"
		bestaetigenText="Herabstufen"
		gefaehrlich
		onbestaetigen={herabstufen}
	>
		{gewaehlt.name} ist danach nicht mehr Admin, sondern Verantwortliche*r und sieht weiter alle Gruppen.
	</Bestaetigung>

	<Bestaetigung
		bind:offen={ernennenOffen}
		rueckmeldung="feiern"
		titel="{gewaehlt.name} zum Admin machen?"
		bestaetigenText="Zum Admin machen"
		pruefen={ernennenPruefen}
		onbestaetigen={ernennen}
	>
		<div class="felder">
			<p class="satz">
				{gewaehlt.name} wird sofort zusätzlich Admin und sieht alles. Nur Ursprungs-Admins können
				{gewaehlt.name} wieder herabstufen.{ernennenMitAntrag
					? ' Damit ist auch der offene Antrag auf Admin-Übergabe angenommen.'
					: ''}
			</p>
			<Feld
				id="ernennen-passwort-{uid}"
				label="Dein Passwort"
				hilfe="Testversion: Jedes Passwort wird angenommen."
				pflicht
				fehler={ernennenFehler}
			>
				{#snippet children(a)}
					<input
						{...a}
						type="password"
						autocomplete="current-password"
						bind:value={ernennenPasswort}
					/>
				{/snippet}
			</Feld>
		</div>
	</Bestaetigung>

	<Bestaetigung
		rueckmeldung="schluessel"
		bind:offen={ursprungOffen}
		titel="Ursprungs-Rolle an {gewaehlt.name} weitergeben?"
		bestaetigenText="Weiter"
		pruefen={ursprungPruefen}
		onbestaetigen={zurWahl}
	>
		<div class="felder">
			<p class="satz">
				{gewaehlt.name} wird Ursprungs-Admin. Zur Sicherheit tippst du beide Namen und dein Passwort ein.
			</p>
			<Feld
				id="ursprung-eigen-{uid}"
				label="Dein Name: {ichSelbst.name}"
				pflicht
				fehler={eigenerFehler}
			>
				{#snippet children(a)}
					<input {...a} type="text" autocomplete="off" bind:value={eigenerName} />
				{/snippet}
			</Feld>
			<Feld
				id="ursprung-name-{uid}"
				label="Name der Zielperson: {gewaehlt.name}"
				pflicht
				fehler={zielNameFehler}
			>
				{#snippet children(a)}
					<input {...a} type="text" autocomplete="off" bind:value={zielName} />
				{/snippet}
			</Feld>
			<Feld
				id="ursprung-passwort-{uid}"
				label="Dein Passwort"
				hilfe="Testversion: Jedes Passwort wird angenommen."
				pflicht
				fehler={passwortFehler}
			>
				{#snippet children(a)}
					<input {...a} type="password" autocomplete="current-password" bind:value={passwort} />
				{/snippet}
			</Feld>
		</div>
	</Bestaetigung>

	<Bestaetigung
		bind:offen={wahlOffen}
		rueckmeldung="schluessel"
		titel="Wie soll es weitergehen?"
		bestaetigenText="Weitergeben"
		pruefen={wahlPruefen}
		onbestaetigen={weitergeben}
	>
		<fieldset
			id="ursprung-wahl-{uid}"
			class="ziele"
			aria-describedby={modusFehler ? `ursprung-wahl-${uid}-fehler` : undefined}
		>
			<legend>{gewaehlt.name} wird Ursprungs-Admin:</legend>
			<label class="ziel" class:gewaehlt={modus === 'zusaetzlich'}>
				<input type="radio" name="ursprung-wahl-{uid}" value="zusaetzlich" bind:group={modus} />
				<span class="ziel-name">Zusätzlich: Ihr seid dann beide Ursprungs-Admin.</span>
			</label>
			<label class="ziel" class:gewaehlt={modus === 'ersetzen'}>
				<input type="radio" name="ursprung-wahl-{uid}" value="ersetzen" bind:group={modus} />
				<span class="ziel-name"
					>Mich ersetzen: Du bist danach normaler Admin und kannst von {gewaehlt.name} herabgestuft werden.</span
				>
			</label>
			{#if modusFehler}<span class="fehler" id="ursprung-wahl-{uid}-fehler">{modusFehler}</span
				>{/if}
		</fieldset>
	</Bestaetigung>
{/if}

<Bestaetigung
	bind:offen={abgebenOffen}
	rueckmeldung="verlassen"
	titel="Ursprungs-Rolle abgeben?"
	bestaetigenText="Abgeben"
	gefaehrlich
	onbestaetigen={abgeben}
>
	Du bist danach normaler Admin. Die anderen Ursprungs-Admins können dich dann herabstufen.
</Bestaetigung>

<Bestaetigung
	bind:offen={neuOffen}
	rueckmeldung="aufnehmen"
	titel="Person hinzufügen"
	bestaetigenText="Hinzufügen"
	pruefen={neuPruefen}
	onbestaetigen={hinzufuegen}
>
	<div class="felder">
		<Feld
			id="neu-name-{uid}"
			label="Name"
			pflicht
			hilfe="Höchstens {NAME_MAX} Zeichen"
			fehler={neuFehler}
		>
			{#snippet children(a)}
				<input {...a} type="text" autocomplete="off" bind:value={neuName} />
			{/snippet}
		</Feld>
		<Feld id="neu-stufe-{uid}" label="Rolle">
			{#snippet children(a)}
				<Klappwahl
					{...a}
					art="feld"
					wert={neuStufe}
					optionen={[
						{ wert: 'gl', text: stufeText.gl },
						{ wert: 'minis', text: `Nur ${stufeText.minis}` }
					]}
					onwahl={(w) => (neuStufe = w as typeof neuStufe)}
				/>
			{/snippet}
		</Feld>
		{#if neuStufe === 'gl'}
			<Feld id="neu-gruppe-{uid}" label="Gleich eine Gruppe leiten">
				{#snippet children(a)}
					<Klappwahl
						{...a}
						art="feld"
						wert={neuGruppe}
						optionen={[
							{ wert: '', text: 'Noch keine Gruppe' },
							...demo.gruppen.map((g) => ({ wert: g.id, text: gruppeText(g) }))
						]}
						onwahl={(w) => (neuGruppe = w)}
					/>
				{/snippet}
			</Feld>
		{/if}
		<p class="satz">Im Echtbetrieb bekommt die Person eine Einladung per Mail.</p>
	</div>
</Bestaetigung>

<style>
	.filter {
		display: grid;
		gap: var(--abstand-2);
		min-width: 0;
		max-width: 760px;
		margin-bottom: var(--abstand-3);
	}
	.rollen-filter {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-width: 0;
	}
	.suche {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text-leise);
	}
	.suche:focus-within {
		border-color: var(--akzent);
	}
	.suche input {
		flex: 1;
		min-width: 0;
		min-height: 40px;
		border: 0;
		background: transparent;
		color: var(--text);
		font: inherit;
	}
	.suche input:focus {
		outline: none;
	}
	.keine {
		margin: 0;
		padding: var(--abstand-3) 0;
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
	.personen {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-2);
		max-width: 760px;
	}
	.person {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 52px;
		padding: var(--abstand-2) var(--abstand-2) var(--abstand-2) var(--abstand-4);
		background: var(--flaeche);
		border-radius: var(--radius-mittel);
	}
	/* Rework P12c: Name, Rolle und Gruppen in einer Zeile, am Handy bricht sie um. */
	.text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-1) var(--abstand-2);
	}
	.stufe {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.stufe.ursprung {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		font-weight: 700;
	}
	.rollen {
		display: grid;
		gap: var(--abstand-2);
		margin: 0;
	}
	.rollen dt {
		font-weight: 700;
		color: var(--text);
	}
	.rollen dd {
		margin: 0;
	}
	.marken {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-1) var(--abstand-1);
		min-width: 0;
	}
	.marke {
		display: inline-flex;
		align-items: center;
		padding: 2px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--akzent-hell);
		color: var(--text-stark);
		font-size: var(--text-etikett);
		font-weight: 700;
		white-space: nowrap;
	}
	/* Lange Aktions-Titel dürfen umbrechen, damit bei 390 px nichts seitwärts scrollt. */
	/* P0b: Minis-Verantwortung in der Minis-Farbe, getrennt von den Gruppen. */
	.marke.minis {
		background: var(--zweit-flaeche);
		color: var(--zweit-text);
		box-shadow: inset 3px 0 0 var(--gruppe-minis);
	}
	.marke.einteilung {
		gap: var(--abstand-1);
		white-space: normal;
		background: var(--zweit-flaeche);
		color: var(--zweit-text);
	}
	.ziele {
		margin: 0;
		padding: 0;
		border: none;
		display: grid;
		gap: var(--abstand-2);
		min-width: 0;
	}
	legend {
		padding: 0;
		margin-bottom: var(--abstand-2);
		font-weight: 700;
		font-size: var(--text-mittel);
		color: var(--text);
	}
	.ziel {
		position: relative;
		display: flex;
		align-items: center;
		min-height: 48px;
		padding: 0 var(--abstand-4);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		color: var(--text);
		cursor: pointer;
	}
	.ziel.gewaehlt {
		border-color: var(--akzent);
		box-shadow: inset 0 0 0 1px var(--akzent);
	}
	.ziel input {
		position: absolute;
		inset: 0;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}
	.ziel:has(input:focus-visible) {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.ziel-name {
		font-weight: 700;
	}
	.felder {
		display: grid;
		gap: var(--abstand-3);
	}
	.satz {
		margin: 0;
		font-size: var(--text-mittel);
	}
	.fehler {
		font-size: var(--text-mittel);
		font-weight: 700;
		color: var(--warnung);
	}
	/* Paket 1: Zeile öffnet die Details (Muster wie die Minis-Karten). */
	.person {
		position: relative;
		transition: box-shadow 0.15s ease;
	}
	.person:hover {
		box-shadow: inset 0 0 0 1.5px var(--akzent);
	}
	/* Offenes ⋯-Menü liegt über dem ⓘ der nächsten Zeile. */
	.person:focus-within {
		z-index: 2;
	}
	.person:has(button.oeffnen:focus-visible) {
		outline: 3px solid var(--akzent);
		outline-offset: 2px;
	}
	button.oeffnen {
		font: inherit;
		font-weight: 700;
		padding: 0;
		border: none;
		background: none;
		color: var(--text);
		text-align: start;
		cursor: pointer;
	}
	button.oeffnen::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
	}
	button.oeffnen:focus-visible {
		outline: none;
	}
	.menue-platz,
	.text :global(.erklaerung),
	.text :global(button:not(.oeffnen)) {
		position: relative;
		z-index: 1;
	}
	.fakten {
		margin: 0;
		display: grid;
		gap: var(--abstand-2);
	}
	.fakten > div {
		display: grid;
		grid-template-columns: 6.5em minmax(0, 1fr);
		gap: var(--abstand-3);
		align-items: baseline;
		padding-bottom: var(--abstand-2);
		border-bottom: 1px solid var(--farbe-linie);
	}
	.fakten dt {
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--text-leise);
	}
	.fakten dd {
		margin: 0;
		display: grid;
		gap: var(--abstand-1);
		justify-items: start;
	}
	.fakten dd.zeile-mit-info {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-1);
		font-weight: 700;
	}
	.aktionen {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-1);
	}
	.aktion {
		width: 100%;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-weight: 700;
		text-align: start;
		cursor: pointer;
	}
	.aktion:hover {
		background: var(--akzent-hell);
	}
	.aktion.gefahr {
		color: var(--warnung);
	}
	.leise {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.verweise {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-1);
	}
	.verweise a {
		color: var(--text-stark);
		font-weight: 700;
	}
	.detail-fuss {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
	}
	.fuss-knopf {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		min-height: 44px;
		padding: 0;
		border: none;
		background: none;
		color: var(--text-stark);
		font: inherit;
		font-weight: 700;
		text-decoration: none;
		cursor: pointer;
	}
	.fuss-knopf:hover {
		text-decoration: underline;
	}
</style>
