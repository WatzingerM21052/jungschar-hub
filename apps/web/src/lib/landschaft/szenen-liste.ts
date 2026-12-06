// Erzeugt von tools/bildwelt/landschaft-szenen.mjs, nicht von Hand ändern.
import type { Tageszeit } from '#lib/tageszeit.ts';

export type SzenenWelt =
	'wald' | 'klar' | 'bento' | 'kirchenjahr' | 'abenteuer' | 'zelt' | 'alm' | 'hofkirchen' | 'wiese';
export type Szene = { id: string; licht: boolean };
export type SzenenBild =
	| 'wald/szene-morgen-fruehstueck.svg'
	| 'wald/szene-morgen-verschlafen.svg'
	| 'wald/szene-morgen-zaehneputzen.svg'
	| 'wald/szene-morgen-gymnastik.svg'
	| 'wald/szene-vormittag-aufbruch.svg'
	| 'wald/szene-vormittag-fangen.svg'
	| 'wald/szene-vormittag-holz.svg'
	| 'wald/szene-vormittag-basteln.svg'
	| 'wald/szene-nachmittag-jause.svg'
	| 'wald/szene-nachmittag-tauziehen.svg'
	| 'wald/szene-nachmittag-heimkehr.svg'
	| 'wald/szene-nachmittag-ballspiel.svg'
	| 'wald/szene-nachmittag-schnitzen.svg'
	| 'wald/szene-nachmittag-drachen.svg'
	| 'wald/szene-abend-essen.svg'
	| 'wald/szene-abend-stockbrot.svg'
	| 'wald/szene-abend-gitarre.svg'
	| 'wald/szene-abend-geschichte.svg'
	| 'wald/szene-abend-abwasch.svg'
	| 'wald/szene-nacht-schlafen.svg'
	| 'wald/szene-nacht-sterne.svg'
	| 'wald/szene-nacht-nachtwanderung.svg'
	| 'wald/szene-nacht-nachtwanderung-licht.svg'
	| 'wald/szene-nacht-wache.svg'
	| 'wald/szene-nacht-grusel.svg'
	| 'wald/szene-nacht-grusel-licht.svg'
	| 'klar/szene-morgen-fruehstueck.svg'
	| 'klar/szene-morgen-verschlafen.svg'
	| 'klar/szene-morgen-zaehneputzen.svg'
	| 'klar/szene-morgen-gymnastik.svg'
	| 'klar/szene-morgen-fahne.svg'
	| 'klar/szene-vormittag-aufbruch.svg'
	| 'klar/szene-vormittag-fangen.svg'
	| 'klar/szene-vormittag-holz.svg'
	| 'klar/szene-vormittag-basteln.svg'
	| 'klar/szene-vormittag-kajak.svg'
	| 'klar/szene-nachmittag-jause.svg'
	| 'klar/szene-nachmittag-tauziehen.svg'
	| 'klar/szene-nachmittag-heimkehr.svg'
	| 'klar/szene-nachmittag-ballspiel.svg'
	| 'klar/szene-nachmittag-schnitzen.svg'
	| 'klar/szene-nachmittag-baden.svg'
	| 'klar/szene-abend-essen.svg'
	| 'klar/szene-abend-stockbrot.svg'
	| 'klar/szene-abend-gitarre.svg'
	| 'klar/szene-abend-geschichte.svg'
	| 'klar/szene-abend-abwasch.svg'
	| 'klar/szene-nacht-schlafen.svg'
	| 'klar/szene-nacht-sterne.svg'
	| 'klar/szene-nacht-nachtwanderung.svg'
	| 'klar/szene-nacht-nachtwanderung-licht.svg'
	| 'klar/szene-nacht-wache.svg'
	| 'klar/szene-nacht-grusel.svg'
	| 'klar/szene-nacht-grusel-licht.svg'
	| 'bento/szene-morgen-fruehstueck.svg'
	| 'bento/szene-morgen-verschlafen.svg'
	| 'bento/szene-morgen-zaehneputzen.svg'
	| 'bento/szene-morgen-gymnastik.svg'
	| 'bento/szene-vormittag-aufbruch.svg'
	| 'bento/szene-vormittag-fangen.svg'
	| 'bento/szene-vormittag-holz.svg'
	| 'bento/szene-vormittag-basteln.svg'
	| 'bento/szene-vormittag-baumhaus.svg'
	| 'bento/szene-nachmittag-jause.svg'
	| 'bento/szene-nachmittag-tauziehen.svg'
	| 'bento/szene-nachmittag-heimkehr.svg'
	| 'bento/szene-nachmittag-ballspiel.svg'
	| 'bento/szene-nachmittag-schnitzen.svg'
	| 'bento/szene-abend-essen.svg'
	| 'bento/szene-abend-stockbrot.svg'
	| 'bento/szene-abend-gitarre.svg'
	| 'bento/szene-abend-geschichte.svg'
	| 'bento/szene-abend-abwasch.svg'
	| 'bento/szene-nacht-schlafen.svg'
	| 'bento/szene-nacht-sterne.svg'
	| 'bento/szene-nacht-nachtwanderung.svg'
	| 'bento/szene-nacht-nachtwanderung-licht.svg'
	| 'bento/szene-nacht-wache.svg'
	| 'bento/szene-nacht-grusel.svg'
	| 'bento/szene-nacht-grusel-licht.svg'
	| 'kirchenjahr/szene-morgen-fruehstueck.svg'
	| 'kirchenjahr/szene-morgen-verschlafen.svg'
	| 'kirchenjahr/szene-morgen-zaehneputzen.svg'
	| 'kirchenjahr/szene-morgen-gymnastik.svg'
	| 'kirchenjahr/szene-vormittag-aufbruch.svg'
	| 'kirchenjahr/szene-vormittag-fangen.svg'
	| 'kirchenjahr/szene-vormittag-holz.svg'
	| 'kirchenjahr/szene-vormittag-basteln.svg'
	| 'kirchenjahr/szene-nachmittag-jause.svg'
	| 'kirchenjahr/szene-nachmittag-tauziehen.svg'
	| 'kirchenjahr/szene-nachmittag-heimkehr.svg'
	| 'kirchenjahr/szene-nachmittag-ballspiel.svg'
	| 'kirchenjahr/szene-nachmittag-schnitzen.svg'
	| 'kirchenjahr/szene-abend-essen.svg'
	| 'kirchenjahr/szene-abend-stockbrot.svg'
	| 'kirchenjahr/szene-abend-gitarre.svg'
	| 'kirchenjahr/szene-abend-geschichte.svg'
	| 'kirchenjahr/szene-abend-abwasch.svg'
	| 'kirchenjahr/szene-abend-laternen.svg'
	| 'kirchenjahr/szene-abend-laternen-licht.svg'
	| 'kirchenjahr/szene-nacht-schlafen.svg'
	| 'kirchenjahr/szene-nacht-sterne.svg'
	| 'kirchenjahr/szene-nacht-nachtwanderung.svg'
	| 'kirchenjahr/szene-nacht-nachtwanderung-licht.svg'
	| 'kirchenjahr/szene-nacht-wache.svg'
	| 'kirchenjahr/szene-nacht-grusel.svg'
	| 'kirchenjahr/szene-nacht-grusel-licht.svg'
	| 'abenteuer/szene-morgen-fruehstueck.svg'
	| 'abenteuer/szene-morgen-verschlafen.svg'
	| 'abenteuer/szene-morgen-zaehneputzen.svg'
	| 'abenteuer/szene-morgen-gymnastik.svg'
	| 'abenteuer/szene-vormittag-aufbruch.svg'
	| 'abenteuer/szene-vormittag-fangen.svg'
	| 'abenteuer/szene-vormittag-holz.svg'
	| 'abenteuer/szene-vormittag-basteln.svg'
	| 'abenteuer/szene-vormittag-schatzsuche.svg'
	| 'abenteuer/szene-nachmittag-jause.svg'
	| 'abenteuer/szene-nachmittag-tauziehen.svg'
	| 'abenteuer/szene-nachmittag-heimkehr.svg'
	| 'abenteuer/szene-nachmittag-ballspiel.svg'
	| 'abenteuer/szene-nachmittag-schnitzen.svg'
	| 'abenteuer/szene-abend-essen.svg'
	| 'abenteuer/szene-abend-stockbrot.svg'
	| 'abenteuer/szene-abend-gitarre.svg'
	| 'abenteuer/szene-abend-geschichte.svg'
	| 'abenteuer/szene-abend-abwasch.svg'
	| 'abenteuer/szene-nacht-schlafen.svg'
	| 'abenteuer/szene-nacht-sterne.svg'
	| 'abenteuer/szene-nacht-nachtwanderung.svg'
	| 'abenteuer/szene-nacht-nachtwanderung-licht.svg'
	| 'abenteuer/szene-nacht-wache.svg'
	| 'abenteuer/szene-nacht-grusel.svg'
	| 'abenteuer/szene-nacht-grusel-licht.svg'
	| 'zelt/szene-morgen-fruehstueck.svg'
	| 'zelt/szene-morgen-verschlafen.svg'
	| 'zelt/szene-morgen-zaehneputzen.svg'
	| 'zelt/szene-morgen-gymnastik.svg'
	| 'zelt/szene-morgen-fahne.svg'
	| 'zelt/szene-vormittag-aufbruch.svg'
	| 'zelt/szene-vormittag-fangen.svg'
	| 'zelt/szene-vormittag-holz.svg'
	| 'zelt/szene-vormittag-basteln.svg'
	| 'zelt/szene-nachmittag-jause.svg'
	| 'zelt/szene-nachmittag-tauziehen.svg'
	| 'zelt/szene-nachmittag-heimkehr.svg'
	| 'zelt/szene-nachmittag-ballspiel.svg'
	| 'zelt/szene-nachmittag-schnitzen.svg'
	| 'zelt/szene-nachmittag-kanu.svg'
	| 'zelt/szene-abend-essen.svg'
	| 'zelt/szene-abend-stockbrot.svg'
	| 'zelt/szene-abend-gitarre.svg'
	| 'zelt/szene-abend-geschichte.svg'
	| 'zelt/szene-abend-abwasch.svg'
	| 'zelt/szene-nacht-schlafen.svg'
	| 'zelt/szene-nacht-sterne.svg'
	| 'zelt/szene-nacht-nachtwanderung.svg'
	| 'zelt/szene-nacht-nachtwanderung-licht.svg'
	| 'zelt/szene-nacht-wache.svg'
	| 'zelt/szene-nacht-grusel.svg'
	| 'zelt/szene-nacht-grusel-licht.svg'
	| 'alm/szene-morgen-fruehstueck.svg'
	| 'alm/szene-morgen-verschlafen.svg'
	| 'alm/szene-morgen-zaehneputzen.svg'
	| 'alm/szene-morgen-gymnastik.svg'
	| 'alm/szene-vormittag-aufbruch.svg'
	| 'alm/szene-vormittag-fangen.svg'
	| 'alm/szene-vormittag-holz.svg'
	| 'alm/szene-vormittag-basteln.svg'
	| 'alm/szene-vormittag-kuehe.svg'
	| 'alm/szene-nachmittag-jause.svg'
	| 'alm/szene-nachmittag-tauziehen.svg'
	| 'alm/szene-nachmittag-heimkehr.svg'
	| 'alm/szene-nachmittag-ballspiel.svg'
	| 'alm/szene-nachmittag-schnitzen.svg'
	| 'alm/szene-nachmittag-almjause.svg'
	| 'alm/szene-abend-essen.svg'
	| 'alm/szene-abend-stockbrot.svg'
	| 'alm/szene-abend-gitarre.svg'
	| 'alm/szene-abend-geschichte.svg'
	| 'alm/szene-abend-abwasch.svg'
	| 'alm/szene-nacht-schlafen.svg'
	| 'alm/szene-nacht-sterne.svg'
	| 'alm/szene-nacht-nachtwanderung.svg'
	| 'alm/szene-nacht-nachtwanderung-licht.svg'
	| 'alm/szene-nacht-wache.svg'
	| 'alm/szene-nacht-grusel.svg'
	| 'alm/szene-nacht-grusel-licht.svg'
	| 'hofkirchen/szene-morgen-fruehstueck.svg'
	| 'hofkirchen/szene-morgen-verschlafen.svg'
	| 'hofkirchen/szene-morgen-zaehneputzen.svg'
	| 'hofkirchen/szene-morgen-gymnastik.svg'
	| 'hofkirchen/szene-vormittag-aufbruch.svg'
	| 'hofkirchen/szene-vormittag-fangen.svg'
	| 'hofkirchen/szene-vormittag-holz.svg'
	| 'hofkirchen/szene-vormittag-basteln.svg'
	| 'hofkirchen/szene-nachmittag-jause.svg'
	| 'hofkirchen/szene-nachmittag-tauziehen.svg'
	| 'hofkirchen/szene-nachmittag-heimkehr.svg'
	| 'hofkirchen/szene-nachmittag-ballspiel.svg'
	| 'hofkirchen/szene-nachmittag-schnitzen.svg'
	| 'hofkirchen/szene-nachmittag-pfarrfest.svg'
	| 'hofkirchen/szene-abend-essen.svg'
	| 'hofkirchen/szene-abend-stockbrot.svg'
	| 'hofkirchen/szene-abend-gitarre.svg'
	| 'hofkirchen/szene-abend-geschichte.svg'
	| 'hofkirchen/szene-abend-abwasch.svg'
	| 'hofkirchen/szene-nacht-schlafen.svg'
	| 'hofkirchen/szene-nacht-sterne.svg'
	| 'hofkirchen/szene-nacht-nachtwanderung.svg'
	| 'hofkirchen/szene-nacht-nachtwanderung-licht.svg'
	| 'hofkirchen/szene-nacht-wache.svg'
	| 'hofkirchen/szene-nacht-grusel.svg'
	| 'hofkirchen/szene-nacht-grusel-licht.svg'
	| 'wiese/szene-morgen-fruehstueck.svg'
	| 'wiese/szene-morgen-verschlafen.svg'
	| 'wiese/szene-morgen-zaehneputzen.svg'
	| 'wiese/szene-morgen-gymnastik.svg'
	| 'wiese/szene-vormittag-aufbruch.svg'
	| 'wiese/szene-vormittag-fangen.svg'
	| 'wiese/szene-vormittag-holz.svg'
	| 'wiese/szene-vormittag-basteln.svg'
	| 'wiese/szene-vormittag-schaukel.svg'
	| 'wiese/szene-nachmittag-jause.svg'
	| 'wiese/szene-nachmittag-tauziehen.svg'
	| 'wiese/szene-nachmittag-heimkehr.svg'
	| 'wiese/szene-nachmittag-ballspiel.svg'
	| 'wiese/szene-nachmittag-schnitzen.svg'
	| 'wiese/szene-nachmittag-drachen.svg'
	| 'wiese/szene-abend-essen.svg'
	| 'wiese/szene-abend-stockbrot.svg'
	| 'wiese/szene-abend-gitarre.svg'
	| 'wiese/szene-abend-geschichte.svg'
	| 'wiese/szene-abend-abwasch.svg'
	| 'wiese/szene-nacht-schlafen.svg'
	| 'wiese/szene-nacht-sterne.svg'
	| 'wiese/szene-nacht-nachtwanderung.svg'
	| 'wiese/szene-nacht-nachtwanderung-licht.svg'
	| 'wiese/szene-nacht-wache.svg'
	| 'wiese/szene-nacht-grusel.svg'
	| 'wiese/szene-nacht-grusel-licht.svg';

