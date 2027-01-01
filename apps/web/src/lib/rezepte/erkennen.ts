/*
 * Rezepte erkennen (Block E2b, 19.12.2026): aus eingefügtem Text, aus dem Text
 * eines PDFs, aus schema.org-Daten einer Webseite (JSON-LD) und aus einer
 * Datei der Sammlung. Alles läuft im Browser, nichts verlässt das Gerät.
 * Das Ergebnis ist immer nur ein Vorschlag: Die Vorschau zeigt ihn zum
 * Korrigieren, erst „Übernehmen“ speichert. Mengen werden in g, ml oder
 * Stück je Portion umgerechnet; „Prise“, „etwas“ und Zutaten ohne Menge
 * bekommen Menge 0 („nach Bedarf“, nicht auf der Einkaufsliste).
 */
import type { AllergenId } from '../allergene';
import type { RezeptEntwurf } from '../demo/rezepteAktionen.svelte';
import { REZEPT_MAX } from '../demo/rezepteAktionen.svelte';
import {
	MAHLZEIT_ARTEN,
	ergibtText,
	personenSchaetzen,
	type Abteilung,
	type Einheit,
	type Ergibt,
	type MahlzeitArt,
	type Zutat
} from '../demo/rezepte';

export type Erkannt = RezeptEntwurf & {
	/** Was die Erkennung angenommen hat und geprüft werden sollte. */
	hinweise: string[];
};

/** Annahme, wenn kein „für N Personen“ dasteht. */
export const STANDARD_PORTIONEN = 4;

// ---------- Zahlen ----------

const BRUECHE: Record<string, number> = {
	'¼': 0.25,
	'½': 0.5,
	'¾': 0.75,
	'⅓': 1 / 3,
	'⅔': 2 / 3,
	'⅛': 0.125,
	'⅜': 0.375
};
const ZAHL = String.raw`(?:\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?(?:\s*[¼½¾⅓⅔⅛⅜])?|[¼½¾⅓⅔⅛⅜])`;
/** „1-2-3-Brot“ ist ein Name, keine Menge. */
const MENGE = new RegExp(String.raw`^(?!\d+-\d+-)(${ZAHL})(?:\s*(?:-|–|bis)\s*(${ZAHL}))?`);

/** Hochgestellte Brüche aus PDFs („¹⁄₈“, „⅟₁₀“) als „1/8“ lesen. */
const HOCH = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const TIEF = '₀₁₂₃₄₅₆₇₈₉';
const bruecheGlaetten = (t: string) =>
	t
		.replace(/⅟/g, '1/')
		.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+(?=[⁄/])/g, (z) => [...z].map((c) => HOCH.indexOf(c)).join(''))
		.replace(/⁄/g, '/')
		.replace(/(\/)([₀₁₂₃₄₅₆₇₈₉]+)/g, (_, b, z) => b + [...z].map((c) => TIEF.indexOf(c)).join(''));

/** „1,5“ → 1.5, „1/2“ → 0.5, „1 1/2“ → 1.5, „2½“ → 2.5. */
export function zahlLesen(t: string): number {
	const s = t.trim().replace(',', '.');
	const gemischt = /^(\d+)\s+(\d+)\/(\d+)$/.exec(s);
	if (gemischt) return Number(gemischt[1]) + Number(gemischt[2]) / Number(gemischt[3]);
	const bruch = /^(\d+)\/(\d+)$/.exec(s);
	if (bruch) return Number(bruch[2]) ? Number(bruch[1]) / Number(bruch[2]) : 0;
	const mitZeichen = /^(\d+(?:\.\d+)?)?\s*([¼½¾⅓⅔⅛⅜])$/.exec(s);
	if (mitZeichen) return Number(mitZeichen[1] ?? 0) + BRUECHE[mitZeichen[2]];
	const n = Number(s);
	return Number.isFinite(n) ? n : 0;
}

// ---------- Einheiten ----------

type EinheitRegel =
	{ faktor: number; einheit: Einheit | 'loeffel' } | { stueckWort: string } | 'bedarf';

