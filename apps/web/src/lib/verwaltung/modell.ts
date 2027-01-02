/**
 * Datenmodell „Gruppen und Kinder verwalten“ (Spez. 2026-10-17). Reine Typen
 * und Helfer, ohne Svelte-Zustand, damit sie ohne Browser testbar sind.
 */
import type { AllergenId } from '../allergene';
import type { IconName } from '../icons';
import type { MinisSchnappschuss } from '../minis/schnappschuss';

/**
 * Stufe einer Person mit Leitungsrolle (Spez. §1). `minis` = nur
 * Minis-Verantwortliche*r, ohne Jungschar-Leitung (P0b, Spez. 2026-11-06).
 */
export type Stufe = 'gl' | 'verantwortlich' | 'admin' | 'minis';

/** Kurzname der Stufe, wie in der Leitungsverwaltung und im Protokoll. */
export const STUFE_TEXT: Record<Stufe, string> = {
	gl: 'GL',
	verantwortlich: 'Verantwortliche*r',
	admin: 'Admin',
	minis: 'Minis-Verantwortliche*r'
};

export type Person = {
	id: string;
	name: string;
	stufe: Stufe;
	/** Ursprungs-Admin: kann andere Admins herabstufen (Spez. §1.2). */
	ursprung?: boolean;
	/**
	 * Entzogene GL-Aktionen (Spez. §1, Paket 5b Task 2, Entscheidung 23.10.: nur
	 * der Admin kann einzeln einschränken). Fehlt oder leer = alle Rechte.
	 * Ansehen bleibt davon unberührt. Betrifft nur `stufe === 'gl'`: Bei der
	 * Verwaltung greift `hatGlRecht` ohnehin immer (`istVerwaltung`).
	 */
	eingeschraenkt?: GlRecht[];
	/**
	 * Zusatzrolle „Minis-Verantwortliche“ zu GL, Verantwortliche oder Admin
	 * (P0b). Bei `stufe === 'minis'` immer gegeben, das Feld bleibt dort leer.
	 */
	minis?: boolean;
};

/** GL-Aktionen, die der Admin einzeln wegnehmen kann (Spez. §1, Entscheidung 23.10.: alle). */
export type GlRecht =
	| 'aufnehmen'
	| 'stammblatt'
	| 'abzeichen'
	| 'anwesenheit'
	| 'wechsel'
	| 'herausnehmen'
	| 'gruppe-bearbeiten'
	| 'planen';

/** Reihenfolge und Beschriftung für die Oberfläche (Paket 5b Task 2). */
export const GL_RECHTE: readonly {
	recht: GlRecht;
	titel: string;
	text: string;
	icon: IconName;
}[] = [
	{
		recht: 'aufnehmen',
		icon: 'plus',
		titel: 'Kinder aufnehmen',
		text: 'Kind anlegen, Einladungs-Link und Gruppen-Code, Anmeldungen bestätigen'
	},
	{
		recht: 'stammblatt',
		icon: 'pencil',
		titel: 'Stammblatt',
		text: 'Vorschläge, Hinweis für die Leitung, Papier-Erklärungen'
	},
	{
		recht: 'abzeichen',
		icon: 'abzeichen',
		titel: 'Abzeichen',
		text: 'Abzeichen vergeben und entfernen'
	},
	{
		recht: 'anwesenheit',
		icon: 'list-checks',
		titel: 'Anwesenheit',
		text: 'Anwesenheit eintragen'
	},
	{
		recht: 'wechsel',
		icon: 'arrow-left-right',
		titel: 'Gruppenwechsel',
		text: 'Wechsel vorschlagen, annehmen und ablehnen'
	},
	{
		recht: 'herausnehmen',
		icon: 'log-out',
		titel: 'Herausnehmen',
		text: 'Aus der Gruppe nehmen, „nicht mehr dabei“ melden, Auflösung beantragen'
	},
	{
		recht: 'gruppe-bearbeiten',
		icon: 'users-round',
		titel: 'Gruppe bearbeiten',
		text: 'Name, Symbol und Alter der Gruppe ändern'
	},
	{
		recht: 'planen',
		icon: 'megaphone',
		titel: 'Termine und Infos',
		text: 'Termine anlegen und absagen, Infos an die Gruppe schicken'
	}
];

export type Verwaltungsgruppe = {
	id: string;
	name: string;
	/** Optionales Symbol, z. B. 🦊 */
	symbol?: string;
	alterVon: number;
	alterBis: number;
	/** Person-IDs der Gruppenleitung. */
	leitung: string[];
};

