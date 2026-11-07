/** Fantasie-Dienstplan der Minis (Testversion). */
export type Dienstrolle = 'Leuchter' | 'Kreuz' | 'Weihrauchfass' | 'Schiffchen';

export type Gottesdienst = {
	id: string;
	start: string;
	titel: string;
	dienste: { rolle: Dienstrolle; mini: string | null }[];
};

/**
 * Liegt der Gottesdienst vor dem Stichtag (Design-Runde D1, Spez. §3)? Es zählt
 * nur der Tag: Am Tag selbst ist er noch nicht vergangen, egal zu welcher Uhrzeit.
 */
export function gottesdienstVergangen(g: Pick<Gottesdienst, 'start'>, stichtag: string): boolean {
	return g.start.slice(0, 10) < stichtag;
}

/** Ein Dienst eines der eigenen Minis (Mini-Kind bzw. man selbst). */
export type EigenerDienst = { gottesdienst: Gottesdienst; rolle: Dienstrolle; mini: string };

/** Alle Dienste der eigenen Minis (`mini` in `minis`), in der Reihenfolge des Plans. */
export function eigeneDienste(
	plan: readonly Gottesdienst[],
	minis: readonly string[]
): EigenerDienst[] {
	return plan.flatMap((g) =>
		g.dienste
			.filter((d) => d.mini && minis.includes(d.mini))
			.map((d) => ({ gottesdienst: g, rolle: d.rolle, mini: d.mini! }))
	);
}

/**
 * Die kommenden Dienste der eigenen Minis, nach Beginn sortiert (Review P2, M3).
 * Eine Auswahl für „Meine Dienste“ auf /minis und die Vorschau auf /aktivitaeten:
 * nicht vergangen (der Tag zählt), frühester Beginn zuerst.
 */
export function kommendeDienste(
	plan: readonly Gottesdienst[],
	minis: readonly string[],
	heute: string
): EigenerDienst[] {
	return eigeneDienste(plan, minis)
		.filter((d) => !gottesdienstVergangen(d.gottesdienst, heute))
		.sort((a, b) => a.gottesdienst.start.localeCompare(b.gottesdienst.start));
}

/** Der nächste kommende Dienst eines der eigenen Minis (Rework P2, Aktivitäten-Seite). */
export function naechsterDienst(
	plan: readonly Gottesdienst[],
	minis: readonly string[],
	heute: string
): EigenerDienst | undefined {
	return kommendeDienste(plan, minis, heute)[0];
}

export const ich = 'Jonas';

/** Alle Minis der Gruppe (Vornamen, erfunden). */
export const minisDerGruppe = ['Elias', 'Hanna', 'Jonas', 'Leon', 'Mia', 'Paul', 'Sophie'];

export const dienstplan: Gottesdienst[] = [
	{
		id: 'g-1018',
		start: '2026-10-18T09:30',
		titel: '29. Sonntag im Jahreskreis',
		dienste: [
			{ rolle: 'Leuchter', mini: 'Jonas' },
			{ rolle: 'Leuchter', mini: 'Mia' },
			{ rolle: 'Kreuz', mini: 'Hanna' },
			{ rolle: 'Weihrauchfass', mini: 'Elias' },
			{ rolle: 'Schiffchen', mini: null }
		]
	},
	{
		id: 'g-1025',
		start: '2026-10-25T09:30',
		titel: '30. Sonntag im Jahreskreis',
		dienste: [
			{ rolle: 'Leuchter', mini: 'Sophie' },
			{ rolle: 'Leuchter', mini: 'Paul' },
			{ rolle: 'Kreuz', mini: 'Leon' },
			{ rolle: 'Weihrauchfass', mini: 'Elias' },
			{ rolle: 'Schiffchen', mini: 'Mia' }
		]
	},
	{
		id: 'g-1101',
		start: '2026-11-01T14:00',
		titel: 'Allerheiligen mit Friedhofsgang',
		dienste: [
			{ rolle: 'Leuchter', mini: 'Jonas' },
			{ rolle: 'Leuchter', mini: 'Hanna' },
			{ rolle: 'Kreuz', mini: null },
			{ rolle: 'Weihrauchfass', mini: 'Leon' },
			{ rolle: 'Schiffchen', mini: 'Sophie' }
		]
	},
	// Design-Runde D1: weitere, voll besetzte Gottesdienste bis nach dem 12.12.,
	// damit an jedem Stichtag des Prüffensters ein kommender Dienst (Jonas, Sophie)
	// und ein offenes Tauschgesuch da sind. Voll besetzt, damit die freien Dienste
	// der Leitung gleich bleiben.
	{
		id: 'g-1115',
		start: '2026-11-15T09:30',
		titel: '33. Sonntag im Jahreskreis',
		dienste: [
			{ rolle: 'Leuchter', mini: 'Jonas' },
			{ rolle: 'Leuchter', mini: 'Sophie' },
			{ rolle: 'Kreuz', mini: 'Paul' },
			{ rolle: 'Weihrauchfass', mini: 'Leon' },
			{ rolle: 'Schiffchen', mini: 'Mia' }
		]
	},
	{
		id: 'g-1129',
		start: '2026-11-29T09:30',
		titel: '1. Adventsonntag',
		dienste: [
			{ rolle: 'Leuchter', mini: 'Hanna' },
			{ rolle: 'Leuchter', mini: 'Jonas' },
			{ rolle: 'Kreuz', mini: 'Elias' },
			{ rolle: 'Weihrauchfass', mini: 'Sophie' },
			{ rolle: 'Schiffchen', mini: 'Paul' }
		]
	},
	{
		id: 'g-1213',
		start: '2026-12-13T09:30',
		titel: '3. Adventsonntag',
		dienste: [
			{ rolle: 'Leuchter', mini: 'Mia' },
			{ rolle: 'Leuchter', mini: 'Leon' },
			{ rolle: 'Kreuz', mini: 'Jonas' },
			{ rolle: 'Weihrauchfass', mini: 'Elias' },
			{ rolle: 'Schiffchen', mini: 'Sophie' }
		]
	}
];

export type Tauschanfrage = {
	id: string;
	gottesdienstId: string;
	rolle: Dienstrolle;
	von: string;
	grund?: string;
	/** Wer übernehmen möchte (wartet auf Bestätigung der Mini-Verantwortlichen). */
	uebernimmt?: string;
};

export const tauschboerse: Tauschanfrage[] = [
	{
		id: 'tb-1',
		gottesdienstId: 'g-1025',
		rolle: 'Weihrauchfass',
		von: 'Elias',
		grund: 'Familienfeier',
		uebernimmt: 'Hanna'
	},
	{ id: 'tb-2', gottesdienstId: 'g-1101', rolle: 'Leuchter', von: 'Hanna' },
	// Design-Runde D1: ein Gesuch nach dem Prüffenster, damit die Tauschbörse nie leer ist.
	{ id: 'tb-3', gottesdienstId: 'g-1213', rolle: 'Leuchter', von: 'Mia', grund: 'Skikurs' }
];