/** Schlüssel klein und ohne Punkt. */
const EINHEITEN_TEXT: Record<string, EinheitRegel> = {
	g: { faktor: 1, einheit: 'g' },
	gr: { faktor: 1, einheit: 'g' },
	gramm: { faktor: 1, einheit: 'g' },
	kg: { faktor: 1000, einheit: 'g' },
	kilo: { faktor: 1000, einheit: 'g' },
	pfund: { faktor: 500, einheit: 'g' },
	dag: { faktor: 10, einheit: 'g' },
	dkg: { faktor: 10, einheit: 'g' },
	ml: { faktor: 1, einheit: 'ml' },
	cl: { faktor: 10, einheit: 'ml' },
	dl: { faktor: 100, einheit: 'ml' },
	l: { faktor: 1000, einheit: 'ml' },
	liter: { faktor: 1000, einheit: 'ml' },
	el: { faktor: 15, einheit: 'loeffel' },
	essl: { faktor: 15, einheit: 'loeffel' },
	esslöffel: { faktor: 15, einheit: 'loeffel' },
	tl: { faktor: 5, einheit: 'loeffel' },
	teel: { faktor: 5, einheit: 'loeffel' },
	teelöffel: { faktor: 5, einheit: 'loeffel' },
	kl: { faktor: 5, einheit: 'loeffel' },
	kaffeel: { faktor: 5, einheit: 'loeffel' },
	kaffeelöffel: { faktor: 5, einheit: 'loeffel' },
	löffel: { faktor: 15, einheit: 'loeffel' },
	seidel: { faktor: 300, einheit: 'ml' },
	seiterl: { faktor: 300, einheit: 'ml' },
	stamperl: { faktor: 20, einheit: 'ml' },
	tasse: { faktor: 200, einheit: 'loeffel' },
	tassen: { faktor: 200, einheit: 'loeffel' },
	stk: { faktor: 1, einheit: 'Stk' },
	st: { faktor: 1, einheit: 'Stk' },
	stück: { faktor: 1, einheit: 'Stk' },
	stueck: { faktor: 1, einheit: 'Stk' },
	prise: 'bedarf',
	prisen: 'bedarf',
	msp: 'bedarf',
	messerspitze: 'bedarf',
	messerspitzen: 'bedarf',
	kaffeelöffelspitze: 'bedarf',
	priese: 'bedarf',
	tropfen: 'bedarf',
	schuss: 'bedarf',
	spritzer: 'bedarf',
	etwas: 'bedarf',
	packung: { stueckWort: 'Packung' },
	packungen: { stueckWort: 'Packung' },
	pkg: { stueckWort: 'Packung' },
	pck: { stueckWort: 'Packung' },
	pkt: { stueckWort: 'Packung' },
	päckchen: { stueckWort: 'Päckchen' },
	packerl: { stueckWort: 'Packung' },
	pckg: { stueckWort: 'Packung' },
	handvoll: { stueckWort: 'Handvoll' },
	dose: { stueckWort: 'Dose' },
	dosen: { stueckWort: 'Dose' },
	becher: { stueckWort: 'Becher' },
	bund: { stueckWort: 'Bund' },
	büschel: { stueckWort: 'Büschel' },
	zehe: { stueckWort: 'Zehe' },
	zehen: { stueckWort: 'Zehe' },
	scheibe: { stueckWort: 'Scheibe' },
	scheiben: { stueckWort: 'Scheibe' },
	glas: { stueckWort: 'Glas' },
	gläser: { stueckWort: 'Glas' },
	beutel: { stueckWort: 'Beutel' },
	kopf: { stueckWort: 'Kopf' },
	stange: { stueckWort: 'Stange' },
	stangen: { stueckWort: 'Stange' },
	blatt: { stueckWort: 'Blatt' },
	würfel: { stueckWort: 'Würfel' }
};

/** Flüssiges misst man mit dem Löffel in ml, alles andere in g. */
const FLUESSIG =
	/öl\b|essig|milch|wasser|so(ß|ss)e|sauce|sirup|saft|obers|sahne|wein|brühe|suppe|rum\b/i;

/** Eine Tasse (200 ml) wiegt je nach Zutat verschieden viel, in g. */
const TASSE: [RegExp, number][] = [
	[/staubzucker|puderzucker/i, 110],
	[/zucker/i, 180],
	[/mehl/i, 120],
	[/flocken|kakao/i, 90],
	[/nuss|nüsse|mandel|brösel/i, 100],
	[/grieß|reis\b/i, 160]
];

/** Zutaten, die meist ohne Menge dastehen („Salz und Pfeffer“). */
const BEDARF_WORT =
	'(?:nach (?:bedarf|geschmack|belieben)|zum (?:würzen|bestreuen|garnieren|braten|ausbacken)|n\\. ?b\\.?)';
/** Nur am Ende, mit oder ohne Klammer: „Öl (zum Braten)“. */
const NACH_BEDARF = new RegExp(`(?:\\s*\\(${BEDARF_WORT}\\)|[,\\s]+${BEDARF_WORT})$`, 'i');
/** „gestrichener Teelöffel“ ist ein Teelöffel. */
const LOEFFEL_ART = /^(?:gestr|geh|flach)[a-zäöü]*\.?\s+(?=(?:el|tl|essl|teel|kaffeel|löffel))/i;
/** Zweite Angabe in Klammern gleich nach der Menge: „285 g (3 Stück) Banane“. */
const ZWEITE_MENGE =
	/^\((?:ca\.?\s*)?[\d.,¼½¾⅓⅔⅛⅜/–-]+\s*(?:tsp|tbsp|tl|el|dl|cl|ml|l|g|stück|stk|pcs)\.?\)\s*/i;
/** „½ Tasse Zucker (100 g)“: Gewogen ist genauer als jede Tasse. */
const GEWOGEN =
	/\s*\((?:ca\.?\s*)?(?:\d+(?:[.,]\d+)?\s*(?:-|–)\s*)?(\d+(?:[.,]\d+)?)\s*(g|ml)\)\s*/i;

// ---------- Wörterbuch: Abteilung, Allergene, Ernährung ----------