/**
 * Erlaubnisse der Eltern. „Fotos“ ist seit der Design-Runde D2 keine
 * Erlaubnis mehr, sondern die Foto-Zustimmung (`Einwilligung.fotoSeiten`,
 * `verwaltung/fotos.ts`).
 */
export type ErlaubnisId =
	'alleinHeim' | 'privatauto' | 'kleingruppe' | 'rad' | 'schwimmen' | 'ersteHilfe';

/** true = ja, false = nein, undefined = noch nicht beantwortet */
export type Erlaubnisse = Partial<Record<ErlaubnisId, boolean>>;

export type Kontaktperson = { name: string; beziehung: string; telefon: string };

export type Aenderung =
	| { bereich: 'allergie'; allergen: AllergenId; hinzufuegen: boolean }
	| { bereich: 'erlaubnis'; erlaubnis: ErlaubnisId; wert: boolean };

/** Vorschlag der GL: gilt sofort, wartet auf die Eltern (Spez. §3.2). */
export type Vorschlag = {
	id: string;
	aenderung: Aenderung;
	vonId: string;
	vonName: string;
	datum: string; // JJJJ-MM-TT
	/**
	 * Stand des Feldes, bevor dieser Vorschlag es geändert hat: bei Allergien,
	 * ob das Allergen schon da war; bei Erlaubnissen der bisherige Wert,
	 * `undefined` = noch offen. Bei einem Ersatz-Vorschlag auf dasselbe Feld
	 * bleibt der ursprüngliche Wert erhalten, damit eine spätere Ablehnung den
	 * Stand der Eltern wiederherstellt, nicht den des abgelösten Vorschlags.
	 */
	vorher: boolean | undefined;
};

export type KontoArt = 'eltern' | 'jugend' | 'mitglied';
/** Konto ohne Leitungsrolle (Spez. §4). */
export type Konto = {
	id: string;
	name: string;
	art: KontoArt;
	/**
	 * Dasselbe Benutzerkonto wie diese Leitungsperson (GL zugleich Elternteil,
	 * Entscheidung 23.10., Prüfliste V20). Am Konto, nicht an der Person:
	 * `rolleNehmen` entfernt die Person, die Verbindung bleibt.
	 */
	personId?: string;
};

/** Welche Zustimmung eine Papier-Erklärung erfüllt (Spez. §4.4). */
export type PapierArt = 'datenschutz' | 'gesundheit' | 'fotos';

/**
 * Unterschriebene Erklärung (PDF oder Foto, Spez. §4.4). Testversion: Nur
 * Name, Typ und Größe der Datei werden gemerkt, nie der Inhalt.
 */
export type PapierNachweis = {
	id: string;
	art: PapierArt;
	/** Datum auf der Erklärung (Unterschrift), JJJJ-MM-TT. */
	datum: string;
	hochgeladenAm: string;
	vonId: string;
	vonName: string;
	dateiName: string;
	dateiTyp: string;
	groesse: number;
	/**
	 * Nur bei `art: 'fotos'` (Foto-Zustimmung seit 20.12.2026): die Anmerkung,
	 * die die Familie auf dem Papier dazugeschrieben hat, abgetippt von der
	 * Leitung. Ein Foto-Nachweis ist immer eine Zustimmung. Steht im
	 * Datensatz, nie im Protokoll.
	 */
	fotoAnmerkung?: string;
	/**
	 * Widerruf in der App (Paket 5d, Schutzregel): Nach einem Widerruf zählt
	 * nur noch eine Erklärung mit einem späteren Unterschriftsdatum. Das
	 * Dokument selbst bleibt als Beleg stehen. `von`: `'selbst'`, wenn das
	 * Mitglied selbst in der App widerrufen hat, `'eltern'` bei einem Widerruf
	 * der Eltern in der App, `'papier'` bei einem von der Verwaltung
	 * eingetragenen Papier-Widerruf.
	 */
	widerrufen?: { am: string; von: 'selbst' | 'eltern' | 'papier' };
};

/**
 * Wessen Foto-Zustimmung: `eltern` (aus der App von einem Eltern-Konto oder
 * von Papier), `selbst` (das eigene Konto ab 14).
 */
export type FotoSeite = 'eltern' | 'selbst';

/**
 * Foto-Zustimmung einer Seite (Wunsch 20.12.2026, vorher sieben Punkte):
 * eine Zustimmung für alles, was `FOTO_ZUSTIMMUNG.umfang` aufzählt, dazu
 * eine freiwillige Anmerkung („bitte keine Nahaufnahmen“). `zugestimmt:
 * false` heißt „gewählt: keine Fotos“ (auch nach einem Widerruf), eine
 * fehlende Seite „noch nicht gewählt“. `am` ist das Datum der letzten
 * Änderung.
 */
