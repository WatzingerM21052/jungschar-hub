import { aktionenLaden, serverAktionen } from './aktionen.svelte';
import { fundArchivLaden, fundLaden, serverFundArchiv, serverFunde } from './fund.svelte';
import { galerieLaden, serverGalerie } from './galerie.svelte';
import { postLaden, serverPost } from './post.svelte';

/*
 * Das Archiv des echten Kontos (Entscheidung 0025) hat keinen eigenen Speicher:
 * Es zeigt, was die Bereiche ohnehin laden, dazu ausgetragene Fundstücke.
 */
const stand = $state({ versucht: false, erreichbar: true });

export async function archivLaden(): Promise<void> {
	stand.versucht = false;
	const alle = await Promise.all([
		aktionenLaden(),
		postLaden(),
		galerieLaden(),
		fundLaden(),
		fundArchivLaden()
	]);
	stand.erreichbar = alle.every(Boolean);
	stand.versucht = true;
}
/** Sind alle Bereiche da? Vorher wäre „nichts im Archiv“ vielleicht falsch. */
export const archivDa = (): boolean =>
	[serverAktionen(), serverPost(), serverGalerie(), serverFunde(), serverFundArchiv()].every(
		(x) => x !== null
	);
/** Fehlt gerade etwas, weil der Server nicht antwortet? */
export const archivFehlt = (): boolean => stand.versucht && !stand.erreichbar;