const ABTEILUNG_REGELN: [RegExp, Abteilung][] = [
	[/tiefkühl|\btk\b|gefroren|fischstäbchen|(?<!kicher)erbsen/i, 'Tiefkühl'],
	[
		/passiert|gehackte tomaten|tomatenmark|dose|marmelade|konfitüre|honig|gurkerl|essiggurk|kichererbsen|kokosmilch|apfelmus|nougatcreme|ketchup|mayonnaise|pesto|senf|mais\b(?!-)/i,
		'Konserven & Gläser'
	],
	[
		/salz|pfeffer|(?:zwiebel|knoblauch)pulver|sesam|nelken|anis\b|safran|austernsauce|worcester|italienische kräuter|öl\b|essig|gewürz|paprikapulver|curry|zimt|muskat|oregano|thymian|majoran|kümmel|brühe|suppenwürfel|rosmarin|chili|lorbeer|sojasauce|sojasoße/i,
		'Gewürze & Öl'
	],
	[
		/fleisch|faschiert|hackfleisch|speck|schinken|wurst|würstel|huhn|hühner|hähnchen|pute|steak|(?<!ma)rind(?!en?\b)|schwein|kalb|(?<!f)lamm|salami|leberkäse|schnitzel/i,
		'Fleisch & Wurst'
	],
	[
		/milch|butter|käse|sahne|obers|rahm|joghurt|jogurt|topfen|quark|\bei(?:er(?!schwamm)[a-zäöüß]*|dotter)?\b|dotter|eigelb|eiklar|eiweiß|margarine|parmesan|mozzarella|mascarpone|emmentaler|gouda|gorgonzola|quimiq|cr[eè]me fra[iî]che|feta|tofu|schmand|hefe|germ\b/i,
		'Kühlregal'
	],
	[
		/brot(?!h)|semmel(?!brösel)|toast|gebäck|brötchen|baguette|weckerl|tortilla|wrap/i,
		'Brot & Gebäck'
	],
	[
		/mehl|zucker|stärke|maizena|puddingpulver|gelatine|glasur|kuvertüre|nougat|biskotten|biskuit|kokosette|kokosflocken|backmalz|vanille|mohn\b|pistazien|nudel|pasta\b|spaghetti|penne|fusilli|reis|haferflocken|grieß|linsen|couscous|bulgur|kakao|backpulver|natron|brösel|müsli|cornflakes|nuss|nüsse|mandel|rosinen|schokolade|polenta|lasagne/i,
		'Trockenware'
	],
	[
		/apfel|äpfel|birne|banane|zitrone|orange|karotte|möhre|zwiebel|knoblauch|kartoffel|erdäpfel|tomate|paprika|zucchini|gurke|salat|kraut|kohl|brokkoli|lauch|porree|sellerie|petersilie|schnittlauch|basilikum|spinat|champignon|pilz|beere|kürbis|ingwer|melone|kiwi|trauben|radieschen|avocado|aubergine|melanzani|fenchel|spargel|bohnen?\b|limette|broccoli|suppengrün|wurzelwerk|dille|minze|\bkren\b|marille|pfirsich|zwetschk|kirsche|ribisel/i,
		'Obst & Gemüse'
	],
	[
		/wasser|saft|sirup|\btee\b|kaffee|\brum\b|wein\b|schnaps|likör|\bmost\b|\bcola\b|limo|mineral/i,
		'Getränke'
	]
];

export function abteilungFuer(name: string): Abteilung {
	return ABTEILUNG_REGELN.find(([re]) => re.test(name))?.[1] ?? 'Sonstiges';
}

/** Pflanzliche „Milch“, „Butter“ usw. sind keine Milchprodukte. */
const PFLANZLICH =
	/kokos[a-zäöüß]*|hafer(milch|drink)|soja(milch|drink|joghurt)|mandel(milch|drink)|reisdrink|erdn[uü]ssbutter|kakaobutter|muskatn[uü]ss/gi;

const ALLERGEN_REGELN: [RegExp, AllergenId][] = [
	[
		/mehl|nudel|spaghetti|penne|fusilli|lasagne|brot|semmel|toast|brösel|grieß|weizen|dinkel|roggen|gerste|hafer|couscous|bulgur|teig|tortilla|wrap|baguette|gebäck|brötchen|weckerl/i,
		'A'
	],
	[/krebs|garnele|shrimp|scampi/i, 'B'],
	[/\bei(?:er(?!schwamm)[a-zäöüß]*|dotter)?\b|eigelb|eiweiß|eiklar|dotter|mayonnaise/i, 'C'],
	[/fisch|thunfisch|lachs|sardelle|forelle|kabeljau/i, 'D'],
	[/erdn[uü]ss/i, 'E'],
	[/soja|tofu/i, 'F'],
	[
		/milch|butter|käse|sahne|obers|rahm|joghurt|jogurt|topfen|quark|parmesan|mozzarella|feta|schmand/i,
		'G'
	],
	[/\bn[uü]ss|haseln[uü]ss|waln[uü]ss|mandel|cashew|pistazie|pekan|macadamia|paran[uü]ss/i, 'H'],
	[/sellerie/i, 'L'],
	[/senf/i, 'M'],
	[/sesam/i, 'N'],
	[/(?<!sch)wein|sulfit/i, 'O'],
	[/lupine/i, 'P'],
	[/muschel|tintenfisch|calamari|schnecke/i, 'R']
];

const FLEISCH =
	/fleisch(?!tomate)|faschiert|hackfleisch|speck|schinken|wurst|würstel|huhn|hühner|hähnchen|pute|steak|(?<!ma)rind(?!en?\b)|schwein|kalb|(?<!f)lamm|salami|leberkäse|schnitzel|gelatine|fisch|thunfisch|lachs|sardelle|garnele|shrimp/i;
