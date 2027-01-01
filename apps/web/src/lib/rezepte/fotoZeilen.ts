/*
 * Was die Texterkennung bei Rezepten gern verwechselt (Entscheidung 0043).
 * Ausgebessert wird nur, was im Rezept sonst keinen Sinn ergibt.
 */
const FLUESSIG =
	'\\p{L}*(?:wasser|milch|brühe|suppe|fond|saft|obers|sahne|rahm|wein|most|sirup|öl|essig|joghurt|tee)';
/** „1 l Milch“ kommt als „11 Milch“, „1 1 Milch“ oder „1 | Milch“ an. */
const LITER = new RegExp(
	`^([^\\p{L}\\d]*)(\\d{1,2}(?:[.,/]\\d{1,2})?|[½¼¾])\\s?[1I|!]\\s+(?=(?:\\p{L}+[es]\\s)?${FLUESSIG}(?![\\p{L}]))`,
	'iu'
);
/** „3EL“, „3 El“ und „200g“ bekommen ihre übliche Schreibweise. */
const LOEFFEL = /(\d|[½¼¾])\s?([ET])[L1I|](?=\s)/gi;
/** „3ELÖl“ und „450gReis“: Zwischen Einheit und Zutat fehlt der Abstand. */
const GEKLEBT = /^(\P{L}*[\d½¼¾])\s?(EL|TL|kg|dag|g|ml|cl|dl|l)(?=\p{Lu}\p{Ll})/u;

export const fotoZeilen = (text: string): string =>
	text
		.split('\n')
		.map((z) =>
			z
				.trim()
				.replace(/([Öö])[I|](?!\p{L})/gu, '$1l')
				.replace(GEKLEBT, '$1 $2 ')
				.replace(LITER, '$1$2 l ')
				.replace(LOEFFEL, (_, n: string, x: string) => `${n} ${x.toUpperCase()}L`)
		)
		.filter(Boolean)
		.join('\n');
