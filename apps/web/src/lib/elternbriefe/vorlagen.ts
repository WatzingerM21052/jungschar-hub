/**
 * Vorlagen der Elternbriefe (Block F1): fertige, warme Entwürfe, die die
 * Leitung nur noch anpasst. Ihr-Form wie im ganzen Hub, kurze Absätze,
 * Wichtiges als Kasten (Eckdaten) statt im Fließtext.
 *
 * Texte können **fett** (Zwischentitel) und Zeilen mit „- “ (Liste) enthalten.
 * „…“ markiert eine Lücke, die die Leitung füllt; der Dialog „Verschicken“
 * weist darauf hin (`pruefung.ts`, `luecken`).
 *
 * Nie echte Daten: keine Kontonummer, keine Telefonnummer, keine Namen von
 * Kindern. Die Telefonnummer im Lager ist der Platzhalter `{Lagertelefon}`.
 */
import type { AktionDetail } from '../demo/aktionen';
import {
	bausteinPasst,
	type Baustein,
	type Bezug,
	type BriefVorlageId,
	type Elternbrief
} from './modell';

/** JJJJ-MM-TT plus Monate, am Monatsende gekappt (31. Okt. + 4 → 28. Feb.). */
export function datumPlusMonate(datum: string, monate: number): string {
	const [j, m, t] = datum.split('-').map(Number);
	const ziel = new Date(j, m - 1 + monate, 1);
	const letzter = new Date(ziel.getFullYear(), ziel.getMonth() + 1, 0).getDate();
	ziel.setDate(Math.min(t, letzter));
	const zwei = (n: number) => String(n).padStart(2, '0');
	return `${ziel.getFullYear()}-${zwei(ziel.getMonth() + 1)}-${zwei(ziel.getDate())}`;
}

/** Bausteine ohne Schlüssel; `briefAusVorlage` vergibt sie. */
export type Roh = Baustein extends infer B ? (B extends Baustein ? Omit<B, 'k'> : never) : never;

type Entwurf = { titel: string; bausteine: Roh[] };

const anrede = (rest: string) => `Liebe Eltern der {Gruppe},\n\n${rest}`;
/** Der Gruß steht vor dem Abschnitt zum Abtrennen, sonst bliebe er am Zettel hängen. */
const gruss = (satz: string): Roh => ({ art: 'gruss', text: `${satz}\n\n{Leitung}` });
const text = (t: string): Roh => ({ art: 'text', text: t });