const TIERISCH =
	/milch|butter|käse|sahne|obers|rahm|joghurt|jogurt|topfen|quark|parmesan|mozzarella|feta|schmand|\bei(?:er(?!schwamm)[a-zäöüß]*|dotter)?\b|eigelb|eiweiß|eiklar|dotter|honig/i;

/** Vorschläge aus den Zutatennamen: Allergene, vegetarisch, vegan. */
export function ernaehrungAus(namen: string[]): {
	allergene: AllergenId[];
	vegetarisch: boolean;
	vegan: boolean;
} {
	const text = namen.join(' | ');
	const ohnePflanzlich = text.replace(PFLANZLICH, '');
	const allergene = ALLERGEN_REGELN.filter(([re]) => re.test(ohnePflanzlich)).map(([, a]) => a);
	const vegetarisch = !FLEISCH.test(text);
	return { allergene, vegetarisch, vegan: vegetarisch && !TIERISCH.test(ohnePflanzlich) };
}

// ---------- Zutatenzeile ----------

const AUFZAEHLUNG = /^\s*(?:[-–•*·▪◦]|\d+[.)](?=\s)|\(\d+\))\s*/;

/** Spiegelstriche, Nummern und überzählige Leerzeichen weg. */
const putzen = (z: string) => z.replace(AUFZAEHLUNG, '').replace(/\s+/g, ' ').trim();

/**
 * Eine Zutatenzeile („200 g Mehl“, „1/2 l Milch“, „2 Eier“, „1 Prise Salz“,
 * „Salz und Pfeffer“) in eine Zutat je Portion. `null`, wenn die Zeile leer
 * ist. `mitMenge`: Hatte die Zeile eine Menge (für die Abschnittserkennung)?
 */
export function zutatAusZeile(
	zeile: string,
	portionen: number
): { zutat: Zutat; mitMenge: boolean } | null {
	let rest = bruecheGlaetten(putzen(zeile)).replace(
		/^(?:ca\.?|etwa|zirka|rund)\s+(?=[\d¼½¾⅓⅔⅛⅜])/i,
		''
	);
	// „Mehl 300 g“: Menge steht hinten.
	const hinten =
		/^([^\d,;]+?)[\s:]+(\d+(?:[.,]\d+)?\s*(?:g|gr|dag|dkg|kg|ml|cl|dl|l|stk|el|tl))\.?$/i.exec(
			rest
		);
	if (hinten) rest = `${hinten[2]} ${hinten[1]}`;
	if (!rest) return null;
	let menge = 0;
	let mitMenge = false;
	const m = MENGE.exec(rest);
	if (m) {
		// Bei „2–3 Zwiebeln“ lieber mehr einkaufen.
		menge = Math.max(zahlLesen(m[1]), m[2] ? zahlLesen(m[2]) : 0);
		mitMenge = menge > 0;
		rest = rest.slice(m[0].length).trim();
	}
	let einheit: Einheit = 'Stk';
	let faktor = 1;
	let wort = '';
	let loeffel = false;
	let bedarf = !mitMenge;
	if (mitMenge) rest = rest.replace(LOEFFEL_ART, '');
	const e = /^([A-Za-zÄÖÜäöüß]+)\.?(?=\s|$)/.exec(rest);
	const regel = e ? EINHEITEN_TEXT[e[1].toLowerCase()] : undefined;
	if (regel && e) {
		rest = rest.slice(e[0].length).trim();
		if (regel === 'bedarf') bedarf = true;
		else if ('stueckWort' in regel) wort = regel.stueckWort;
		else if (regel.einheit === 'loeffel') {
			loeffel = true;
			faktor = regel.faktor;
		} else {
			einheit = regel.einheit;
			faktor = regel.faktor;
		}
	}
	// Löffel, Tassen und Pfund sind ungenau: Steht das Gewicht dabei, gilt das.
	const gewogen = mitMenge && (loeffel || faktor === 500) ? GEWOGEN.exec(rest) : null;
	if (gewogen) {
		menge = zahlLesen(gewogen[1]);
		einheit = gewogen[2].toLowerCase() as Einheit;
		faktor = 1;
		loeffel = false;
		// „¼ Tasse + 2 EL (75 g) Zucker“: Die 75 g sind schon alles zusammen.
		rest = `${rest.slice(0, gewogen.index)} ${rest.slice(gewogen.index + gewogen[0].length)}`
			.replace(/^\s*\+\s*\S+\s+(?:el|tl)\b/i, '')
			.trim();
	} else if (mitMenge) rest = rest.replace(ZWEITE_MENGE, '');
	// Klammern mit Hinweisen am Ende („(gehackt)“) bleiben im Namen, Kommas danach nicht.
	let name = rest.replace(/^(?:von|vom)\s+/i, '').replace(/,\s*(?:z\. ?b\.|ca\.|etwa).*$/i, '');
	name = name.replace(NACH_BEDARF, '').trim();
	if (!name) return null;
	if (loeffel) {
		einheit = FLUESSIG.test(name) ? 'ml' : 'g';
		if (faktor === 200 && einheit === 'g')
			faktor = TASSE.find(([re]) => re.test(name))?.[1] ?? faktor;
	}
	if (wort) name = `${wort} ${name}`;
	const je = bedarf ? 0 : (menge * faktor) / Math.max(1, portionen);
	return {
		zutat: {
			name: name.charAt(0).toUpperCase() + name.slice(1),
			menge: Math.round(je * 1000) / 1000,
			einheit,
			abteilung: abteilungFuer(name)
		},
		mitMenge
	};
}