export type FotoSeitenStand = {
	am: string;
	herkunft: 'app' | 'papier';
	zugestimmt: boolean;
	anmerkung?: string;
};

/** Einwilligungen der Eltern (Spez. §4.5), jeweils mit Datum. */
export type Einwilligung = {
	/** Datum der Bestätigung von Datenschutzinfo/Gesundheitsdaten; fehlt = noch nicht. */
	datenschutz?: string;
	gesundheit?: { am: string; widerrufenAm?: string; wirksamAb?: string };
	/**
	 * Foto-Zustimmung je Seite (Design-Runde D2, seit 20.12. eine Zustimmung). Ersetzt die früheren Felder
	 * `fotos` (Eltern) und `fotosSelbst` (selbst) samt der Erlaubnis
	 * `erlaubnisse.fotos`. Was gilt, entscheidet `fotosWirksam`.
	 */
	fotoSeiten?: Partial<Record<FotoSeite, FotoSeitenStand>>;
	/**
	 * Einwilligung „Foto zum Erkennen“ je Seite (D5, Prüfliste F5): eigene
	 * Einwilligung, unabhängig von der Foto-Zustimmung. Ein Eintrag heißt „eingeschaltet
	 * seit `am`“. Ein Widerruf entfernt den Eintrag und löscht das Foto
	 * (`Kind.erkennungsFoto`) sofort. Wer entscheidet, regelt `fotoRegel`;
	 * was gilt, `erkennungWirksam` (`verwaltung/erkennungsfoto.ts`).
	 */
	erkennung?: Partial<Record<FotoSeite, { am: string }>>;
	/**
	 * Letztes Widerrufsdatum je Art, unabhängig von einer späteren erneuten
	 * Zustimmung (Fix-Runde I1, Paket 5d Schutzregel für Papier-Erklärungen):
	 * Eine erneute Zustimmung ersetzt den Eintrag oben und verliert damit sein
	 * `widerrufenAm`; dieses Feld bleibt stehen, damit `papierVorWiderruf`
	 * eine spätere Papier-Erklärung mit einem zu frühen Datum weiterhin
	 * ablehnt. Für Fotos (D2) steht `fotos` für die Eltern-Seite und
	 * `fotosSelbst` für die eigene Seite (`fotoWiderrufSchluessel`): gesetzt,
	 * sobald auf dieser Seite die Zustimmung widerrufen wird.
	 */
	letzterWiderruf?: Partial<Record<'gesundheit' | 'fotos' | 'fotosSelbst', string>>;
	/**
	 * Welche Zustimmung gerade aus welchem Papier-Nachweis kommt (`nachweisId`,
	 * Spez. §4.4, Paket 5b Task 1). Zeigt auf `Kind.papier`.
	 */
	papier?: Partial<Record<PapierArt, string>>;
};

/**
 * Was gekoppelte Eltern eines volljährigen Mitglieds sehen (Paket 5d).
 * Termine und Aktionen sieht die Kopplung immer, unabhängig davon.
 */
export type InfoSicht = { pass: boolean; notfallkarte: boolean };

/**
 * Freiwillige Kopplung eines Eltern-Kontos an ein volljähriges Mitglied, ohne
 * Eltern-Rechte (Paket 5d). Steht in `Kind.infoEltern`, nicht in `eltern`.
 */
export type InfoKopplung = {
	kontoId: string;
	seit: string; // JJJJ-MM-TT
	sicht: InfoSicht;
	anmerkenErlaubt: boolean;
	/** Anmerkung der Eltern, höchstens 200 Zeichen (`ANMERKUNG_MAX`). */
	anmerkung?: { text: string; am: string };
};

/** Ernährung laut Notfallkarte (Spez. §3). */
export type KindErnaehrung = 'isst alles' | 'vegetarisch' | 'vegan';

