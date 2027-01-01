<script lang="ts">
	import {
		demo,
		erkennungSetzen,
		erkennungsFotoLoeschen,
		erkennungsFotoSetzen
	} from '#lib/demo/zustand.svelte.ts';
	import {
		erkennungSeiten,
		erkennungsFoto,
		erkennungWirksam
	} from '#lib/verwaltung/erkennungsfoto.ts';
	import type { FotoSeite, Kind } from '#lib/verwaltung/modell.ts';
	import ErkennungsFotoKarte from './ErkennungsFotoKarte.svelte';

	/* „Foto zum Erkennen“ in der Testversion. Die Rechte prüfen die Aktionen im Zustand selbst. */
	let {
		kind,
		stichtag,
		seite,
		istSelbst
	}: {
		kind: Kind;
		stichtag: string;
		/** Die Seite, die das angemeldete Konto entscheidet. */
		seite: FotoSeite;
		istSelbst: boolean;
	} = $props();

	const an = (s: FotoSeite) => kind.einwilligung.erkennung?.[s] !== undefined;
	const ergebnis = (ok: boolean) => (ok ? undefined : 'Das war nicht möglich.');
</script>

<ErkennungsFotoKarte
	vorname={kind.vorname}
	{istSelbst}
	beide={erkennungSeiten(kind, stichtag).length === 2}
	eingeschaltet={an(seite)}
	andereAn={an(seite === 'eltern' ? 'selbst' : 'eltern')}
	wirksam={erkennungWirksam(kind, stichtag)}
	foto={demo.kontoId
		? erkennungsFoto(kind, { art: 'familie', kontoId: demo.kontoId }, stichtag)
		: undefined}
	onschalten={(neu) => ergebnis(erkennungSetzen(kind.id, seite, neu, stichtag))}
	onfoto={(bild) => ergebnis(erkennungsFotoSetzen(kind.id, bild, stichtag))}
	onloeschen={() => ergebnis(erkennungsFotoLoeschen(kind.id, stichtag))}
/>