// ---------- Text ----------

const UEBERSCHRIFT_ZUTATEN =
	/^(?:zutaten|einkaufsliste|das brauchst du|du brauchst|man braucht)\b/i;
const UEBERSCHRIFT_SCHRITTE =
	/^(?:zubereitung|anleitung|so geht'?s|so wird'?s gemacht|arbeitsschritte|zubereitungsschritte|und so geht'?s)\b/i;
const UNTER_UEBERSCHRIFT = /^(?:für (?:den|die|das)\s+\S+.*:|.*:)$/i;
/** Zwischenüberschriften ohne Doppelpunkt: nur diese, sonst fehlte eine Zutat. */
const UNTER_WORT =
	/^(?:(?:mürb|germ|hefe|biskuit|rühr)?teig|fülle|füllung|glasur|belag|guss|creme|streusel|zum bestreichen)$/i;
const PORTIONEN =
	/(?:für|ergibt|reicht für)\s+(?:ca\.\s*)?(\d+)\s*(?:-\s*\d+\s*)?(personen|portionen|kinder|leute)/i;
/** Stückzahl, Laibe, Liter: nie als Personen lesen (40 Kekse sind nicht 40 Personen). */
const ERGIBT =
	/(?:für|ergibt|ergeben|reicht für|menge:?)\s+(?:ca\.\s*|etwa\s+|zirka\s+)?(\d+(?:[.,]\d+)?)\s*(?:(?:-|–|bis)\s*\d+\s*)?(stück|stk|kekse|muffins|laibe?|kuchen|torten?|bleche?|strudel|zöpfe|zopf|gläser|glas|flaschen?|liter)(?![a-zäöüß])/i;
function ergibtAus(text: string): Ergibt | undefined {
	const m = ERGIBT.exec(text);
	if (!m) return undefined;
	const wort = /^(?:stk|kekse|muffins)$/i.test(m[2]) ? 'Stück' : m[2];
	return {
		menge: Number(m[1].replace(',', '.')),
		einheit: wort[0].toUpperCase() + wort.slice(1).toLowerCase()
	};
}
/**
 * „40 Stück“ ohne Personenzahl: aus dem Gewicht der Zutaten schätzen, für wie
 * viele das reicht, und die Mengen darauf umrechnen. Sonst bleibt die Annahme.
 */
function personenFinden(
	r: { zutaten: Zutat[]; portionen: number; mahlzeiten: MahlzeitArt[]; ergibt?: Ergibt },
	hinweise: string[]
): void {
	const ganz = r.zutaten.map((z) => ({ ...z, menge: z.menge * r.portionen }));
	const geschaetzt = r.ergibt ? personenSchaetzen(ganz, r.mahlzeiten) : null;
	if (geschaetzt) {
		r.portionen = geschaetzt;
		r.zutaten = ganz.map((z) => ({
			...z,
			menge: Math.round((z.menge / geschaetzt) * 1000) / 1000
		}));
	}
	hinweise.unshift(
		r.ergibt
			? `Nur „${ergibtText(r.ergibt)}“ gefunden: ${geschaetzt ? 'aus den Zutaten geschätzt' : 'angenommen'}, dass es für ${r.portionen} Personen reicht. Bitte prüfen.`
			: `Keine Personenzahl gefunden: Mengen sind für ${STANDARD_PORTIONEN} Personen gerechnet.`
	);
}
const DAUER =
	/(?:zubereitungszeit|gesamtzeit|dauer|arbeitszeit|zeit)\s*:?\s*(?:ca\.\s*)?(?:(\d+)\s*(?:std\.?|stunden?|h)\b)?\s*(?:(\d+)\s*(?:min\.?|minuten))?/i;
const NEUER_SCHRITT = /^\s*(?:\d+[.)]|schritt\s+\d+:?)\s+/i;

/** Dauer in Minuten aus „Zubereitungszeit: 1 Std. 15 Min.“. */
function dauerAus(text: string): number | undefined {
	const d = DAUER.exec(text);
	if (!d || (!d[1] && !d[2])) return undefined;
	const min = Number(d[1] ?? 0) * 60 + Number(d[2] ?? 0);
	return min > 0 ? min : undefined;
}

function mahlzeitenAus(text: string): MahlzeitArt[] {
	const t = text.toLowerCase();
	const r: MahlzeitArt[] = [];
	if (/frühstück|müsli|porridge/.test(t)) r.push('Frühstück');
	if (/nachspeise|dessert|kuchen|torte|nachtisch|süßspeise/.test(t)) r.push('Nachspeise');
	if (/keks|kipferl|krapferl|busserl|lebkuchen|cookies|plätzchen|weihnachtsb[aä]ck/.test(t))
		r.push('Kekse');
	if (/beilage/.test(t)) r.push('Beilage');
	if (/getränk|saft|sirup|limonade|bowle|eistee|punsch/.test(t)) r.push('Getränk');
	if (/jause|snack|brotzeit/.test(t)) r.push('Jause');
	return MAHLZEIT_ARTEN.filter((m) => r.includes(m));
}