export type Kind = {
	id: string;
	vorname: string;
	nachname: string;
	rufname?: string;
	/** JJJJ-MM-TT; fehlt bei Jugendlichen, die ihr Geburtsdatum nicht angegeben haben. */
	geburtsdatum?: string;
	tshirt?: string;
	gruppen: string[];
	/** „gesperrt“: von der GL als „nicht mehr dabei“ gemeldet (Spez. §5). */
	status: 'aktiv' | 'gesperrt';
	erlaubnisse: Erlaubnisse;
	abholung: Kontaktperson[];
	notfall: {
		kontakte: Kontaktperson[]; // höchstens 2
		allergene: AllergenId[];
		medikamente?: string;
		ernaehrung?: KindErnaehrung;
		hinweis?: string;
	};
	/** Hinweis für die Leitung, höchstens 200 Zeichen (Spez. §3.1). */
	hinweisLeitung?: string;
	vorschlaege: Vorschlag[];
	/** Konto-IDs der Erziehungsberechtigten (Spez. §4.2). */
	eltern: string[];
	/**
	 * Der Admin hat „Ohne Konto der Erziehungsberechtigten“ eingeschaltet
	 * (Spez. §1, §4.4, Paket 5b Task 1): Die Leitung pflegt das Stammblatt,
	 * solange keine Eltern dazukommen und kein eigenes Konto besteht
	 * (`stammblattDurchLeitung`, `verwaltung/papier.ts`).
	 */
	ohneElternKonto?: { am: string; vonName: string };
	/** Eigenes Konto (ab 14, Spez. §4.3). */
	selbst?: string;
	/** Nur mit eigenem Konto: was die Eltern sehen, Standard „alles“ (Spez. §4.3). */
	sichtbarFuerEltern?: 'alles' | 'zustimmungen';
	einwilligung: Einwilligung;
	/**
	 * Foto zum Erkennen (D5, Prüfliste F5): nur von der Familie, im Browser
	 * quadratisch auf höchstens 256 × 256 verkleinert, als JPEG-Daten-URL
	 * ohne Metadaten. Sichtbar nur über `erkennungsFoto` (wirksame
	 * Einwilligung, Familie und Gruppenleitung des Kindes). Testversion: lebt
	 * nur im Speicher, wie alle Daten.
	 */
	erkennungsFoto?: { bild: string; am: string };
	/**
	 * Unterschriebene Papier-Erklärungen (Spez. §4.4, Paket 5b Task 1): auch
	 * ein abgelöster, älterer Nachweis derselben Art bleibt hier als Beleg
	 * stehen, bis er eigens gelöscht wird.
	 */
	papier?: PapierNachweis[];
	/**
	 * Freiwillige Kopplungen von Eltern-Konten eines volljährigen Mitglieds
	 * (Paket 5d, Entscheidung des Projektinitiators 24.10.2026): kein Eintrag
	 * in `eltern` (der gibt volle Eltern-Rechte), sondern eine eigene, nur
	 * lesende Sicht. Nur das Mitglied selbst erzeugt sie (`infoEltern.ts`,
	 * `infoElternAktionen.svelte.ts`).
	 */
	infoEltern?: InfoKopplung[];
	/** „Daten noch aktuell?“ zuletzt bestätigt (JJJJ-MM-TT). */
	bestaetigtAm?: string;
	/**
	 * Letzte abgelehnte Löschanfrage der Eltern (Spez. §5, Entscheidung 19.10.):
	 * Die Eltern sehen Begründung und Datum im Stammblatt „Mein Kind“.
	 * Verschwindet, sobald eine neue Löschanfrage gestellt wird.
	 */
	loeschAblehnung?: {
		am: string;
		vonName: string;
		begruendung: string;
		/** Datum der abgelehnten Anfrage (JJJJ-MM-TT), für „Deine Löschanfrage vom …“. */
		antragVom?: string;
	};
	/**
	 * Seit wann ein aktives Kind ohne Gruppe ist (Paket 5b Task 4, JJJJ-MM-TT).
	 * Gesetzt, sobald es die letzte Gruppe verliert; gelöscht, sobald es wieder
	 * eine Gruppe hat. Gesperrt zählt nicht als „ohne Gruppe“ im Sinn des
	 * Hinweises (`seitDreiMonatenOhneGruppe`, `verwaltung/hinweise.ts`).
	 */
	ohneGruppeSeit?: string;
	/**
	 * Freigabe des Kind-Protokolls für die Familie (Spez. §6.2, Paket 6): nur
	 * die Verwaltung setzt oder nimmt sie zurück (`protokollAktionen.svelte.ts`).
	 */
	protokollFreigabe?: ProtokollFreigabe;
};

/** Freigabe des Kind-Protokolls für bestimmte Konten der Familie (Spez. §6.2). */
export type ProtokollFreigabe = {
	/** Konto-IDs aus `kind.eltern` oder `kind.selbst`, nie aus `kind.infoEltern`. */
	kontoIds: string[];
	am: string; // JJJJ-MM-TT
	vonName: string;
};

