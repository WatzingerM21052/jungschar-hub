/**
 * Was der Service Worker mit einer Anfrage tut (Rework P9e2, Spez. §1). Reine
 * Funktionen ohne Browser-Zugriff, damit die Regeln ohne Service Worker
 * testbar sind.
 */

/**
 * - `nichts`: Der Service Worker greift nicht ein (Netz wie ohne ihn).
 * - `paket`: Datei aus dem App-Paket, kommt aus dem Speicher.
 * - `seite`: Seitenaufruf, kommt als gespeicherte Seite oder App-Hülle.
 * - `nachladen`: Datei, die nicht jeder braucht (Welten der Themes): kommt
 *   beim ersten Mal aus dem Netz und wird dann gespeichert.
 */
export type Strategie = 'nichts' | 'paket' | 'seite' | 'nachladen';

export type Anfrage = {
	methode: string;
	/** Vollständige Adresse der Anfrage. */
	url: string;
	/** Herkunft der App, z. B. „https://example.org“. */
	herkunft: string;
	/** Basis-Pfad der App ohne Schrägstrich am Ende, z. B. „/jungschar-hub“ oder „“. */
	basis: string;
	/** Seitenaufruf (`request.mode === 'navigate'`). */
	istNavigation: boolean;
	/** Pfade aller Dateien des App-Pakets (mit Basis). */
	paket: ReadonlySet<string>;
	/** Pfade der Dateien, die erst bei Bedarf gespeichert werden (mit Basis). */
	nachladen?: ReadonlySet<string>;
};

export function strategie(a: Anfrage): Strategie {
	if (a.methode !== 'GET') return 'nichts';
	let adresse: URL;
	try {
		adresse = new URL(a.url);
	} catch {
		return 'nichts';
	}
	if (adresse.origin !== a.herkunft) return 'nichts';
	const pfad = adresse.pathname;
	if (a.basis && pfad !== a.basis && !pfad.startsWith(`${a.basis}/`)) return 'nichts';
	// Die API liegt unter derselben Adresse (Entscheidung 0006): nie speichern, nie die Hülle.
	if (pfad.startsWith(`${a.basis}/api/`)) return 'nichts';
	if (a.paket.has(pfad)) return 'paket';
	if (a.nachladen?.has(pfad)) return 'nachladen';
	return a.istNavigation ? 'seite' : 'nichts';
}

/** Basis-Pfad aus der Adresse des Service Workers („…/service-worker.js“). */
export function basisAus(pfadDesServiceWorkers: string): string {
	return pfadDesServiceWorkers.replace(/\/[^/]*$/, '');
}

/** Pfad einer Paket-Datei mit Basis: `mitBasis('/hub', '_app/x.js')` → „/hub/_app/x.js“. */
export function mitBasis(basis: string, pfad: string): string {
	return `${basis}/${pfad.replace(/^\/+/, '')}`;
}

/** Pfad eines Seitenaufrufs ohne Schrägstrich am Ende (die Basis selbst behält ihn). */
export function seitenPfad(pfad: string, basis: string): string {
	if (pfad === `${basis}/` || pfad === basis) return `${basis}/`;
	return pfad.replace(/\/+$/, '');
}

/**
 * Wartet eine neuere Version als die der offenen Seite? Versionen sind die
 * Bauzeit in Millisekunden. Seiten kommen zuerst aus dem Netz, nach einem
 * Deploy ist die Seite darum oft schon neu, der Service Worker noch nicht.
 */
export function wartendeVersion(
	wartet: string | null,
	seite: string
): 'neuer' | 'gleich' | 'aelter' {
	if (wartet === seite) return 'gleich';
	return Number(wartet) > Number(seite) ? 'neuer' : 'aelter';
}

export type InstallLage = 'angebot' | 'installiert' | 'ios' | 'sonst';

/** Welche Anzeige der Abschnitt „App installieren“ zeigt (Spez. §3). */
export function installLage(e: {
	installiert: boolean;
	angebot: boolean;
	userAgent: string;
	/** `navigator.maxTouchPoints` (iPadOS meldet sich als Mac). */
	touchPunkte: number;
}): InstallLage {
	if (e.installiert) return 'installiert';
	if (e.angebot) return 'angebot';
	const ios =
		/iPhone|iPad|iPod/.test(e.userAgent) || (/Macintosh/.test(e.userAgent) && e.touchPunkte > 1);
	return ios ? 'ios' : 'sonst';
}

/**
 * Grafiken einer eigenen Theme-Welt (`landschaft/<theme>/ebene-….svg`,
 * Themes-Hintergründe 6.12.): Jede Welt hat etwa 150 KB, alle zusammen über
 * 1 MB. Darum nicht im Paket, sondern erst gespeichert, wenn sie gebraucht
 * werden. Die Wald-Landschaft (`landschaft/ebene-….svg`) bleibt im Paket. Die Szenen je
 * Tageszeit (`landschaft/<welt>/szene-….svg`, auch die des Waldes) ebenso
 * erst bei Bedarf: ohne Netz bleibt der Lagerplatz eben leer. Auch die
 * Jahreszeiten (`landschaft/<saison>/…`) lädt nur, wer sie gerade sieht.
 */
export const istThemeWelt = (pfad: string): boolean =>
	/(^|\/)landschaft\/[a-z]+\/(ebene|szene)-[a-z-]+\.svg$/.test(pfad) ||
	/(^|\/)landschaft\/(fruehling|herbst|winter)\/([a-z]+\/)?[a-z-]+\.svg$/.test(pfad);

/**
 * Ist eine Netz-Antwort auf einen Seitenaufruf die App (E2b)? Jede HTML-Seite
 * unter 500, auch 404 (GitHub Pages: tiefe Links über 404.html). Bei
 * Serverfehlern oder fremden Inhalten nimmt der Service Worker die Hülle.
 */
export const istAppSeite = (status: number, typ: string | null): boolean =>
	status > 0 && status < 500 && /text\/html/i.test(typ ?? '');