/**
 * Ein Rezept aus Fließtext. Erkennt Titel, „für N Personen“, Dauer und die
 * Abschnitte Zutaten/Zubereitung, auch ohne Überschriften: Dann gelten
 * Zeilen mit Menge als Zutaten, längere Sätze danach als Schritte.
 * Gebrochene Zeilen (PDF) werden zu ganzen Schritten zusammengefügt.
 */
export function rezeptAusText(text: string, quelle?: string): Erkannt | null {
	const zeilen = text
		.replace(/\r/g, '')
		.split('\n')
		.map((z) => z.replace(/\s+/g, ' ').trim())
		.filter(Boolean)
		.slice(0, 2000);
	if (zeilen.length === 0) return null;
	const hinweise: string[] = [];
	const ganz = zeilen.join('\n');
	const p = PORTIONEN.exec(ganz);
	const portionen = p ? Math.max(1, Math.min(500, Number(p[1]))) : STANDARD_PORTIONEN;
	const ergibt = ergibtAus(ganz);

	let titel = '';
	const zutaten: Zutat[] = [];
	const schritte: string[] = [];
	let abschnitt: 'kopf' | 'zutaten' | 'schritte' = 'kopf';
	let schrittOffen = false;
	const kopf: string[] = [];
	/** Kommt noch eine Überschrift „Zubereitung“, ist bis dahin alles Zutat. */
	const schritteAb = zeilen.findIndex((z) => UEBERSCHRIFT_SCHRITTE.test(putzen(z)));

	for (const [nr, roh] of zeilen.entries()) {
		const z = putzen(roh);
		if (UEBERSCHRIFT_ZUTATEN.test(z)) {
			abschnitt = 'zutaten';
			continue;
		}
		if (UEBERSCHRIFT_SCHRITTE.test(z)) {
			abschnitt = 'schritte';
			schrittOffen = false;
			continue;
		}
		if (
			abschnitt !== 'schritte' &&
			(PORTIONEN.test(z) || ERGIBT.test(z) || dauerAus(z)) &&
			z.length < 60
		)
			continue;
		if (abschnitt === 'zutaten') {
			// Zwischenüberschriften wie „Für den Teig:“ überspringen.
			if ((UNTER_UEBERSCHRIFT.test(z) || UNTER_WORT.test(z)) && !MENGE.test(bruecheGlaetten(z)))
				continue;
			// Ein langer Satz ohne Menge beendet die Zutaten (Zubereitung ohne Überschrift).
			const satz = z.length > 60 || (/[.!]$/.test(z) && z.includes(' '));
			if (!MENGE.test(bruecheGlaetten(z)) && satz && nr > schritteAb) {
				abschnitt = 'schritte';
			} else {
				const r = zutatAusZeile(z, portionen);
				if (r) zutaten.push(r.zutat);
				continue;
			}
		}
		if (abschnitt === 'kopf') {
			const r = MENGE.test(bruecheGlaetten(z)) ? zutatAusZeile(z, portionen) : null;
			if (r?.mitMenge && z.length <= 60) {
				abschnitt = 'zutaten';
				zutaten.push(r.zutat);
				continue;
			}
			if (!titel && z.length <= 80 && !/^(?:rezept:?|seite \d+.*)$/i.test(z)) {
				// „nach Kathi F.“ behält den Punkt.
				titel = z.replace(/:$|(?<!\s\p{Lu})\.$/u, '');
				continue;
			}
			// Einleitungstext vor den Zutaten fällt weg, außer es kommt sonst nichts mehr.
			kopf.push(z);
			continue;
		}
		// Schritte
		if (/^seite \d+/i.test(z) || /^\d+$/.test(z)) continue;
		const neu = NEUER_SCHRITT.test(roh) || AUFZAEHLUNG.test(roh) || !schrittOffen;
		const satz = roh.replace(NEUER_SCHRITT, '').replace(AUFZAEHLUNG, '').trim();
		if (neu || schritte.length === 0) schritte.push(satz);
		else schritte[schritte.length - 1] += ` ${satz}`;
		schrittOffen = !/[.!?]$/.test(satz);
	}

	if (!zutaten.length && !schritte.length)
		for (const z of kopf) {
			const r = z.length <= 60 && !/[.!?]$/.test(z) ? zutatAusZeile(z, portionen) : null;
			if (r && !schritte.length) zutaten.push(r.zutat);
			else schritte.push(z);
		}
	if (!titel) {
		titel = 'Neues Rezept';
		hinweise.push('Kein Titel gefunden.');
	}
	if (zutaten.length === 0) hinweise.push('Keine Zutaten erkannt.');
	if (zutaten.some((z) => z.menge === 0))
		hinweise.push(
			'Zutaten ohne Menge stehen „nach Bedarf“ und kommen nicht auf die Einkaufsliste.'
		);
	const ern = ernaehrungAus(zutaten.map((z) => z.name));
	const r: Erkannt = {
		name: titel.slice(0, REZEPT_MAX.text),
		...ern,
		zutaten: zutaten.slice(0, REZEPT_MAX.zutaten),
		mahlzeiten: mahlzeitenAus(`${titel} ${ganz.slice(0, 300)}`),
		portionen,
		...(ergibt ? { ergibt } : {}),
		zubereitung: schritte.map((s) => s.slice(0, REZEPT_MAX.schritt)).slice(0, REZEPT_MAX.schritte),
		dauer: dauerAus(ganz),
		...(quelle ? { quelle } : {}),
		hinweise
	};
	if (!p) personenFinden(r, hinweise);
	return r;
}

