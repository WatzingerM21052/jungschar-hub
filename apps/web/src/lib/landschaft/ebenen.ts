/**
 * Ebenen der Startseiten-Landschaft (Rework P6, Spez. §4, Brief §4.1): eine
 * zusammenhängende Welt vom Himmel bis zu den Erdschichten, hinter dem Inhalt
 * der Startseite und über ihre ganze Scrollhöhe.
 *
 * **Phase 4 tauscht hier nur die Grafiken:** die Dateien unter
 * `static/landschaft/` ersetzen (SVG oder WebP mit transparentem Hintergrund,
 * Art Direction in `docs/design-rework-2.0/art-direction.md`) und bei Bedarf
 * `bild`, `hoehe` und `versatz` anpassen. `Landschaft.svelte` bleibt gleich.
 *
 * Maße in px. Himmel und Wiese sind Farbverläufe in `Landschaft.svelte`, die
 * Wiese beginnt an der Unterkante der letzten oberen Ebene.
 */
export type EbenenBild = `ebene-${'wolken' | 'huegel' | 'wald' | 'lager' | 'boden'}.svg`;

export type Ebene = {
	id: 'wolken' | 'huegel' | 'wald' | 'lager' | 'boden';
	/**
	 * Datei unter `static/landschaft/`. Der Typ nennt die vorhandenen Dateien
	 * (`asset()` prüft sie); wer in Phase 4 auf WebP wechselt, passt ihn mit an.
	 */
	bild: EbenenBild;
	/** Woran die Ebene hängt: am oberen oder am unteren Rand der Seite. */
	anker: 'oben' | 'unten';
	/** Abstand vom Anker. */
	versatz: number;
	hoehe: number;
	/** Nahtlos kachelbar: wiederholt sich in der Breite. Sonst mittig, einmal. */
	kachel: boolean;
	/**
	 * Parallax-Weg in px über den ganzen Scrollweg. Oben verankerte Ebenen
	 * sinken um diesen Wert (fern = viel), unten verankerte steigen von diesem
	 * Wert auf 0. `0` = steht still.
	 */
	tiefe: number;
	/** Abweichende Maße unter 960 px. */
	handy?: { versatz: number; hoehe: number };
};

/** Von hinten nach vorn. */
export const ebenen: Ebene[] = [
	{
		id: 'wolken',
		bild: 'ebene-wolken.svg',
		anker: 'oben',
		versatz: 0,
		hoehe: 200,
		kachel: false,
		tiefe: 70,
		handy: { versatz: 0, hoehe: 160 }
	},
	{
		id: 'huegel',
		bild: 'ebene-huegel.svg',
		anker: 'oben',
		versatz: 96,
		hoehe: 190,
		kachel: true,
		tiefe: 36,
		handy: { versatz: 92, hoehe: 140 }
	},
	{
		id: 'wald',
		bild: 'ebene-wald.svg',
		anker: 'oben',
		versatz: 170,
		hoehe: 250,
		kachel: true,
		tiefe: 14,
		handy: { versatz: 142, hoehe: 190 }
	},
	{
		id: 'lager',
		bild: 'ebene-lager.svg',
		anker: 'unten',
		versatz: 84,
		hoehe: 300,
		kachel: false,
		tiefe: 28,
		handy: { versatz: 64, hoehe: 250 }
	},
	{
		id: 'boden',
		bild: 'ebene-boden.svg',
		anker: 'unten',
		versatz: 0,
		hoehe: 96,
		kachel: true,
		tiefe: 0,
		handy: { versatz: 0, hoehe: 76 }
	}
];

/** Unterkante der letzten oberen Ebene: Dort beginnt die Wiese. */
export function wieseAb(liste: readonly Ebene[], handy: boolean): number {
	return Math.max(
		0,
		...liste
			.filter((e) => e.anker === 'oben' && e.id !== 'wolken')
			.map((e) => {
				const m = handy && e.handy ? e.handy : e;
				return m.versatz + m.hoehe;
			})
	);
}
