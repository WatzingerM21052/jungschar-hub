/**
 * Rückmeldung nach einem Knopfdruck (User 28.11.: „passend zur Situation“;
 * zweimal nachgeschärft: „je nach Aktion, was mit dem Knopfdruck passiert,
 * extrem professionell“). Jede Art ist eine kleine Szene, die zeigt, was
 * gerade wirklich geschieht. Grün heißt „geschafft“, Grau heißt „etwas wird
 * weggenommen“.
 *
 * Grün:
 * - `speichern`: Speichern, Ändern, Übernehmen – Fläche wischt herein, Haken.
 * - `senden`: an eine Stelle (Feedback, Antrag, Meldung) – Papierflieger
 *   fliegt zu einer Person, die einen Haken bekommt.
 * - `verteilen`: an viele (Info an die Gruppe, Plan veröffentlichen, Familien
 *   fragen) – Flieger zur Gruppe, die Personen leuchten nacheinander auf.
 * - `erinnern`: Erinnern, Nachfragen – die Glocke schwingt und klingt.
 * - `aufnehmen`: jemand kommt dazu (Anmeldung, Kind zuordnen, kommt zurück) –
 *   eine Person rückt in die Gruppe.
 * - `tauschen`: Vertretung übernehmen oder bestätigen – zwei Personen tauschen
 *   den Platz.
 * - `verschieben`: in eine andere Woche oder ein anderes Team – ein Block
 *   wandert ins andere Feld.
 * - `kalender`: in den Kalender oder eintragen – ein Termin fällt ins Blatt,
 *   dann der Haken.
 * - `herunterladen`: Datei holen – Pfeil fällt in die Ablage.
 * - `wiederherstellen`: aus dem Papierkorb, Absage zurücknehmen – ein Blatt
 *   steigt aus dem Mülleimer.
 * - `einwilligen`: Einwilligen, Zustimmen – eine Unterschrift schreibt sich.
 * - `erzeugen`: Code oder Link erstellen – die Felder füllen sich nacheinander.
 * - `feiern`: wenige große Momente (Abzeichen, Admin) – Stern mit Funkeln.
 *
 * Grau:
 * - `loeschen`: wirklich Löschen – Blatt fällt in den Mülleimer.
 * - `absagen`: Absagen, Abmelden – das Kalenderblatt reißt entzwei.
 * - `ablehnen`: Anfragen und Vorschläge ablehnen, widersprechen – ein
 *   Stempel mit Kreuz.
 * - `zurueckziehen`: Zurückziehen, Widerrufen – der Flieger kehrt zurück.
 * - `verlassen`: aus der Gruppe nehmen, Rolle nehmen, verabschieden – eine
 *   Person geht aus der Gruppe.
 *
 * Dazu (dritte Runde, „noch mehr individualisieren“):
 * - `zusagen`: Ich komme, ich kann – eine Person hebt die Hand.
 * - `passt`: Passt, alles aktuell – ein Daumen hoch springt auf.
 * - `abhaken`: Erledigt – das Kästchen bekommt den Haken, die Zeile ist durch.
 * - `gelesen`: Verstanden, zur Kenntnis – ein Blick fährt über den Zettel, dann der Haken.
 * - `anwesenheit`: Wer war da – die Personen werden nacheinander abgehakt.
 * - `hochladen`: Hochladen – das Blatt steigt aus der Ablage nach oben.
 * - `foto`: Fotos erlauben – Kamera blitzt, das Bild entwickelt sich.
 * - `oeffentlich`: Für alle sichtbar machen – der Bilderrahmen strahlt in die Welt.
 * - `gruenden`: Gruppe anlegen – eine Fahne wird gesteckt und weht.
 * - `schluessel`: Zuweisen, weitergeben – ein Schlüssel wandert zur Person.
 * - `entsperren`: Sperre aufheben – das Schloss springt auf.
 * - `sperren`: Rechte einschränken – das Schloss schnappt zu.
 * - `plan`: Plan vorschlagen oder übernehmen – das Raster füllt sich Zeile für Zeile.
 * - `abschliessen`: Abfrage beenden – die Kiste klappt zu, ein Siegel drauf.
 * - `bewahren`: Doch behalten – ein Schild legt sich schützend vor das Blatt.
 * - `abholen`: Abholen – Kind und Erwachsener gehen Hand in Hand.
 * - `karte`: Stammdaten, Notfallkarte – die Karte bekommt den Haken.
 * - `verbinden`: Geschwister verbinden – zwei Personen, ein Band dazwischen.
 * - `gewand`: Gewandgröße – das Maßband misst das Gewand.
 * - `fundstueck`: Das gehört uns – das Fundstück hüpft in den Rucksack.
 * - `kopieren`: Link oder Code kopiert – vom Blatt löst sich eine Kopie mit Haken.
 * - `daheim`: Kommt nicht – die Person geht nach Hause, die Tür geht zu (grau).
 *
 * Kleine Listen-Handgriffe, deren Wirkung man ohnehin sieht (Zeile
 * entfernen, Rückgängig, Zurücksetzen), haben bewusst keine Rückmeldung.
 *
 * Gemeinsam genutzt von `ErfolgKnopf.svelte` und `Bestaetigung.svelte`, die
 * Anzeige steht in `Rueckmeldung.svelte`, jede Szene in `rueckmeldung/`.
 */