// ---------- schema.org (JSON-LD) ----------

type Json = unknown;
const istObjekt = (x: Json): x is Record<string, Json> =>
	!!x && typeof x === 'object' && !Array.isArray(x);
const text = (x: Json): string =>
	typeof x === 'string' ? x : typeof x === 'number' ? String(x) : '';
/** HTML-Reste aus Texten der Seite entfernen (nie als HTML anzeigen). */
const ohneHtml = (t: string) =>
	t
		.replace(/<[^>]*>/g, ' ')
		.replace(/&shy;|\u00ad/g, '')
		.replace(/&nbsp;/g, ' ')
		.replace(/&amp;/g, '&')
		.replace(/&quot;/g, '"')
		.replace(/&#39;|&apos;/g, "'")
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/\s+/g, ' ')
		.replace(/\s+([.,!?;:])/g, '$1')
		.trim();

function istRezept(o: Record<string, Json>): boolean {
	const t = o['@type'];
	return t === 'Recipe' || (Array.isArray(t) && t.includes('Recipe'));
}

function rezeptObjekte(x: Json, tiefe = 0): Record<string, Json>[] {
	if (tiefe > 5) return [];
	if (Array.isArray(x)) return x.flatMap((y) => rezeptObjekte(y, tiefe + 1));
	if (!istObjekt(x)) return [];
	if (istRezept(x)) return [x];
	return rezeptObjekte(x['@graph'], tiefe + 1);
}

/** ISO-8601-Dauer („PT1H30M“) in Minuten. */
export function isoDauer(t: string): number | undefined {
	const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?/.exec(t.trim());
	if (!m) return undefined;
	const min = Number(m[1] ?? 0) * 1440 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0);
	return min > 0 ? min : undefined;
}

function schritteAus(x: Json, tiefe = 0): string[] {
	if (tiefe > 4) return [];
	if (typeof x === 'string') return x.split(/\n+/).map(ohneHtml).filter(Boolean);
	if (Array.isArray(x)) return x.flatMap((y) => schritteAus(y, tiefe + 1));
	if (!istObjekt(x)) return [];
	if (x.itemListElement) return schritteAus(x.itemListElement, tiefe + 1);
	const t = ohneHtml(text(x.text) || text(x.name));
	return t ? [t] : [];
}

/** Ein schema.org-`Recipe` (aus JSON-LD) in einen Vorschlag. */
export function rezeptAusSchema(r: Record<string, Json>, quelle?: string): Erkannt {
	const hinweise: string[] = [];
	const yieldText = Array.isArray(r.recipeYield)
		? r.recipeYield.map(text).join(' ')
		: text(r.recipeYield);
	const ergibt = ergibtAus(`ergibt ${yieldText}`);
	const y = /(\d+)(?:\s*(?:-|–|bis)\s*\d+)?\s*(?:person|portion|serving|kinder|leute)/i.exec(
		yieldText
	);
	const nurZahl = ergibt ? null : /(\d+)/.exec(yieldText);
	const zahl = y ?? nurZahl;
	const portionen = zahl ? Math.max(1, Math.min(500, Number(zahl[1]))) : STANDARD_PORTIONEN;
	const zeilen = (Array.isArray(r.recipeIngredient) ? r.recipeIngredient : []).map((z) =>
		ohneHtml(text(z))
	);
	const zutaten = zeilen
		.map((z) => zutatAusZeile(z, portionen)?.zutat)
		.filter((z): z is Zutat => !!z)
		.slice(0, REZEPT_MAX.zutaten);
	if (zutaten.some((z) => z.menge === 0))
		hinweise.push(
			'Zutaten ohne Menge stehen „nach Bedarf“ und kommen nicht auf die Einkaufsliste.'
		);
	const name = ohneHtml(text(r.name)) || 'Neues Rezept';
	const url = text(r.url) || quelle;
	const erkannt: Erkannt = {
		name: name.slice(0, REZEPT_MAX.text),
		...ernaehrungAus(zutaten.map((z) => z.name)),
		zutaten,
		mahlzeiten: mahlzeitenAus(`${name} ${text(r.recipeCategory)}`),
		portionen,
		...(ergibt ? { ergibt } : {}),
		zubereitung: schritteAus(r.recipeInstructions)
			.map((s) => s.slice(0, REZEPT_MAX.schritt))
			.slice(0, REZEPT_MAX.schritte),
		dauer: isoDauer(text(r.totalTime) || text(r.cookTime)),
		...(url ? { quelle: url.slice(0, REZEPT_MAX.quelle) } : {}),
		hinweise
	};
	if (!zahl) personenFinden(erkannt, hinweise);
	return erkannt;
}

/**
 * Rezepte aus dem Quelltext einer Webseite (`<script type="application/ld+json">`).
 * Für den Link-Import mit Server und schon jetzt, wenn jemand den Quelltext einfügt.
 */