/** `von`: wer vergeben hat (Personen-ID), damit eine eingeteilte GL ihre eigenen Vergaben zurücknehmen kann. */
export type VergebenesAbzeichen = { id: string; datum: string; von?: string };

/** Einteilung auf Zeit, z. B. fürs Lager (Spez. §1). Tage inklusive. */
export type Einteilung = {
	id: string;
	personId: string;
	kinder: string[];
	von: string;
	bis: string;
	/** Für einen gemeinsamen Termin eingeteilt (Spez. §1); Oberfläche kommt später. */
	aktionId?: string;
	/**
	 * Tage vor dem Start der Aktion, ab denen die Einteilung gilt (Paket 5c,
	 * 0–30, Standard 7). Schon in `von` eingerechnet; gemerkt, damit „Neu
	 * einteilen“ denselben Vorlauf behält.
	 */
	vorlaufTage?: number;
};

export type ProtokollAktion =
	| 'notfallkarte-geoeffnet'
	| 'abzeichen-vergeben'
	| 'abzeichen-entfernt'
	| 'kueche-namen-angesehen'
	| 'abholung-angesehen'
	| 'hinweis-geaendert'
	| 'vorschlag-gemacht'
	| 'kind-angelegt'
	| 'einladung-erstellt'
	| 'gruppencode-erstellt'
	| 'anmeldung-bestaetigt'
	| 'aktion-angemeldet'
	| 'aktion-abgemeldet'
	| 'anmeldung-abgelehnt'
	| 'wechsel-vorgeschlagen'
	| 'wechsel-angenommen'
	| 'wechsel-abgelehnt'
	| 'wechsel-zurueckgezogen'
	| 'aus-gruppe-genommen'
	| 'nicht-mehr-dabei'
	| 'gruppe-bearbeitet'
	| 'kind-zugeordnet'
	| 'kind-bearbeitet'
	| 'einwilligung-erteilt'
	| 'einwilligung-widerrufen'
	| 'foto-zustimmung-geaendert'
	| 'vorschlag-bestaetigt'
	| 'vorschlag-abgelehnt'
	| 'kind-angemeldet'
	| 'einladung-eingeloest'
	| 'elternteil-eingeladen'
	| 'loeschung-beantragt'
	| 'daten-bestaetigt'
	| 'sichtbarkeit-geaendert'
	| 'gruppe-angelegt'
	| 'gruppe-geloescht'
	| 'gruppe-aufgeloest'
	| 'gl-ernannt'
	| 'gl-entfernt'
	| 'person-angelegt'
	| 'rolle-genommen'
	| 'stufe-geaendert'
	| 'loeschung-bestaetigt'
	| 'loeschung-abgelehnt'
	| 'kind-geloescht'
	| 'wiederhergestellt'
	| 'aufloesung-beantragt'
	| 'aufloesung-bestaetigt'
	| 'aufloesung-zurueckgezogen'
	| 'massen-loeschung'
	| 'ohne-elternkonto-gesetzt'
	| 'ohne-elternkonto-entfernt'
	| 'papier-hochgeladen'
	| 'papier-ersetzt'
	| 'papier-geloescht'
	| 'papier-widerrufen'
	| 'rechte-geaendert'
	| 'einteilung-angelegt'
	| 'einteilung-entfernt'
	| 'trennen-eingeladen'
	| 'konto-getrennt'
	| 'info-eingeladen'
	| 'info-gekoppelt'
	| 'info-geaendert'
	| 'info-geloest'
	| 'info-anmerkung'
	| 'info-anmerkung-geloescht'
	| 'protokoll-angesehen' // Routine, NICHT heikel
	| 'kind-protokoll-freigegeben'
	| 'kind-protokoll-zurueckgenommen'
	| 'kind-protokoll-geschickt'
	| 'protokoll-archiv-heruntergeladen'
	| 'protokoll-archiv-geloescht'
	| 'uebergabe-beantragt'
	| 'uebergabe-bestaetigt'
	| 'uebergabe-zurueckgezogen'
	| 'uebergabe-widersprochen'
	| 'uebergabe-vollzogen'
	| 'uebergabe-verfallen'
	| 'uebergabe-beendet'
	| 'uebergabe-sperre-aufgehoben'
	| 'admin-herabgestuft'
	| 'ursprung-weitergegeben'
	| 'ursprung-hinzugefuegt'
	| 'ursprung-abgegeben'
	| 'uebergabe-zugestimmt'
	| 'admin-ernannt'
	| 'minis-vergeben'
	| 'minis-entzogen'
	/** Archiv (28.11.) */
	| 'termin-geloescht'
	| 'gruppeninfo-zurueckgezogen'
	/** Block F1 */
	| 'elternbrief-zurueckgezogen'
	| 'fundstueck-ausgetragen'
	/** Nur aus echten Konten (Entscheidung 0027, `protokollServer.ts`). */
	| 'album-geloescht'
	| 'album-zurueckgeholt'
	| 'anfrage-gestellt'
	| 'anhang-geloescht'
	| 'anhang-zurueckgeholt'
	| 'erkennung-ausgeschaltet'
	| 'erkennung-eingeschaltet'
	| 'fotos-ausgeschaltet'
	| 'fotos-eingeschaltet'
	| 'fotos-freigabe-zurueck'
	| 'fotos-freigegeben'
	| 'fotos-geloescht'
	| 'fotos-zurueckgeholt'
	| 'einladung-zurueckgezogen'
	| 'endgueltig-geloescht'
	| 'loeschung-zurueckgezogen'
	| 'papierkorb-frist'
	| 'papierkorb-fristen'
	| 'elternbrief-geschickt'
	| 'fundstueck-geloescht'
	| 'fundstueck-zurueckgeholt'
	| 'info-geschickt'
	| 'konto-entfernt'
	| 'kueche-karte-angesehen'
	| 'leitung-beigetreten'
	| 'leitung-eingeladen'
	| 'minis-gruppe-gesetzt'
	| 'notfallkarte-gespeichert'
	| 'passwort-link-erstellt'
	| 'passwort-link-verwendet'
	| 'post-zurueckgezogen'
	| 'rollen-geaendert'
	| 'wieder-dabei'
	| 'unbekannt';