export type RueckArt =
	| 'speichern'
	| 'senden'
	| 'verteilen'
	| 'erinnern'
	| 'aufnehmen'
	| 'tauschen'
	| 'verschieben'
	| 'kalender'
	| 'herunterladen'
	| 'wiederherstellen'
	| 'einwilligen'
	| 'erzeugen'
	| 'feiern'
	| 'loeschen'
	| 'absagen'
	| 'ablehnen'
	| 'zurueckziehen'
	| 'zusagen'
	| 'passt'
	| 'abhaken'
	| 'gelesen'
	| 'anwesenheit'
	| 'hochladen'
	| 'foto'
	| 'oeffentlich'
	| 'gruenden'
	| 'schluessel'
	| 'entsperren'
	| 'sperren'
	| 'plan'
	| 'abschliessen'
	| 'bewahren'
	| 'abholen'
	| 'karte'
	| 'verbinden'
	| 'gewand'
	| 'fundstueck'
	| 'kopieren'
	| 'daheim'
	| 'verlassen';

/** Länge der Anzeige je Art in ms: höchstens gut eine Sekunde. */
export const RUECK_DAUER: Record<RueckArt, number> = {
	speichern: 800,
	senden: 1000,
	verteilen: 1050,
	erinnern: 1000,
	aufnehmen: 950,
	tauschen: 1000,
	verschieben: 900,
	kalender: 950,
	herunterladen: 900,
	wiederherstellen: 1000,
	einwilligen: 1050,
	erzeugen: 950,
	feiern: 1100,
	loeschen: 950,
	absagen: 950,
	ablehnen: 900,
	zurueckziehen: 950,
	verlassen: 950,
	zusagen: 850,
	passt: 800,
	abhaken: 850,
	gelesen: 900,
	anwesenheit: 1000,
	hochladen: 900,
	foto: 950,
	oeffentlich: 1050,
	gruenden: 1050,
	schluessel: 1000,
	entsperren: 900,
	sperren: 900,
	plan: 1050,
	abschliessen: 1000,
	bewahren: 950,
	abholen: 1000,
	karte: 900,
	verbinden: 950,
	gewand: 950,
	fundstueck: 950,
	kopieren: 750,
	daheim: 900
};

/** Was ein Screenreader hört, wenn die Seite nichts Genaueres sagt. */
export const RUECK_ANSAGE: Record<RueckArt, string> = {
	speichern: 'Gespeichert',
	senden: 'Gesendet',
	verteilen: 'Verschickt',
	erinnern: 'Erinnert',
	aufnehmen: 'Aufgenommen',
	tauschen: 'Übernommen',
	verschieben: 'Verschoben',
	kalender: 'Eingetragen',
	herunterladen: 'Heruntergeladen',
	wiederherstellen: 'Wiederhergestellt',
	einwilligen: 'Eingewilligt',
	erzeugen: 'Erzeugt',
	feiern: 'Geschafft',
	loeschen: 'Gelöscht',
	absagen: 'Abgesagt',
	ablehnen: 'Abgelehnt',
	zurueckziehen: 'Zurückgezogen',
	verlassen: 'Erledigt',
	zusagen: 'Zugesagt',
	passt: 'Bestätigt',
	abhaken: 'Erledigt',
	gelesen: 'Zur Kenntnis genommen',
	anwesenheit: 'Anwesenheit gespeichert',
	hochladen: 'Hochgeladen',
	foto: 'Übernommen',
	oeffentlich: 'Öffentlich',
	gruenden: 'Angelegt',
	schluessel: 'Übergeben',
	entsperren: 'Entsperrt',
	sperren: 'Gespeichert',
	plan: 'Plan erstellt',
	abschliessen: 'Beendet',
	bewahren: 'Behalten',
	abholen: 'Hinzugefügt',
	karte: 'Gespeichert',
	verbinden: 'Verbunden',
	gewand: 'Gespeichert',
	fundstueck: 'Gemeldet',
	kopieren: 'Kopiert',
	daheim: 'Abgemeldet'
};

/** Grau statt Grün: Hier wird etwas weggenommen, nicht geschafft. */
export const RUECK_NEUTRAL: readonly RueckArt[] = [
	'loeschen',
	'absagen',
	'ablehnen',
	'zurueckziehen',
	'verlassen',
	'daheim'
];

/** Bei `prefers-reduced-motion: reduce` steht der fertige Zustand nur so lange da. */
export const RUHIG_HOECHSTENS = 500;

/**
 * In Unit-Tests ist die Dauer 0: Aktionen laufen sofort, bestehende Tests
 * warten nicht. Als Funktion, damit `vi.stubEnv('MODE', …)` im Test greift.
 */
export function imTest(): boolean {
	return import.meta.env.MODE === 'test';
}

/** Möchte die Person keine Bewegung? */
export function ruhig(): boolean {
	return (
		typeof window !== 'undefined' &&
		!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
	);
}

/** Tatsächliche Wartezeit: ohne Bewegung höchstens `RUHIG_HOECHSTENS`. */
export function wartezeit(dauer: number): number {
	return ruhig() ? Math.min(dauer, RUHIG_HOECHSTENS) : dauer;
}