export const SZENEN: Record<SzenenWelt, Record<Tageszeit, readonly Szene[]>> = {
	wald: {
		morgen: [
			{ id: 'fruehstueck', licht: false },
			{ id: 'verschlafen', licht: false },
			{ id: 'zaehneputzen', licht: false },
			{ id: 'gymnastik', licht: false }
		],
		vormittag: [
			{ id: 'aufbruch', licht: false },
			{ id: 'fangen', licht: false },
			{ id: 'holz', licht: false },
			{ id: 'basteln', licht: false }
		],
		nachmittag: [
			{ id: 'jause', licht: false },
			{ id: 'tauziehen', licht: false },
			{ id: 'heimkehr', licht: false },
			{ id: 'ballspiel', licht: false },
			{ id: 'schnitzen', licht: false },
			{ id: 'drachen', licht: false }
		],
		abend: [
			{ id: 'essen', licht: false },
			{ id: 'stockbrot', licht: false },
			{ id: 'gitarre', licht: false },
			{ id: 'geschichte', licht: false },
			{ id: 'abwasch', licht: false }
		],
		nacht: [
			{ id: 'schlafen', licht: false },
			{ id: 'sterne', licht: false },
			{ id: 'nachtwanderung', licht: true },
			{ id: 'wache', licht: false },
			{ id: 'grusel', licht: true }
		]
	},
	klar: {
		morgen: [
			{ id: 'fruehstueck', licht: false },
			{ id: 'verschlafen', licht: false },
			{ id: 'zaehneputzen', licht: false },
			{ id: 'gymnastik', licht: false },
			{ id: 'fahne', licht: false }
		],
		vormittag: [
			{ id: 'aufbruch', licht: false },
			{ id: 'fangen', licht: false },
			{ id: 'holz', licht: false },
			{ id: 'basteln', licht: false },
			{ id: 'kajak', licht: false }
		],
		nachmittag: [
			{ id: 'jause', licht: false },
			{ id: 'tauziehen', licht: false },
			{ id: 'heimkehr', licht: false },
			{ id: 'ballspiel', licht: false },
			{ id: 'schnitzen', licht: false },
			{ id: 'baden', licht: false }
		],
		abend: [
			{ id: 'essen', licht: false },
			{ id: 'stockbrot', licht: false },
			{ id: 'gitarre', licht: false },
			{ id: 'geschichte', licht: false },
			{ id: 'abwasch', licht: false }
		],
		nacht: [
			{ id: 'schlafen', licht: false },
			{ id: 'sterne', licht: false },
			{ id: 'nachtwanderung', licht: true },
			{ id: 'wache', licht: false },
			{ id: 'grusel', licht: true }
		]
	},
	bento: {
		morgen: [
			{ id: 'fruehstueck', licht: false },
			{ id: 'verschlafen', licht: false },
			{ id: 'zaehneputzen', licht: false },
			{ id: 'gymnastik', licht: false }
		],
		vormittag: [
			{ id: 'aufbruch', licht: false },
			{ id: 'fangen', licht: false },
			{ id: 'holz', licht: false },
			{ id: 'basteln', licht: false },
			{ id: 'baumhaus', licht: false }
		],
		nachmittag: [
			{ id: 'jause', licht: false },
			{ id: 'tauziehen', licht: false },
			{ id: 'heimkehr', licht: false },
			{ id: 'ballspiel', licht: false },
			{ id: 'schnitzen', licht: false }
		],
		abend: [
			{ id: 'essen', licht: false },
			{ id: 'stockbrot', licht: false },
			{ id: 'gitarre', licht: false },
			{ id: 'geschichte', licht: false },
			{ id: 'abwasch', licht: false }
		],
		nacht: [
			{ id: 'schlafen', licht: false },
			{ id: 'sterne', licht: false },
			{ id: 'nachtwanderung', licht: true },
			{ id: 'wache', licht: false },
			{ id: 'grusel', licht: true }
		]
	},
	kirchenjahr: {
		morgen: [
			{ id: 'fruehstueck', licht: false },
			{ id: 'verschlafen', licht: false },
			{ id: 'zaehneputzen', licht: false },
			{ id: 'gymnastik', licht: false }
		],
		vormittag: [
			{ id: 'aufbruch', licht: false },
			{ id: 'fangen', licht: false },
			{ id: 'holz', licht: false },
			{ id: 'basteln', licht: false }
		],
		nachmittag: [
			{ id: 'jause', licht: false },
			{ id: 'tauziehen', licht: false },
			{ id: 'heimkehr', licht: false },
			{ id: 'ballspiel', licht: false },
			{ id: 'schnitzen', licht: false }
		],
		abend: [
			{ id: 'essen', licht: false },
			{ id: 'stockbrot', licht: false },
			{ id: 'gitarre', licht: false },
			{ id: 'geschichte', licht: false },
			{ id: 'abwasch', licht: false },
			{ id: 'laternen', licht: true }
		],
		nacht: [
			{ id: 'schlafen', licht: false },
			{ id: 'sterne', licht: false },
			{ id: 'nachtwanderung', licht: true },
			{ id: 'wache', licht: false },
			{ id: 'grusel', licht: true }
		]
	},
	abenteuer: {
		morgen: [
			{ id: 'fruehstueck', licht: false },
			{ id: 'verschlafen', licht: false },
			{ id: 'zaehneputzen', licht: false },
			{ id: 'gymnastik', licht: false }
		],
		vormittag: [
			{ id: 'aufbruch', licht: false },
			{ id: 'fangen', licht: false },
			{ id: 'holz', licht: false },
			{ id: 'basteln', licht: false },
			{ id: 'schatzsuche', licht: false }
		],
		nachmittag: [
			{ id: 'jause', licht: false },
			{ id: 'tauziehen', licht: false },
			{ id: 'heimkehr', licht: false },
			{ id: 'ballspiel', licht: false },
			{ id: 'schnitzen', licht: false }
		],
		abend: [
			{ id: 'essen', licht: false },
			{ id: 'stockbrot', licht: false },
			{ id: 'gitarre', licht: false },
			{ id: 'geschichte', licht: false },
			{ id: 'abwasch', licht: false }
		],
		nacht: [
			{ id: 'schlafen', licht: false },
			{ id: 'sterne', licht: false },
			{ id: 'nachtwanderung', licht: true },
			{ id: 'wache', licht: false },
			{ id: 'grusel', licht: true }
		]
	},
	zelt: {
		morgen: [
			{ id: 'fruehstueck', licht: false },
			{ id: 'verschlafen', licht: false },
			{ id: 'zaehneputzen', licht: false },
			{ id: 'gymnastik', licht: false },
			{ id: 'fahne', licht: false }
		],
		vormittag: [
			{ id: 'aufbruch', licht: false },
			{ id: 'fangen', licht: false },
			{ id: 'holz', licht: false },
			{ id: 'basteln', licht: false }
		],
		nachmittag: [
			{ id: 'jause', licht: false },
			{ id: 'tauziehen', licht: false },
			{ id: 'heimkehr', licht: false },
			{ id: 'ballspiel', licht: false },
			{ id: 'schnitzen', licht: false },
			{ id: 'kanu', licht: false }
		],
		abend: [
			{ id: 'essen', licht: false },
			{ id: 'stockbrot', licht: false },
			{ id: 'gitarre', licht: false },
			{ id: 'geschichte', licht: false },
			{ id: 'abwasch', licht: false }
		],
		nacht: [
			{ id: 'schlafen', licht: false },
			{ id: 'sterne', licht: false },
			{ id: 'nachtwanderung', licht: true },
			{ id: 'wache', licht: false },
			{ id: 'grusel', licht: true }
		]
	},
	alm: {
		morgen: [
			{ id: 'fruehstueck', licht: false },
			{ id: 'verschlafen', licht: false },
			{ id: 'zaehneputzen', licht: false },
			{ id: 'gymnastik', licht: false }
		],
		vormittag: [
			{ id: 'aufbruch', licht: false },
			{ id: 'fangen', licht: false },
			{ id: 'holz', licht: false },
			{ id: 'basteln', licht: false },
			{ id: 'kuehe', licht: false }
		],
		nachmittag: [
			{ id: 'jause', licht: false },
			{ id: 'tauziehen', licht: false },
			{ id: 'heimkehr', licht: false },
			{ id: 'ballspiel', licht: false },
			{ id: 'schnitzen', licht: false },
			{ id: 'almjause', licht: false }
		],
		abend: [
			{ id: 'essen', licht: false },
			{ id: 'stockbrot', licht: false },
			{ id: 'gitarre', licht: false },
			{ id: 'geschichte', licht: false },
			{ id: 'abwasch', licht: false }
		],
		nacht: [
			{ id: 'schlafen', licht: false },
			{ id: 'sterne', licht: false },
			{ id: 'nachtwanderung', licht: true },
			{ id: 'wache', licht: false },
			{ id: 'grusel', licht: true }
		]
	},
	hofkirchen: {
		morgen: [
			{ id: 'fruehstueck', licht: false },
			{ id: 'verschlafen', licht: false },
			{ id: 'zaehneputzen', licht: false },
			{ id: 'gymnastik', licht: false }
		],
		vormittag: [
			{ id: 'aufbruch', licht: false },
			{ id: 'fangen', licht: false },
			{ id: 'holz', licht: false },
			{ id: 'basteln', licht: false }
		],
		nachmittag: [
			{ id: 'jause', licht: false },
			{ id: 'tauziehen', licht: false },
			{ id: 'heimkehr', licht: false },
			{ id: 'ballspiel', licht: false },
			{ id: 'schnitzen', licht: false },
			{ id: 'pfarrfest', licht: false }
		],
		abend: [
			{ id: 'essen', licht: false },
			{ id: 'stockbrot', licht: false },
			{ id: 'gitarre', licht: false },
			{ id: 'geschichte', licht: false },
			{ id: 'abwasch', licht: false }
		],
		nacht: [
			{ id: 'schlafen', licht: false },
			{ id: 'sterne', licht: false },
			{ id: 'nachtwanderung', licht: true },
			{ id: 'wache', licht: false },
			{ id: 'grusel', licht: true }
		]
	},
	wiese: {
		morgen: [
			{ id: 'fruehstueck', licht: false },
			{ id: 'verschlafen', licht: false },
			{ id: 'zaehneputzen', licht: false },
			{ id: 'gymnastik', licht: false }
		],
		vormittag: [
			{ id: 'aufbruch', licht: false },
			{ id: 'fangen', licht: false },
			{ id: 'holz', licht: false },
			{ id: 'basteln', licht: false },
			{ id: 'schaukel', licht: false }
		],
		nachmittag: [
			{ id: 'jause', licht: false },
			{ id: 'tauziehen', licht: false },
			{ id: 'heimkehr', licht: false },
			{ id: 'ballspiel', licht: false },
			{ id: 'schnitzen', licht: false },
			{ id: 'drachen', licht: false }
		],
		abend: [
			{ id: 'essen', licht: false },
			{ id: 'stockbrot', licht: false },
			{ id: 'gitarre', licht: false },
			{ id: 'geschichte', licht: false },
			{ id: 'abwasch', licht: false }
		],
		nacht: [
			{ id: 'schlafen', licht: false },
			{ id: 'sterne', licht: false },
			{ id: 'nachtwanderung', licht: true },
			{ id: 'wache', licht: false },
			{ id: 'grusel', licht: true }
		]
	}
};