/**
 * Heikle Aktionen (Spez. §6.1), die im Protokoll besonders markiert werden.
 */
export const HEIKLE_AKTIONEN: readonly ProtokollAktion[] = [
	'kind-geloescht',
	'loeschung-bestaetigt',
	'wiederhergestellt',
	'massen-loeschung',
	'gruppe-geloescht',
	'gruppe-aufgeloest',
	'aufloesung-bestaetigt',
	'gl-ernannt',
	'gl-entfernt',
	'rolle-genommen',
	'stufe-geaendert',
	'ohne-elternkonto-gesetzt',
	'ohne-elternkonto-entfernt',
	'papier-geloescht',
	'rechte-geaendert',
	'einteilung-angelegt',
	'einteilung-entfernt',
	'konto-getrennt',
	'info-gekoppelt',
	'kind-protokoll-freigegeben',
	'kind-protokoll-zurueckgenommen',
	'kind-protokoll-geschickt',
	'protokoll-archiv-heruntergeladen',
	'protokoll-archiv-geloescht',
	// Paket 7: Admin-Übergabe und Ursprungs-Admin, alle heikel.
	'uebergabe-beantragt',
	'uebergabe-bestaetigt',
	'uebergabe-zurueckgezogen',
	'uebergabe-widersprochen',
	'uebergabe-vollzogen',
	'uebergabe-verfallen',
	'uebergabe-beendet',
	'uebergabe-sperre-aufgehoben',
	'admin-herabgestuft',
	'ursprung-weitergegeben',
	'ursprung-hinzugefuegt',
	'ursprung-abgegeben',
	'uebergabe-zugestimmt',
	'admin-ernannt',
	// P0b: Rechte am Minis-Plan.
	'minis-vergeben',
	'minis-entzogen',
	// Echte Konten (Entscheidung 0027): wer hinein darf und wer was darf.
	'erkennung-ausgeschaltet',
	'erkennung-eingeschaltet',
	'fotos-ausgeschaltet',
	'fotos-eingeschaltet',
	'endgueltig-geloescht',
	'konto-entfernt',
	'leitung-beigetreten',
	'leitung-eingeladen',
	'papierkorb-frist',
	'papierkorb-fristen',
	'passwort-link-erstellt',
	'passwort-link-verwendet',
	'rollen-geaendert'
];

/**
 * Ein Eintrag im Protokoll: wer, was, wann, bei wem. Nie der Inhalt (Spez. §6).
 * Name, Kind und Gruppen sind ein Schnappschuss zum Zeitpunkt des Eintrags und
 * ändern sich nicht mehr, auch wenn sich Person oder Kind später ändern.
 */