export function rezepteAusHtml(html: string, quelle?: string): Erkannt[] {
	const blocke = [
		...html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)
	];
	const roh = blocke.length ? blocke.map((b) => b[1]) : /^\s*[[{]/.test(html) ? [html] : [];
	const r: Erkannt[] = [];
	for (const b of roh.slice(0, 20)) {
		try {
			for (const o of rezeptObjekte(JSON.parse(b))) r.push(rezeptAusSchema(o, quelle));
		} catch {
			// Kaputtes JSON in einem Block: die anderen trotzdem lesen.
		}
	}
	return r.slice(0, 20);
}

// ---------- Datei der Sammlung ----------

export const DATEI_FORMAT = 'jungschar-hub-rezepte';
export const DATEI_MAX_BYTES = 2 * 1024 * 1024;

export type DateiErgebnis = { rezepte: Erkannt[]; fehler?: string };

/**
 * Eine Datei aus „Exportieren“ (oder eine Liste solcher Rezepte) lesen.
 * Unbekannte Felder fallen weg, gesäubert wird beim Übernehmen.
 */
export function rezepteAusDatei(inhalt: string): DateiErgebnis {
	if (inhalt.length > DATEI_MAX_BYTES)
		return { rezepte: [], fehler: 'Die Datei ist größer als 2 MB.' };
	let daten: Json;
	try {
		daten = JSON.parse(inhalt);
	} catch {
		// Vielleicht eine gespeicherte Webseite mit schema.org-Daten.
		const html = rezepteAusHtml(inhalt);
		return html.length
			? { rezepte: html }
			: { rezepte: [], fehler: 'Die Datei ist kein gültiges JSON.' };
	}
	const liste = istObjekt(daten) && daten.format === DATEI_FORMAT ? daten.rezepte : daten;
	if (!Array.isArray(liste)) {
		const schema = rezeptObjekte(daten);
		if (schema.length) return { rezepte: schema.slice(0, 20).map((o) => rezeptAusSchema(o)) };
		return { rezepte: [], fehler: 'In der Datei stehen keine Rezepte.' };
	}
	if (istObjekt(daten) && typeof daten.version === 'number' && daten.version > 1)
		return { rezepte: [], fehler: 'Die Datei stammt aus einer neueren Version.' };
	const rezepte: Erkannt[] = [];
	for (const x of liste.slice(0, REZEPT_MAX.rezepte)) {
		if (!istObjekt(x)) continue;
		if (istRezept(x)) {
			rezepte.push(rezeptAusSchema(x));
			continue;
		}
		const name = text(x.name).trim();
		if (!name) continue;
		rezepte.push({
			name,
			vegetarisch: x.vegetarisch === true,
			vegan: x.vegan === true,
			allergene: (Array.isArray(x.allergene) ? x.allergene : []) as AllergenId[],
			zutaten: (Array.isArray(x.zutaten) ? x.zutaten : []).filter(istObjekt).map((z) => ({
				name: text(z.name),
				menge: Number(z.menge) || 0,
				einheit: text(z.einheit) as Einheit,
				abteilung: text(z.abteilung) as Abteilung
			})),
			mahlzeiten: (Array.isArray(x.mahlzeiten) ? x.mahlzeiten : []) as MahlzeitArt[],
			portionen: Number(x.portionen) || 1,
			ergibt: istObjekt(x.ergibt) ? (x.ergibt as Erkannt['ergibt']) : undefined,
			zubereitung: (Array.isArray(x.zubereitung) ? x.zubereitung : []).map(text),
			dauer: Number(x.dauer) || undefined,
			quelle: text(x.quelle) || undefined,
			// Seit E2c (ältere Dateien haben sie nicht); gesäubert wird beim Übernehmen.
			beschreibung: text(x.beschreibung) || undefined,
			tipp: text(x.tipp) || undefined,
			schwierigkeit: (text(x.schwierigkeit) || undefined) as Erkannt['schwierigkeit'],
			bild: (text(x.bild) || undefined) as Erkannt['bild'],
			hinweise: []
		});
	}
	if (liste.length > REZEPT_MAX.rezepte)
		return { rezepte, fehler: `Nur die ersten ${REZEPT_MAX.rezepte} Rezepte werden gelesen.` };
	return rezepte.length ? { rezepte } : { rezepte, fehler: 'In der Datei stehen keine Rezepte.' };
}

/** Die ganze Sammlung als Datei (ohne Archiv-Kennzeichen und Datum). */
export function rezepteAlsDatei(rezepte: readonly RezeptEntwurf[]): string {
	return JSON.stringify(
		{
			format: DATEI_FORMAT,
			version: 1,
			rezepte: rezepte.map((r) => ({
				name: r.name,
				mahlzeiten: r.mahlzeiten,
				vegetarisch: r.vegetarisch,
				vegan: r.vegan,
				allergene: r.allergene,
				portionen: r.portionen,
				...(r.ergibt ? { ergibt: r.ergibt } : {}),
				zutaten: r.zutaten,
				zubereitung: r.zubereitung,
				...(r.dauer ? { dauer: r.dauer } : {}),
				...(r.quelle ? { quelle: r.quelle } : {}),
				...(r.beschreibung ? { beschreibung: r.beschreibung } : {}),
				...(r.tipp ? { tipp: r.tipp } : {}),
				...(r.schwierigkeit ? { schwierigkeit: r.schwierigkeit } : {}),
				...(r.bild ? { bild: r.bild } : {})
			}))
		},
		null,
		1
	);
}
