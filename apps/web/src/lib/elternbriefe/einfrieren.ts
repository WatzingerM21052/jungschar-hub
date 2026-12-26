/**
 * Ein Brief, wie er an die Familien geht (Entscheidung 0019). Verschickt heißt
 * unveränderlich, darum gehen die Daten der Aktion oder des Elternabends mit.
 * Es ist eine Positivliste: nur, was der Brief wirklich zeigt. Notizen und
 * Kennungen von Personen bleiben bei der Leitung.
 */
import type { BausteinArt, Elternbrief } from './modell';
import { offenePlatzhalter, type BriefKontext } from './platzhalter';
import { termineImZeitraum } from './termine';

export type PostBrief = Omit<
	Elternbrief,
	'id' | 'gruppen' | 'erstellt' | 'von' | 'vonId' | 'verschickt'
>;
export type BriefInhalt = { brief: PostBrief; kontext: BriefKontext };

export function einfrieren(b: Elternbrief, k: BriefKontext): BriefInhalt {
	const hat = (art: BausteinArt) => b.bausteine.some((x) => x.art === art);
	// Ohne Werte sind alle verwendeten Platzhalter offen.
	const platzhalter = offenePlatzhalter(b, {});
	const werte = Object.fromEntries(
		Object.entries(b.werte ?? {}).filter(([id]) => platzhalter.some((p) => p === id))
	);
	const kontext: BriefKontext = {
		heute: k.heute,
		gruppenNamen: k.gruppenNamen,
		leitung: hat('team') || platzhalter.includes('Leitung') ? k.leitung : [],
		termine: b.bausteine.flatMap((x) =>
			x.art === 'termine' ? termineImZeitraum(k.termine ?? [], x.von, x.bis) : []
		)
	};
	if (k.aktion) {
		const { titel, beginn, ende, ort, kosten, anmeldeschluss, fuer, ablauf } = k.aktion;
		kontext.aktion = {
			...{ titel, beginn, ende, ort, kosten, anmeldeschluss, fuer },
			ablauf: hat('ablauf') ? ablauf : []
		};
	}
	if (k.elternabend) {
		const { titel, datum, beginn, ende, ort, tagesordnung } = k.elternabend;
		kontext.elternabend = {
			...{ titel, datum, beginn, ende, ort },
			tagesordnung: hat('tagesordnung')
				? tagesordnung.map((p) => ({ k: p.k, titel: p.titel, dauer: p.dauer, wer: p.wer }))
				: []
		};
	}
	if (k.lager) {
		const { abfahrt, rueckkehr, telefon, packliste, tage } = k.lager;
		kontext.lager = {
			abfahrt,
			rueckkehr,
			telefon: platzhalter.includes('Lagertelefon') ? telefon : undefined,
			packliste: hat('packliste') ? packliste : [],
			tage: hat('ablauf') ? tage.map((t) => ({ datum: t.datum, titel: t.titel })) : []
		};
	}
	const { vorlage, titel, bezug, bausteine } = b;
	// Als JSON, wie am Server: keine Proxys, keine leeren Felder.
	return JSON.parse(
		JSON.stringify({ brief: { vorlage, titel, bezug, bausteine, werte }, kontext })
	) as BriefInhalt;
}
