import type { Gewand } from '../minis/sakristei';

/** Start-Bestand: 15 Gewänder, vier zugeordnet, eins zur Reparatur, eins ausgemustert. */
export const startGewaender: Gewand[] = [
	{ id: 'gw-1', nummer: 1, groesse: '130', zustand: 'gut' },
	{ id: 'gw-2', nummer: 2, groesse: '130', zustand: 'gut', miniId: 'k-jonas' },
	{ id: 'gw-3', nummer: 3, groesse: '130', zustand: 'abgenutzt' },
	{ id: 'gw-4', nummer: 4, groesse: '135', zustand: 'gut', miniId: 'k-hannah' },
	{ id: 'gw-5', nummer: 5, groesse: '135', zustand: 'gut' },
	{ id: 'gw-6', nummer: 6, groesse: '140', zustand: 'gut', miniId: 'k-elias' },
	{ id: 'gw-7', nummer: 7, groesse: '140', zustand: 'gut' },
	{ id: 'gw-8', nummer: 8, groesse: '145', zustand: 'gut' },
	{ id: 'gw-9', nummer: 9, groesse: '145', zustand: 'reparieren' },
	{ id: 'gw-10', nummer: 10, groesse: '150', zustand: 'abgenutzt' },
	{ id: 'gw-11', nummer: 11, groesse: '150', zustand: 'gut', miniId: 'k-katharina' },
	{ id: 'gw-12', nummer: 12, groesse: '155', zustand: 'gut' },
	{ id: 'gw-13', nummer: 13, groesse: '155', zustand: 'gut' },
	{ id: 'gw-14', nummer: 14, groesse: '160', zustand: 'gut' },
	{ id: 'gw-15', nummer: 15, groesse: '125', zustand: 'abgenutzt', ausgemustert: '2026-09-01' }
];