export type ProtokollEintrag = {
	id: string;
	zeit: number;
	/**
	 * Person-ID (Leitung) oder Konto-ID (Eltern, Jugendliche, Mitglieder).
	 * `'system'` bei Einträgen ohne handelnde Person (Paket 7: Frist einer
	 * Admin-Übergabe abgelaufen, `protokollieren(…, { alsSystem: true })`).
	 */
	wer: string;
	/** Name der Person bzw. des Kontos zu diesem Zeitpunkt. */
	werName: string;
	aktion: ProtokollAktion;
	kindId?: string;
	/** „Vorname Nachname“ des Kindes zu diesem Zeitpunkt (wenn kindId angegeben). */
	kindName?: string;
	/** Gruppen des Kindes zu diesem Zeitpunkt (wenn kindId angegeben). */
	gruppeIds?: string[];
	/** Gruppennamen des Kindes zu diesem Zeitpunkt (wenn kindId angegeben). */
	gruppenNamen?: string[];
	aktionId?: string;
	abzeichenId?: string;
	/** Bei gruppenbezogenen Einträgen ohne Kind (z. B. Gruppencode, Gruppe bearbeitet). */
	gruppeId?: string;
	/**
	 * Name der Gruppe `gruppeId` zu diesem Zeitpunkt (Schnappschuss, wenn
	 * `gruppeId` angegeben, Paket 6): Bleibt lesbar, auch wenn die Gruppe
	 * später gelöscht wird (z. B. `gruppe-geloescht`, `aufloesung-bestaetigt`).
	 */
	gruppeName?: string;
	/**
	 * Nur bei `gruppe-bearbeitet`, wenn der Name geändert wurde: der Name davor
	 * (Schnappschuss). Dann heißt der Satz „… die Gruppe Füchse in Adler umbenannt.“
	 */
	gruppeNameVorher?: string;
	/** Titel des Abzeichens `abzeichenId` zu diesem Zeitpunkt (Schnappschuss). */
	abzeichenName?: string;
	/** Titel der Aktion `aktionId` zu diesem Zeitpunkt (Schnappschuss). */
	aktionName?: string;
	/**
	 * Was sich an einer Person der Leitung geändert hat, als kurzer Text, z. B.
	 * „GL → Verantwortliche*r“ (Stufe) oder „eingeschränkt: Abzeichen“ (Rechte).
	 * Nie bei Kindern: deren Daten stehen nie im Protokoll.
	 */
	aenderung?: string;
	/** Bei Einträgen zu einer anderen Person (z. B. GL ernannt), Spez. §6. */
	zielPersonId?: string;
	/** Name der Zielperson zu diesem Zeitpunkt (Schnappschuss, wenn zielPersonId angegeben). */
	zielPersonName?: string;
};

/** „8–10 Jahre“ */
export const alterText = (g: Verwaltungsgruppe): string => `${g.alterVon}–${g.alterBis} Jahre`;

/**
 * Persönlicher Einladungs-Link für die Eltern eines angelegten Kindes (Spez.
 * §4.1 Weg 1). `art` unterscheidet seit Paket 5b Task 4 den gewöhnlichen
 * Eltern-Link von einem Trennen-Link für ein eigenes Konto (Entscheidung des
 * Projektinitiators 23.10.): fehlt `art`, gilt `'eltern'`. Seit Paket 5d dazu
 * `'info'`: ein Mitglied lädt seine Eltern freiwillig zur nur lesenden Sicht
 * ein (`info` trägt dann die gewählte Sicht).
 */
export type Einladung = {
	code: string;
	kindId: string;
	erstellt: string;
	eingeloest: boolean;
	art?: 'eltern' | 'selbst' | 'info';
	/** Nur bei `art: 'info'`: die beim Erzeugen gewählte Sicht. */
	info?: { sicht: InfoSicht; anmerkenErlaubt: boolean };
};

/** Gruppen-Code für Anmeldungen durch Eltern (Spez. §4.1 Weg 2). Einer pro Gruppe. */
export type GruppenCode = { code: string; gruppeId: string; erstellt: string };

/** Anmeldung über den Gruppen-Code, wartet auf die GL. Bis dahin sieht niemand außer den Eltern Notfalldaten. */
export type WartendeAnmeldung = {
	id: string;
	gruppeId: string;
	vorname: string;
	nachname: string;
	geburtsdatum?: string;
	elternName: string;
	/** Konto der Eltern, die angemeldet haben. */
	elternKontoId: string;
	datum: string;
};

