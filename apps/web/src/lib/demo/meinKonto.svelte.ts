import { anzeigeVon } from '../echt/identitaet';
import { geraet } from '../testraum/art';
import { kontoStand } from '../testraum/kontoStand.svelte';
import { ansichtVon, konten, type Konto } from './konten';
import { demo } from './zustand.svelte';

/** Solange das echte Konto noch lädt: nie ersatzweise eine Testperson. */
const NIEMAND: Konto = {
	rolle: 'eltern',
	titel: '',
	name: '',
	email: '',
	initialen: '',
	farbe: 'var(--akzent)',
	start: '/'
};

/** Das eingeloggte Konto, wie die Oberfläche es zeigt: echt oder die gewählte Testperson. */
export function meinKonto(): Konto {
	if (geraet.echt) return kontoStand.wert ? anzeigeVon(kontoStand.wert) : NIEMAND;
	return konten[ansichtVon(demo.hauptrolle, demo.ichId, demo.kontoId)];
}