function entwurf(v: BriefVorlageId, bezug: Bezug['art'], heute: string): Entwurf {
	const mitAktion = bezug === 'aktion';
	switch (v) {
		case 'lager':
			return {
				titel: 'Einladung zum {Aktion}',
				bausteine: [
					text(
						anrede(
							'im Sommer ist es wieder so weit: Eine Woche Abenteuer, Lagerfeuer und Gemeinschaft wartet auf eure Kinder. Wir laden euer Kind herzlich zum {Aktion} ein und freuen uns schon sehr auf die gemeinsame Zeit!'
						)
					),
					{
						art: 'eckdaten',
						felder: ['wann', 'wo', 'abfahrt', 'rueckkehr', 'kosten', 'anmeldeschluss', 'telefon']
					},
					text(
						'**So schaut die Woche aus**\nJeder Tag hat sein eigenes Abenteuer. Hier ein erster Überblick, mehr verraten wir noch nicht.'
					),
					{ art: 'ablauf' },
					text(
						'**Was euer Kind braucht**\nDie Packliste hilft beim Packen. Bitte beschriftet Kleidung, Schlafsack und Trinkflasche mit dem Namen. Handys bleiben zu Hause, im Notfall erreicht ihr uns jederzeit unter der Nummer oben.'
					),
					{ art: 'packliste' },
					text(
						'**Gut zu wissen**\n- Allergien, Medikamente und Besonderheiten tragt ihr bitte im Stammblatt im Hub ein, dann weiß auch unser Küchenteam Bescheid.\n- Wenn der Beitrag für eure Familie gerade schwierig ist, sprecht uns bitte an. Niemand soll deshalb zu Hause bleiben.'
					),
					gruss('Wir freuen uns auf eine unvergessliche Woche!'),
					{ art: 'rueckmeldung', frage: 'Mein Kind fährt mit auf das {Aktion}.' }
				]
			};
		case 'aktion':
			return {
				titel: 'Einladung: {Aktion}',
				bausteine: [
					text(
						anrede(
							'wir haben wieder etwas vor und laden euer Kind herzlich ein: {Aktion}! Alles Wichtige auf einen Blick:'
						)
					),
					{ art: 'eckdaten', felder: ['wann', 'wo', 'kosten', 'anmeldeschluss', 'fuer'] },
					{ art: 'ablauf' },
					text('**Bitte mitnehmen**'),
					{ art: 'packliste' },
					gruss('Wir freuen uns auf euer Kind!'),
					{ art: 'rueckmeldung', frage: 'Mein Kind ist bei {Aktion} dabei.' }
				]
			};
		case 'erinnerung':
			return {
				titel: 'Bald geht’s los: {Aktion}',
				bausteine: [
					text(
						anrede(
							'in wenigen Tagen ist es so weit! Damit beim Start alles klappt, hier noch einmal das Wichtigste.'
						)
					),
					{ art: 'eckdaten', felder: ['abfahrt', 'rueckkehr', 'wo', 'telefon'] },
					text(
						'**Noch einmal zur Packliste**\nPackt am besten gemeinsam mit eurem Kind, dann weiß es selbst, wo alles ist.'
					),
					{ art: 'packliste' },
					gruss('Bis bald!')
				]
			};
		case 'dank':
			return {
				titel: mitAktion ? 'Danke für {Aktion}' : 'Danke und ein kleiner Rückblick',
				bausteine: [
					text(
						anrede(
							mitAktion
								? '{Aktion} ist vorbei, und wir sind noch ganz erfüllt davon. Danke, dass ihr uns eure Kinder anvertraut habt!'
								: 'danke, dass ihr uns eure Kinder anvertraut! Wir möchten euch kurz erzählen, was wir in letzter Zeit gemeinsam erlebt haben.'
						)
					),
					text(
						'**Was wir erlebt haben**\nEs gab viel zu lachen, zu entdecken und zu erleben. Besonders schön war zu sehen, wie die Kinder zusammengewachsen sind und aufeinander geschaut haben.'
					),
					text(
						'**Fotos**\nAusgewählte Fotos findet ihr bald in der Galerie im Hub, natürlich nur von Kindern, für die eine Einwilligung vorliegt.'
					),
					gruss('Danke für euer Vertrauen!')
				]
			};
		case 'zahlung':
			return {
				titel: 'Erinnerung: Beitrag für {Aktion}',
				bausteine: [
					text(
						anrede(
							'für {Aktion} fehlen uns noch einige Beiträge. Der Beitrag beträgt {Kosten}. Falls ihr ihn noch nicht bezahlt habt, bitten wir euch, das in den nächsten Tagen zu erledigen. Die Kontodaten stehen auf der Anmeldung, bar geht es auch gerne bei der Gruppenstunde.'
						)
					),
					text(
						'Wenn ihr schon bezahlt habt: Danke, dann ist dieser Brief für euch erledigt. Und wenn es gerade finanziell eng ist, sprecht uns bitte an. Dafür findet sich immer eine Lösung.'
					),
					gruss('Danke für eure Unterstützung!')
				]
			};
		case 'elternabend':
			return {
				titel: 'Einladung zum Elternabend',
				bausteine: [
					text(
						anrede(
							'wir möchten euch gerne persönlich treffen und laden euch herzlich zu unserem Elternabend ein. Es gibt Zeit zum Kennenlernen, für eure Fragen und für einen Blick auf das, was im Jungscharjahr {Jahr} noch kommt.'
						)
					),
					{ art: 'eckdaten', felder: ['wann', 'wo', 'fuer'] },
					text('**Worum es geht**'),
					{ art: 'tagesordnung' },
					text(
						'Gebt uns bitte kurz Bescheid, ob ihr kommt. Für Getränke und eine Kleinigkeit zum Knabbern ist gesorgt.'
					),
					gruss('Wir freuen uns auf euch!'),
					{ art: 'zusage' }
				]
			};
		case 'protokoll':
			return {
				titel: 'Protokoll: Elternabend',
				bausteine: [
					text(
						anrede(
							'danke an alle, die beim Elternabend am {Datum} dabei waren! Hier das Wichtigste zum Nachlesen.'
						)
					),
					gruss('Habt ihr Fragen oder Ideen? Sprecht uns jederzeit an.')
				]
			};
		case 'jahr':
			return {
				titel: 'Willkommen im Jungscharjahr {Jahr}',
				bausteine: [
					text(
						anrede(
							'ein neues Jungscharjahr beginnt, und wir freuen uns riesig auf die gemeinsame Zeit mit euren Kindern! Mit diesem Brief möchten wir euch kurz zeigen, was euch erwartet.'
						)
					),
					text(
						'**Das sind wir**\nWir leiten die Gruppenstunden und sind für eure Fragen jederzeit da.'
					),
					{ art: 'team' },
					text('**Die nächsten Termine**'),
					{ art: 'termine', von: heute, bis: datumPlusMonate(heute, 4) },
					text(
						'**Der Jungschar-Hub**\nTermine, Infos, Anmeldungen und Fotos findet ihr im Jungschar-Hub. Wer lieber Papier hat, bekommt alles weiterhin ausgedruckt, niemand wird ausgeschlossen.'
					),
					gruss('Auf ein tolles Jungscharjahr!'),
					{ art: 'foto' }
				]
			};
		case 'foto':
			return {
				titel: 'Fotos in der Jungschar',
				bausteine: [
					text(
						anrede(
							'bei unseren Gruppenstunden, Aktionen und im Lager entstehen viele schöne Fotos. Damit wir sie verantwortungsvoll verwenden, fragen wir euch einmal um eure Zustimmung: ein Kreuz, eine Unterschrift, fertig.'
						)
					),
					text(
						'**Gut zu wissen**\n- Möchtet ihr etwas nicht, schreibt es einfach dazu. Wir halten uns daran.\n- Ihr könnt die Zustimmung jederzeit im Hub oder bei uns widerrufen. Das gilt ab dann für neue Fotos; was schon gedruckt oder veröffentlicht ist, bleibt.'
					),
					gruss('Danke für euer Vertrauen!'),
					{ art: 'foto' }
				]
			};
	}
}

