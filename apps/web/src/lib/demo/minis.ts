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

/** Selbst geschriebene Erklärungen für Kinder (Glossar). */
export const glossar: { begriff: string; auch?: string; erklaerung: string }[] = [
	{
		begriff: 'Leuchter',
		erklaerung:
			'Die Kerzen, die beim Einzug und beim Evangelium neben dem Kreuz bzw. dem Buch getragen werden. Sie zeigen: Jesus ist das Licht.'
	},
	{
		begriff: 'Kreuz',
		auch: 'Vortragekreuz',
		erklaerung:
			'Das große Kreuz an einer Stange. Es geht beim Einzug vorne voraus, alle anderen folgen.'
	},
	{
		begriff: 'Weihrauchfass',
		auch: 'Thuribel',
		erklaerung:
			'Ein Gefäß an Ketten mit glühender Kohle. Darauf kommt Weihrauch, und der duftende Rauch steigt wie ein Gebet nach oben.'
	},
	{
		begriff: 'Schiffchen',
		auch: 'Navikel',
		erklaerung:
			'Ein kleines Gefäß in Form eines Schiffs. Darin ist der Weihrauch mit einem Löffelchen.'
	},
	{
		begriff: 'Kredenz',
		erklaerung:
			'Ein kleiner Tisch neben dem Altar. Dort stehen Kelch, Wasser, Wein und die Hostienschale bereit.'
	},
	{
		begriff: 'Ambo',
		erklaerung: 'Das Lesepult. Von hier werden die Lesungen und das Evangelium vorgelesen.'
	}
];