/** Wechsel in eine andere Gruppe: alte GL schlägt vor, neue GL nimmt an (Spez. §2.1). */
export type Wechselanfrage = {
	id: string;
	kindId: string;
	vonGruppe: string;
	nachGruppe: string;
	vonId: string;
	vonName: string;
	datum: string;
	/** Aus dem Jahreswechsel entstanden. */
	jahreswechsel?: boolean;
	/**
	 * Name der Ursprungsgruppe als Schnappschuss: nur gesetzt, wenn eine
	 * Auflösung die Gruppe danach gelöscht hat und `vonGruppe` sie darum nicht
	 * mehr findet (Spez. §2.3).
	 */
	vonGruppeName?: string;
};

/** Löschanfrage (Spez. §5). Bearbeitet in Paket 5a. */
export type Loeschanfrage = {
	id: string;
	kindId: string;
	grund: 'nicht-mehr-dabei' | 'eltern';
	vonId: string;
	vonName: string;
	datum: string;
};

/** Kind samt allem, was beim Löschen mit verschwindet, zum Wiederherstellen (Spez. §5). */
export type KindSchnappschuss = {
	kind: Kind;
	abzeichen: VergebenesAbzeichen[];
	/** Termin-IDs, bei denen das Kind als anwesend eingetragen war. */
	anwesenheit: string[];
	/** Termin-IDs, bei denen das Kind in `fuer` stand (Anmeldungen zu Aktionen). */
	fuer: string[];
	einladungen: Einladung[];
	wechsel: Wechselanfrage[];
	/** Einteilungen (per `id`), in denen das Kind stand. */
	einteilungen: string[];
	/** Alle Minis-Daten des Kindes (Review P9f2b Block 4 W1); fehlt bei älteren Einträgen. */
	minis?: MinisSchnappschuss;
	/** Archiv (28.11.): gelöschte Termine mit dem Kind in `fuer` bzw. Anwesenheit; fehlt bei älteren. */
	archivTermine?: { terminId: string; fuer: boolean; da: boolean }[];
};

/** Gelöscht, aber 30 Tage wiederherstellbar (Spez. §5). */
export type Papierkorbeintrag = {
	id: string;
	art: 'kind' | 'gruppe';
	geloeschtAm: string; // JJJJ-MM-TT
	vonId: string;
	vonName: string;
	/** Bei `art: 'kind'` genau eins, bei einer Massen-Löschung alle gelöschten Kinder. */
	kinder: KindSchnappschuss[];
	/** Bei `art: 'gruppe'`. */
	gruppe?: Verwaltungsgruppe;
	/** Massen-Löschung: Person-IDs, die den Hinweis zur Kenntnis genommen haben. */
	gesehenVon: string[];
	/**
	 * Massen-Löschung: Kind-IDs, die wegen einer weiteren Gruppe nur aus der
	 * Gruppe genommen und nicht gelöscht wurden. Beim Wiederherstellen kommen
	 * sie zurück in die Gruppe.
	 */
	herausgenommen?: string[];
};

export type AufloesungsWahl =
	| { art: 'verschieben'; zielGruppe: string }
	| { art: 'herausnehmen' }
	| { art: 'nicht-mehr-dabei' };

/** Anfrage an den Admin, eine Gruppe mit Kindern aufzulösen (Spez. §2.3). */
export type Aufloesungsanfrage = {
	id: string;
	gruppeId: string;
	wahl: AufloesungsWahl;
	vonId: string;
	vonName: string;
	datum: string;
};

/**
 * Antrag auf Admin-Übergabe (Spez. §1.2, Paket 7): Eine Verantwortliche
 * stellt ihn, eine zweite, andere Verantwortliche bestätigt ihn. Erst mit der
 * Bestätigung beginnen die 14 Tage, in denen jeder Admin widersprechen kann.
 * Erledigte Anträge bleiben mit ihrem Status stehen: Sie sind die Grundlage
 * der 90-Tage-Sperre (`verwaltung/uebergabe.ts`).
 */
export type Uebergabeantrag = {
	id: string;
	zielId: string; // Person, die zusätzlich Admin werden soll (stufe 'verantwortlich')
	vonId: string; // stellt den Antrag
	vonName: string;
	gestellt: string; // JJJJ-MM-TT
	bestaetigtVonId?: string; // zweite, andere Verantwortliche
	bestaetigtVonName?: string;
	bestaetigt?: string; // JJJJ-MM-TT, Beginn der 14 Tage
	status: 'entwurf' | 'laeuft' | 'widersprochen' | 'vollzogen' | 'verfallen' | 'zurueckgezogen';
	erledigt?: string; // JJJJ-MM-TT
	/** Bei 'widersprochen': Sperre vorzeitig aufgehoben am. */
	sperreAufgehoben?: string;
};