export function briefAusVorlage(
	vorlage: BriefVorlageId,
	bezug: Bezug,
	o: {
		id: string;
		heute: string;
		/** ISO, lokale Zeit. */
		zeit: string;
		von: string;
		vonId: string;
		gruppen: string[] | 'alle';
		aktion?: AktionDetail;
		schluessel: () => string;
		/** Eigene Bausteine statt der Vorlage (Protokoll aus den Notizen). */
		bausteine?: Roh[];
		titel?: string;
	}
): Elternbrief {
	const e = entwurf(vorlage, bezug.art, o.heute);
	const bausteine = (o.bausteine ?? e.bausteine)
		.filter((b) => bausteinPasst(b.art, bezug.art))
		.map((b) => ({ ...b, k: o.schluessel() }) as Baustein);
	return {
		id: o.id,
		vorlage,
		titel: o.titel ?? e.titel,
		bezug,
		gruppen: o.gruppen === 'alle' ? 'alle' : [...o.gruppen],
		bausteine,
		erstellt: o.zeit,
		von: o.von,
		vonId: o.vonId
	};
}

/** Ein neuer, leerer Baustein der Art (für „Baustein einfügen“). */
export function neuerBaustein(art: Baustein['art'], k: string, heute: string): Baustein {
	switch (art) {
		case 'text':
			return { k, art, text: '' };
		case 'eckdaten':
			return { k, art, felder: ['wann', 'wo', 'kosten'] };
		case 'termine':
			return { k, art, von: heute, bis: datumPlusMonate(heute, 3) };
		case 'rueckmeldung':
			return { k, art, frage: 'Mein Kind ist bei {Aktion} dabei.' };
		case 'gruss':
			return { k, art, text: 'Herzliche Grüße\n\n{Leitung}' };
		default:
			return { k, art };
	}
}
