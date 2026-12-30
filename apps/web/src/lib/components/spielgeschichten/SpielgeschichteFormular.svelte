<script lang="ts">
	import { tick } from 'svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Teil from '#lib/components/formular/Teil.svelte';
	import TeileDialog from '#lib/components/formular/TeileDialog.svelte';
	import Vorschau from '#lib/components/formular/Vorschau.svelte';
	import { hatFehler, type Fehler } from '#lib/eingaben.ts';
	import { mehrzahl } from '#lib/format.ts';
	import { neueKennung } from '#lib/kennung.ts';
	import { neuerSchluessel } from '#lib/schluessel.ts';
	import { SchrittLauf } from '#lib/schritte.svelte.ts';
	import SpielgeschichteKarte from './SpielgeschichteKarte.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import IdeenBildWahl, { type IdeenBildWert } from '#lib/components/IdeenBildWahl.svelte';
	import { istEigenesBild } from '#lib/eigenesBild.ts';
	import { ideenszene } from '#lib/ideenszene.ts';
	import KachelWahl from '#lib/components/KachelWahl.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import Schalter from '#lib/components/Schalter.svelte';
	import Stepper from '#lib/components/Stepper.svelte';
	import PhaseBearbeiten, {
		type FormPhase
	} from '#lib/components/gruppenstunden/PhaseBearbeiten.svelte';
	import SpieleWahl from '#lib/components/gruppenstunden/SpieleWahl.svelte';
	import {
		ANLAESSE,
		ORT_TEXT,
		ZEITRAUM_TEXT,
		anlassText,
		type Anlass,
		type Ort
	} from '#lib/demo/gruppenstunden.ts';
	import {
		SG_ART_ERKLAERUNG,
		SG_ART_TEXT,
		aufbauPruefen,
		leitungNoetig,
		sollDauer,
		type Kapitel,
		type Posten,
		type Spielgeschichte,
		type SpielgeschichteArt
	} from '#lib/demo/spielgeschichten.ts';
	import {
		demo,
		spielgeschichteSpeichern,
		type SpielgeschichteDaten
	} from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	/*
	 * Spielgeschichte oder Geländespiel anlegen und bearbeiten (Block B,
	 * 13.12.), im Stil des Gruppenstunden-Dialogs.
	 *
	 * Seit 30.12. in Teilen: worum es geht, Eckdaten, Rollen, dann der Ablauf:
	 * Reise mit Einstieg, Kapiteln (Spiele und Stichworte je Rolle) und
	 * Abschluss; Geländespiel mit Zentrale und Postenkarten (Rolle, Bringen,
	 * Aufgabe, Bekommt, Spiele). Nachts kommen Alternative, Lichtstation und gutes
	 * Ende dazu. In der Vorschau prüft „Passt alles?“ den Aufbau live (Dauer, Leitende,
	 * ob man alles, was ein Posten verlangt, irgendwo bekommt).
	 */
	let {
		offen = $bindable(false),
		spielgeschichte,
		ongespeichert
	}: {
		offen?: boolean;
		spielgeschichte?: Spielgeschichte;
		ongespeichert?: (id: string) => void;
	} = $props();

	const uid = $props.id();
	const KURZ_MAX = 90;
	type FormKapitel = FormPhase & { stichworte: string };
	type FormRolle = {
		schluessel: number;
		name: string;
		wer: 'leitung' | 'kinder';
		aufgabe: string;
		verkleidung: string;
	};
	type FormPosten = {
		schluessel: number;
		id: string;
		titel: string;
		rolle: string;
		minuten: number | null;
		bringenWas: string;
		bringenVon: string;
		aufgabe: string;
		belohnung: string;
		gibt: string;
		saetze: string;
		hinweise: string;
		material: string;
		letzter: boolean;
		spiele: string[];
		erstNach?: string[];
	};
	type Form = {
		art: SpielgeschichteArt;
		titel: string;
		kurz: string;
		geschichte: string;
		anlass: Anlass;
		ort: Ort;
		abends: boolean;
		bild: IdeenBildWert;
		alterVon: number | null;
		alterBis: number | null;
		leitung: number | null;
		kinderAb: number | null;
		rollen: FormRolle[];
		vorbereitung: string;
		material: string;
		passTitel: string;
		passFeld: string;
		einstieg: FormKapitel;
		kapitel: FormKapitel[];
		abschluss: FormKapitel;
		ritual: string;
		spielzeit: number | null;
		gruppenGroesse: string;
		gruppenWie: string;
		zentraleTitel: string;
		zentraleAufgabe: string;
		zentraleGibt: string;
		versteckt: string;
		ziel: string;
		posten: FormPosten[];
		alternative: string;
		lichtstation: string;
		happyEnd: string;
		achtung: string;
		varianten: string;
	};

	const zeilen = (l?: string[]) => (l ?? []).join('\n');
	const ausZeilen = (t: string) =>
		t
			.split('\n')
			.map((x) => x.trim())
			.filter(Boolean);
	const kapitel = (k?: Partial<Kapitel>): FormKapitel => ({
		schluessel: neuerSchluessel(),
		titel: k?.titel ?? '',
		minuten: k?.minuten ?? 15,
		text: k?.text ?? '',
		spiele: [...(k?.spiele ?? [])],
		ritual: k?.ritual,
		stichworte: (k?.ueberleitung ?? []).map((u) => `${u.rolle}: ${u.stichworte}`).join('\n')
	});
	const rolle = (r?: Partial<FormRolle>): FormRolle => ({
		schluessel: neuerSchluessel(),
		name: r?.name ?? '',
		wer: r?.wer ?? 'leitung',
		aufgabe: r?.aufgabe ?? '',
		verkleidung: r?.verkleidung ?? ''
	});
	const posten = (p?: Posten): FormPosten => {
		return {
			schluessel: neuerSchluessel(),
			id: p?.id ?? neueKennung('posten'),
			titel: p?.titel ?? '',
			rolle: p?.rolle ?? '',
			minuten: p?.minuten ?? 10,
			bringenWas: p?.bringen?.was ?? '',
			bringenVon: p?.bringen?.von ?? '',
			aufgabe: p?.aufgabe ?? '',
			belohnung: p?.belohnung ?? 'Unterschrift',
			gibt: zeilen(p?.gibt),
			saetze: zeilen(p?.saetze),
			hinweise: zeilen(p?.hinweise),
			material: zeilen(p?.material),
			letzter: p?.erstNach === 'alle',
			spiele: [...(p?.spiele ?? [])],
			erstNach: Array.isArray(p?.erstNach) ? [...p.erstNach] : undefined
		};
	};
	const leer = (): Form => ({
		art: 'reise',
		titel: '',
		kurz: '',
		geschichte: '',
		anlass: 'ganzjaehrig',
		ort: 'drinnen',
		abends: false,
		bild: '',
		alterVon: 6,
		alterBis: 12,
		leitung: 2,
		kinderAb: 6,
		rollen: [
			rolle({ name: 'Erzählerin', aufgabe: 'Führt durch die Geschichte und erklärt die Spiele.' }),
			rolle({ name: 'Kinder', wer: 'kinder', aufgabe: 'Erleben die Geschichte mit.' })
		],
		vorbereitung: '',
		material: '',
		passTitel: 'Pass',
		passFeld: 'Stempel',
		einstieg: kapitel({ titel: 'Einstieg', minuten: 10 }),
		kapitel: [kapitel({ titel: 'Kapitel 1' }), kapitel({ titel: 'Kapitel 2' })],
		abschluss: kapitel({ titel: 'Abschluss', minuten: 10 }),
		ritual: '',
		spielzeit: 60,
		gruppenGroesse: '4–6 Kinder',
		gruppenWie: 'gemischt nach Alter',
		zentraleTitel: 'Zentrale',
		zentraleAufgabe: '',
		zentraleGibt: '',
		versteckt: '',
		ziel: '',
		posten: [],
		alternative: '',
		lichtstation: '',
		happyEnd: '',
		achtung: '',
		varianten: ''
	});
	function ausGeschichte(g: Spielgeschichte): Form {
		const f = leer();
		Object.assign(f, {
			art: g.art,
			titel: g.titel,
			kurz: g.kurz,
			geschichte: g.geschichte,
			anlass: g.anlass,
			ort: g.ort,
			abends: !!g.abends,
			bild: g.bild ?? '',
			alterVon: g.alterVon,
			alterBis: g.alterBis,
			leitung: g.leitung,
			kinderAb: g.kinderAb,
			rollen: g.rollen.map((r) => rolle({ ...r, verkleidung: r.verkleidung ?? '' })),
			vorbereitung: zeilen(g.vorbereitung),
			material: zeilen(g.material),
			passTitel: g.pass.titel,
			passFeld: g.pass.feld,
			einstieg: kapitel(g.einstieg),
			abschluss: kapitel(g.abschluss),
			alternative: zeilen(g.alternative),
			lichtstation: g.lichtstation ?? '',
			happyEnd: g.happyEnd ?? '',
			achtung: zeilen(g.achtung),
			varianten: zeilen(g.varianten)
		});
		if (g.art === 'reise') {
			f.kapitel = g.kapitel.map((k) => kapitel(k));
			f.ritual = g.ritual ?? '';
		} else {
			Object.assign(f, {
				kapitel: [],
				spielzeit: g.spielzeit,
				gruppenGroesse: g.gruppen.groesse,
				gruppenWie: g.gruppen.wie,
				zentraleTitel: g.zentrale.titel,
				zentraleAufgabe: g.zentrale.aufgabe,
				zentraleGibt: zeilen(g.zentrale.gibt),
				versteckt: zeilen(g.versteckt),
				ziel: g.ziel,
				posten: g.posten.map((p) => posten(p))
			});
		}
		return f;
	}

	let form = $state<Form>(leer());
	let weitereOffen = $state(false);
	/* Neues Geländespiel: mit drei leeren Posten beginnen. */
	$effect.pre(() => {
		if (!spielgeschichte && form.art === 'posten' && form.posten.length === 0)
			form.posten = [posten(), posten(), posten()];
	});

	const zahl = (n: number | null, sonst: number) =>
		typeof n === 'number' && Number.isFinite(n) ? n : sonst;
	const stunde = $derived({
		alterVon: zahl(form.alterVon, 6),
		alterBis: zahl(form.alterBis, 12),
		ort: form.ort,
		abends: form.abends
	});

	function stichworte(t: string): { rolle: string; stichworte: string }[] {
		return ausZeilen(t).flatMap((z) => {
			const i = z.indexOf(':');
			return i > 0 ? [{ rolle: z.slice(0, i).trim(), stichworte: z.slice(i + 1).trim() }] : [];
		});
	}
	function alsKapitel(k: FormKapitel): Kapitel {
		const u = stichworte(k.stichworte);
		return {
			titel: k.titel.trim(),
			minuten: Math.max(0, Math.round(Number(k.minuten) || 0)),
			text: k.text.trim(),
			...(k.spiele.length ? { spiele: [...new Set(k.spiele)] } : {}),
			...(k.ritual ? { ritual: k.ritual } : {}),
			...(u.length ? { ueberleitung: u } : {})
		};
	}
	function alsPosten(p: FormPosten): Posten {
		const liste = (t: string) => ausZeilen(t);
		const erg: Posten = {
			id: p.id,
			titel: p.titel.trim(),
			rolle: p.rolle,
			minuten: Math.max(0, Math.round(Number(p.minuten) || 0)),
			aufgabe: p.aufgabe.trim(),
			belohnung: p.belohnung.trim()
		};
		if (p.bringenVon && p.bringenWas.trim())
			erg.bringen = { was: p.bringenWas.trim(), von: p.bringenVon };
		for (const [k, t] of [
			['gibt', p.gibt],
			['saetze', p.saetze],
			['hinweise', p.hinweise],
			['material', p.material]
		] as const) {
			const l = liste(t);
			if (l.length) erg[k] = l;
		}
		if (p.spiele.length) erg.spiele = [...p.spiele];
		if (p.letzter) erg.erstNach = 'alle';
		else if (p.erstNach?.length) erg.erstNach = [...p.erstNach];
		return erg;
	}
	function daten(): SpielgeschichteDaten {
		const basis = {
			titel: form.titel.trim(),
			kurz: form.kurz.trim(),
			anlass: form.anlass,
			ort: form.ort,
			...(form.abends ? { abends: true } : {}),
			...(istEigenesBild(form.bild) ? { bild: form.bild } : {}),
			alterVon: stunde.alterVon,
			alterBis: stunde.alterBis,
			dauer: 0,
			leitung: zahl(form.leitung, 1),
			kinderAb: zahl(form.kinderAb, 1),
			geschichte: form.geschichte.trim(),
			rollen: form.rollen
				.filter((r) => r.name.trim())
				.map((r) => ({
					name: r.name.trim(),
					wer: r.wer,
					aufgabe: r.aufgabe.trim(),
					...(r.verkleidung.trim() ? { verkleidung: r.verkleidung.trim() } : {})
				})),
			vorbereitung: ausZeilen(form.vorbereitung),
			material: ausZeilen(form.material),
			einstieg: alsKapitel(form.einstieg),
			abschluss: alsKapitel(form.abschluss),
			pass: { titel: form.passTitel.trim() || 'Pass', feld: form.passFeld.trim() || 'Stempel' },
			alternative: ausZeilen(form.alternative),
			...(form.lichtstation.trim() ? { lichtstation: form.lichtstation.trim() } : {}),
			...(form.happyEnd.trim() ? { happyEnd: form.happyEnd.trim() } : {}),
			achtung: ausZeilen(form.achtung),
			varianten: ausZeilen(form.varianten),
			...(spielgeschichte?.quelle ? { quelle: spielgeschichte.quelle } : {})
		};
		const d: SpielgeschichteDaten =
			form.art === 'reise'
				? {
						...basis,
						art: 'reise',
						kapitel: form.kapitel.map(alsKapitel),
						...(form.ritual.trim() ? { ritual: form.ritual.trim() } : {})
					}
				: {
						...basis,
						art: 'posten',
						spielzeit: zahl(form.spielzeit, 60),
						gruppen: { groesse: form.gruppenGroesse.trim(), wie: form.gruppenWie.trim() },
						zentrale: {
							titel: form.zentraleTitel.trim() || 'Zentrale',
							aufgabe: form.zentraleAufgabe.trim(),
							...(ausZeilen(form.zentraleGibt).length ? { gibt: ausZeilen(form.zentraleGibt) } : {})
						},
						...(ausZeilen(form.versteckt).length ? { versteckt: ausZeilen(form.versteckt) } : {}),
						ziel: form.ziel.trim(),
						posten: form.posten.filter((p) => p.titel.trim()).map(alsPosten)
					};
		d.dauer = sollDauer({ ...d, id: '' } as Spielgeschichte);
		return d;
	}
	const entwurf = $derived({ ...daten(), id: spielgeschichte?.id ?? 'neu' } as Spielgeschichte);
	const befunde = $derived(aufbauPruefen(entwurf).filter((b) => !b.startsWith('Dauer')));
	const noetig = $derived(leitungNoetig(entwurf));
	const leitungsNamen = $derived(
		form.rollen.filter((r) => r.wer === 'leitung' && r.name.trim()).map((r) => r.name.trim())
	);

	const anlassOptionen = ANLAESSE.map((a) => ({
		wert: a.id,
		text: a.text,
		gruppe: ZEITRAUM_TEXT[a.zeitraum]
	}));

	/* Kapitel verschieben, entfernen, hinzufügen (Fokus wie im Gruppenstunden-Dialog). */
	let kapitelListe = $state<HTMLOListElement>();
	async function bewegen(i: number, richtung: -1 | 1) {
		const ziel = i + richtung;
		if (ziel < 0 || ziel >= form.kapitel.length) return;
		const [k] = form.kapitel.splice(i, 1);
		form.kapitel.splice(ziel, 0, k);
		await tick();
		const karte = kapitelListe?.children[ziel];
		(
			karte?.querySelector<HTMLButtonElement>(
				`[data-bewegen="${richtung < 0 ? 'hoch' : 'runter'}"]:not(:disabled)`
			) ?? karte?.querySelector<HTMLButtonElement>('[data-bewegen]:not(:disabled)')
		)?.focus();
	}
	async function kapitelWeg(i: number) {
		form.kapitel.splice(i, 1);
		await tick();
		kapitelListe?.children[Math.min(i, form.kapitel.length - 1)]
			?.querySelector<HTMLInputElement>('input')
			?.focus();
	}
	async function kapitelHinzu() {
		form.kapitel.push(kapitel());
		await tick();
		kapitelListe?.lastElementChild?.querySelector<HTMLInputElement>('input')?.focus();
	}
	let rollenListe = $state<HTMLUListElement>();
	async function rolleHinzu() {
		form.rollen.push(rolle());
		await tick();
		rollenListe?.lastElementChild?.querySelector<HTMLInputElement>('input')?.focus();
	}
	async function rolleWeg(i: number) {
		form.rollen.splice(i, 1);
		await tick();
		rollenListe?.children[Math.min(i, form.rollen.length - 1)]
			?.querySelector<HTMLInputElement>('input')
			?.focus();
	}
	let postenListe = $state<HTMLUListElement>();
	async function postenHinzu() {
		form.posten.push(posten());
		await tick();
		postenListe?.lastElementChild?.querySelector<HTMLInputElement>('input')?.focus();
	}
	async function postenWeg(i: number) {
		const [weg] = form.posten.splice(i, 1);
		for (const p of form.posten) if (p.bringenVon === weg.id) p.bringenVon = '';
		await tick();
		postenListe?.children[Math.min(i, form.posten.length - 1)]
			?.querySelector<HTMLInputElement>('input')
			?.focus();
	}
	const vonOptionen = (p: FormPosten) => [
		{ wert: '', text: 'Nichts mitbringen' },
		{ wert: 'zentrale', text: `Gibt es bei: ${form.zentraleTitel.trim() || 'Zentrale'}` },
		{ wert: 'gelaende', text: 'Im Gelände versteckt' },
		...form.posten
			.filter((q) => q.id !== p.id && q.titel.trim())
			.map((q) => ({ wert: q.id, text: `Von Posten: ${q.titel.trim()}` }))
	];

	const pruefe = (): Fehler<Form> => ({
		titel: form.titel.trim() ? undefined : 'Wie heißt die Geschichte?',
		kapitel:
			form.art === 'posten' || form.kapitel.some((k) => k.titel.trim() || k.text.trim())
				? undefined
				: 'Beschreib mindestens ein Kapitel.',
		posten:
			form.art === 'reise' || form.posten.some((p) => p.titel.trim())
				? undefined
				: 'Leg mindestens einen Posten an.'
	});
	const rollenZahl = $derived(form.rollen.filter((r) => r.name.trim()).length);
	const lauf = new SchrittLauf<Form>({
		teile: () => [
			{
				id: 'was',
				titel: 'Worum es geht',
				felder: ['art', 'titel', 'kurz', 'geschichte'],
				info: form.titel.trim()
			},
			{
				id: 'eck',
				titel: 'Eckdaten',
				felder: ['anlass', 'ort', 'alterVon', 'alterBis', 'leitung', 'kinderAb', 'abends', 'bild'],
				info: `${ORT_TEXT[form.ort]} · ${anlassText(form.anlass)} · ${stunde.alterVon}–${stunde.alterBis} J.`
			},
			{
				id: 'rollen',
				titel: 'Rollen',
				felder: ['rollen'],
				info: mehrzahl(rollenZahl, 'Rolle', 'Rollen')
			},
			{
				id: 'ablauf',
				titel: 'Ablauf',
				felder: ['kapitel', 'posten'],
				info: `${
					form.art === 'reise'
						? mehrzahl(form.kapitel.length, 'Kapitel', 'Kapitel')
						: mehrzahl(form.posten.filter((p) => p.titel.trim()).length, 'Posten', 'Posten')
				} · ${entwurf.dauer} Min`
			},
			...(form.abends
				? [
						{
							id: 'nacht',
							titel: 'In der Nacht',
							felder: ['alternative', 'lichtstation', 'happyEnd'] as const,
							info:
								form.alternative.trim() && form.lichtstation.trim() && form.happyEnd.trim()
									? form.lichtstation.trim()
									: 'Da fehlt noch etwas'
						}
					]
				: []),
			{
				id: 'vorbereiten',
				titel: 'Vorbereiten',
				felder: ['vorbereitung', 'material', 'passTitel', 'passFeld', 'achtung', 'varianten'],
				freiwillig: true,
				info: entwurf.material.length ? `${entwurf.material.length} beim Material` : ''
			},
			{
				id: 'vorschau',
				titel: 'Vorschau',
				info: befunde.length ? 'Noch nicht ganz stimmig' : 'Passt alles'
			}
		],
		pruefe,
		frei: () => !!spielgeschichte
	});
	const fehler = $derived(lauf.fehler);
	const zeigen = $derived(offen && lauf.aktiv.id === 'vorschau');
	const bereit = $derived(zeigen && !hatFehler(pruefe()));
	const stationen = $derived(entwurf.art === 'reise' ? entwurf.kapitel : entwurf.posten);

	function speichern() {
		const id = spielgeschichteSpeichern(daten(), spielgeschichte?.id);
		if (!id) return false;
		melden(
			spielgeschichte ? 'Gespeichert.' : `„${form.titel.trim()}“ steht jetzt in der Sammlung.`
		);
		ongespeichert?.(id);
		return true;
	}
</script>

{#snippet stichwortFeld(k: FormKapitel, name: string)}
	<label class="stichworte">
		<span
			>Stichworte je Rolle <small>(eine Zeile je Rolle, z. B. „Pilotin: Start, Ziel Kenia“)</small
			></span
		>
		<textarea
			rows="2"
			maxlength="600"
			aria-label="{name}: Stichworte je Rolle"
			bind:value={k.stichworte}></textarea>
	</label>
{/snippet}

{#snippet leitungTipp()}
	{#if zahl(form.leitung, 0) < noetig}
		<p class="tipp" role="status">
			<Icon name="user" groesse={14} /> Die Rollen brauchen {noetig} Leitende.
			<button type="button" class="leise" onclick={() => (form.leitung = noetig)}
				>Auf {noetig} stellen</button
			>
		</p>
	{/if}
{/snippet}

<TeileDialog
	bind:offen
	bind:form
	{lauf}
	formular="spielgeschichte"
	anfang={() => (spielgeschichte ? ausGeschichte(spielgeschichte) : leer())}
	{leer}
	name={(f) => f.titel}
	merken={!spielgeschichte}
	icon="book-open"
	titel={spielgeschichte ? 'Spielgeschichte bearbeiten' : 'Neue Spielgeschichte'}
	bestaetigenText={spielgeschichte ? 'Speichern' : 'Anlegen'}
	onanfang={(f) => (weitereOffen = !!(f.achtung || f.varianten))}
	onspeichern={speichern}
>
	<Teil {lauf} id="was">
		{#if !spielgeschichte}
			<KachelWahl
				bezeichnung="Form"
				bind:wert={form.art}
				optionen={[
					{
						wert: 'reise',
						text: SG_ART_TEXT.reise,
						icon: 'book-open',
						hinweis: SG_ART_ERKLAERUNG.reise
					},
					{
						wert: 'posten',
						text: SG_ART_TEXT.posten,
						icon: 'map-pin',
						hinweis: SG_ART_ERKLAERUNG.posten
					}
				]}
			/>
		{/if}
		<Feld id="sg-titel-{uid}" label="Name" pflicht fehler={fehler.titel}>
			{#snippet children(a)}
				<input
					{...a}
					type="text"
					maxlength="40"
					autocomplete="off"
					placeholder="z. B. Zirkus Fantastico"
					bind:value={form.titel}
				/>
			{/snippet}
		</Feld>
		<Feld
			id="sg-kurz-{uid}"
			label="In einem Satz"
			hilfe="Steht auf der Karte · {form.kurz.length} / {KURZ_MAX}"
			zaehler={{ laenge: form.kurz.length, max: KURZ_MAX }}
		>
			{#snippet children(a)}
				<input {...a} type="text" maxlength={KURZ_MAX} autocomplete="off" bind:value={form.kurz} />
			{/snippet}
		</Feld>
		<Feld
			id="sg-geschichte-{uid}"
			label="Die Geschichte"
			hilfe="Zwei bis vier Sätze: Was ist passiert, wofür brauchen wir die Kinder?"
		>
			{#snippet children(a)}
				<textarea {...a} rows="4" maxlength="800" bind:value={form.geschichte}></textarea>
			{/snippet}
		</Feld>
	</Teil>
	<Teil {lauf} id="eck">
		<Feld id="sg-anlass-{uid}" label="Wann im Jahr">
			{#snippet children(a)}
				<Klappwahl
					{...a}
					art="feld"
					icon="calendar-days"
					wert={form.anlass}
					optionen={anlassOptionen}
					onwahl={(w) => (form.anlass = w as Anlass)}
				/>
			{/snippet}
		</Feld>
		<KachelWahl
			bezeichnung="Wo"
			bind:wert={form.ort}
			optionen={[
				{ wert: 'drinnen', text: ORT_TEXT.drinnen, icon: 'start' },
				{ wert: 'draussen', text: ORT_TEXT.draussen, icon: 'tree-pine' },
				{ wert: 'beides', text: 'Beides', icon: 'arrow-left-right' }
			]}
		/>
		<fieldset class="reihe">
			<legend>Alter</legend>
			<div class="reihe-felder">
				<Stepper
					id="sg-von-{uid}"
					bezeichnung="Alter von"
					min={3}
					max={99}
					bind:wert={form.alterVon}
				/>
				<span aria-hidden="true">bis</span>
				<Stepper
					id="sg-bis-{uid}"
					bezeichnung="Alter bis"
					min={3}
					max={99}
					bind:wert={form.alterBis}
				/>
				<span aria-hidden="true">Jahre</span>
			</div>
		</fieldset>
		<fieldset class="reihe">
			<legend>Wie viele?</legend>
			<div class="reihe-felder">
				<Stepper
					id="sg-leitung-{uid}"
					bezeichnung="Leitende mindestens"
					min={1}
					max={40}
					bind:wert={form.leitung}
				/>
				<span aria-hidden="true">Leitende</span>
			</div>
			<div class="reihe-felder">
				<span aria-hidden="true">ab</span>
				<Stepper
					id="sg-kinder-{uid}"
					bezeichnung="Kinder ab"
					min={1}
					max={200}
					bind:wert={form.kinderAb}
				/>
				<span aria-hidden="true">Kindern</span>
			</div>
			{@render leitungTipp()}
		</fieldset>
		<Schalter
			id="sg-abends-{uid}"
			label="Spielt in der Nacht"
			beschreibung="Dann gehören Alternative, Lichtstation und ein gutes Ende dazu."
			bind:an={form.abends}
		/>
		<IdeenBildWahl
			bind:wert={form.bild}
			idee={{ id: spielgeschichte?.id ?? 'neu', ort: form.ort, abends: form.abends }}
			szene={ideenszene({
				id: spielgeschichte?.id ?? 'neu',
				art: form.art,
				anlass: form.anlass,
				titel: form.titel,
				kurz: form.kurz
			})}
		/>
	</Teil>
	<Teil {lauf} id="rollen">
		<ul class="rollen" bind:this={rollenListe}>
			{#each form.rollen as r, i (r.schluessel)}
				<li class="rolle">
					<input
						type="text"
						class="eingabe"
						maxlength="40"
						placeholder="Name der Rolle"
						aria-label="Rolle {i + 1}: Name"
						bind:value={r.name}
					/>
					<Klappwahl
						aria-label="Rolle {i + 1}: Wer spielt sie?"
						art="feld"
						wert={r.wer}
						optionen={[
							{ wert: 'leitung', text: 'Leitung' },
							{ wert: 'kinder', text: 'Kinder' }
						]}
						onwahl={(w) => (r.wer = w as FormRolle['wer'])}
					/>
					<input
						type="text"
						class="eingabe breit"
						maxlength="200"
						placeholder="Was macht die Rolle?"
						aria-label="Rolle {i + 1}: Aufgabe"
						bind:value={r.aufgabe}
					/>
					<input
						type="text"
						class="eingabe breit"
						maxlength="120"
						placeholder="Verkleidung (freiwillig)"
						aria-label="Rolle {i + 1}: Verkleidung"
						bind:value={r.verkleidung}
					/>
					<button
						type="button"
						class="werkzeug-knopf weg"
						aria-label="Rolle {i + 1} entfernen"
						title="Entfernen"
						onclick={() => rolleWeg(i)}><Icon name="trash" groesse={18} /></button
					>
				</li>
			{/each}
		</ul>
		<button type="button" class="hinzu" onclick={rolleHinzu}>
			<Icon name="plus" groesse={18} /> Rolle hinzufügen
		</button>
		{@render leitungTipp()}
	</Teil>
	<Teil {lauf} id="ablauf">
		<span class="summe"><Icon name="clock" groesse={16} /> {entwurf.dauer} Min</span>
		{#if fehler.kapitel || fehler.posten}
			<p class="fehler" role="alert">{fehler.kapitel ?? fehler.posten}</p>
		{/if}
		<ol class="phasen">
			<PhaseBearbeiten
				bind:phase={form.einstieg}
				nummer={1}
				anzahl={1}
				name="Einstieg"
				marke="▶"
				fest
				stelle="einstieg"
				{stunde}
				spiele={demo.spiele}
				onbewegen={() => {}}
				onentfernen={() => {}}
			>
				{#snippet extra()}{@render stichwortFeld(form.einstieg, 'Einstieg')}{/snippet}
			</PhaseBearbeiten>
		</ol>
		{#if form.art === 'reise'}
			<Feld
				id="sg-ritual-{uid}"
				label="Ritual nach jedem Kapitel"
				hilfe="Kehrt immer wieder, z. B. Lied und Stempel im Pass. Gibt Kindern Halt."
			>
				{#snippet children(a)}
					<input {...a} type="text" maxlength="200" bind:value={form.ritual} />
				{/snippet}
			</Feld>
			<ol class="phasen" bind:this={kapitelListe}>
				{#each form.kapitel as k, i (k.schluessel)}
					<PhaseBearbeiten
						bind:phase={form.kapitel[i]}
						nummer={i + 1}
						anzahl={form.kapitel.length}
						name="Kapitel {i + 1}"
						{stunde}
						spiele={demo.spiele}
						onbewegen={(r) => bewegen(i, r)}
						onentfernen={() => kapitelWeg(i)}
					>
						{#snippet extra()}{@render stichwortFeld(form.kapitel[i], `Kapitel ${i + 1}`)}{/snippet}
					</PhaseBearbeiten>
				{/each}
			</ol>
			<button type="button" class="hinzu" onclick={kapitelHinzu}>
				<Icon name="plus" groesse={18} /> Kapitel hinzufügen
			</button>
		{:else}
			<div class="dialog-spalten">
				<div class="spalte">
					<Feld id="sg-spielzeit-{uid}" label="Spielzeit für die Posten">
						{#snippet children(a)}
							<div class="reihe-felder">
								<Stepper
									{...a}
									bezeichnung="Spielzeit in Minuten"
									min={10}
									max={240}
									schrittweite={5}
									bind:wert={form.spielzeit}
								/>
								<span>Min</span>
							</div>
						{/snippet}
					</Feld>
					<Feld id="sg-gruppen-{uid}" label="Gruppen" hilfe="Wie groß, wie gemischt?">
						{#snippet children(a)}
							<input {...a} type="text" maxlength="40" bind:value={form.gruppenGroesse} />
						{/snippet}
					</Feld>
					<Feld id="sg-wie-{uid}" label="Gruppen einteilen">
						{#snippet children(a)}
							<input {...a} type="text" maxlength="120" bind:value={form.gruppenWie} />
						{/snippet}
					</Feld>
					<Feld id="sg-ziel-{uid}" label="Geschafft, wenn …">
						{#snippet children(a)}
							<input {...a} type="text" maxlength="200" bind:value={form.ziel} />
						{/snippet}
					</Feld>
				</div>
				<div class="spalte zentrale">
					<Feld
						id="sg-zt-{uid}"
						label="Zentrale"
						hilfe="Treffpunkt der Spielleitung, nachts die Lichtstation."
					>
						{#snippet children(a)}
							<input {...a} type="text" maxlength="40" bind:value={form.zentraleTitel} />
						{/snippet}
					</Feld>
					<Feld id="sg-za-{uid}" label="Was passiert dort?">
						{#snippet children(a)}
							<input {...a} type="text" maxlength="200" bind:value={form.zentraleAufgabe} />
						{/snippet}
					</Feld>
					<Feld
						id="sg-zg-{uid}"
						label="Gibt aus"
						hilfe="Eine Sache je Zeile, z. B. Antrag, Stifte."
					>
						{#snippet children(a)}
							<textarea {...a} rows="2" maxlength="400" bind:value={form.zentraleGibt}></textarea>
						{/snippet}
					</Feld>
					<Feld id="sg-ve-{uid}" label="Im Gelände versteckt" hilfe="Eine Sache je Zeile.">
						{#snippet children(a)}
							<textarea {...a} rows="2" maxlength="400" bind:value={form.versteckt}></textarea>
						{/snippet}
					</Feld>
				</div>
			</div>
			<ul class="posten" bind:this={postenListe}>
				{#each form.posten as p, i (p.schluessel)}
					<li class="posten-karte">
						<div class="posten-kopf">
							<span class="nr" aria-hidden="true">{i + 1}</span>
							<input
								type="text"
								class="eingabe titel"
								maxlength="40"
								placeholder="Ort, z. B. Rathaus"
								aria-label="Posten {i + 1}: Titel"
								bind:value={p.titel}
							/>
							<button
								type="button"
								class="werkzeug-knopf weg"
								aria-label="Posten {i + 1} entfernen"
								title="Entfernen"
								onclick={() => postenWeg(i)}><Icon name="trash" groesse={18} /></button
							>
						</div>
						<div class="posten-felder">
							<label>
								<span>Rolle</span>
								<Klappwahl
									aria-label="Posten {i + 1}: Rolle"
									art="feld"
									wert={p.rolle}
									optionen={[
										{ wert: '', text: 'Rolle wählen …', aus: true },
										...leitungsNamen.map((n) => ({ wert: n, text: n }))
									]}
									onwahl={(w) => (p.rolle = w)}
								/>
							</label>
							<label>
								<span>Bringen</span>
								<Klappwahl
									aria-label="Posten {i + 1}: Woher kommt, was die Gruppe bringt?"
									art="feld"
									wert={p.bringenVon}
									optionen={vonOptionen(p)}
									onwahl={(w) => (p.bringenVon = w)}
								/>
							</label>
							{#if p.bringenVon}
								<label>
									<span>Was?</span>
									<input
										type="text"
										class="eingabe"
										maxlength="60"
										aria-label="Posten {i + 1}: Was die Gruppe bringen muss"
										bind:value={p.bringenWas}
									/>
								</label>
							{/if}
							<label class="breit">
								<span>Aufgabe</span>
								<textarea
									rows="2"
									class="eingabe"
									maxlength="400"
									aria-label="Posten {i + 1}: Aufgabe"
									bind:value={p.aufgabe}></textarea>
							</label>
							<label>
								<span>Bekommt</span>
								<input
									type="text"
									class="eingabe"
									maxlength="60"
									aria-label="Posten {i + 1}: Bekommt"
									bind:value={p.belohnung}
								/>
							</label>
							<label>
								<span>Etwa</span>
								<span class="reihe-felder">
									<Stepper
										id="sg-pm-{uid}-{p.schluessel}"
										bezeichnung="Posten {i + 1}: Minuten"
										min={1}
										max={60}
										bind:wert={p.minuten}
									/>
									Min
								</span>
							</label>
							<label class="breit">
								<span>Typische Sätze <small>(eine Zeile je Satz)</small></span>
								<textarea
									rows="2"
									class="eingabe"
									maxlength="400"
									aria-label="Posten {i + 1}: Typische Sätze"
									bind:value={p.saetze}></textarea>
							</label>
							<label class="breit">
								<span>Hinweise, wenn es hakt <small>(vom leisesten zum deutlichsten)</small></span>
								<textarea
									rows="2"
									class="eingabe"
									maxlength="400"
									aria-label="Posten {i + 1}: Hinweise"
									bind:value={p.hinweise}></textarea>
							</label>
							<label>
								<span>Material <small>(je Zeile)</small></span>
								<textarea
									rows="2"
									class="eingabe"
									maxlength="300"
									aria-label="Posten {i + 1}: Material"
									bind:value={p.material}></textarea>
							</label>
							<label>
								<span>Gibt weiter <small>(für andere Posten)</small></span>
								<textarea
									rows="2"
									class="eingabe"
									maxlength="200"
									aria-label="Posten {i + 1}: Gibt weiter"
									bind:value={p.gibt}></textarea>
							</label>
						</div>
						<SpieleWahl
							bind:ids={p.spiele}
							name="Posten {i + 1}"
							wer="der Posten"
							{stunde}
							spiele={demo.spiele}
							minuten={zahl(p.minuten, 0)}
							maxMinuten={60}
							onminuten={(n) => (p.minuten = n)}
						/>
						<Schalter
							id="sg-letzter-{uid}-{p.schluessel}"
							label="Kommt zuletzt"
							beschreibung="Erst, wenn alle anderen Posten geschafft sind."
							bind:an={p.letzter}
						/>
					</li>
				{/each}
			</ul>
			<button type="button" class="hinzu" onclick={postenHinzu}>
				<Icon name="plus" groesse={18} /> Posten hinzufügen
			</button>
		{/if}
		<ol class="phasen">
			<PhaseBearbeiten
				bind:phase={form.abschluss}
				nummer={1}
				anzahl={1}
				name="Abschluss"
				marke="■"
				fest
				stelle="abschluss"
				{stunde}
				spiele={demo.spiele}
				onbewegen={() => {}}
				onentfernen={() => {}}
			>
				{#snippet extra()}{@render stichwortFeld(form.abschluss, 'Abschluss')}{/snippet}
			</PhaseBearbeiten>
		</ol>
	</Teil>
	{#if form.abends}
		<Teil {lauf} id="nacht">
			<Feld
				id="sg-alt-{uid}"
				label="Alternative zur gleichen Zeit"
				pflicht
				hilfe="Mindestens so lustig wie das Spiel, keine „Angsthasen-Station“. Eine je Zeile."
			>
				{#snippet children(a)}
					<textarea {...a} rows="3" maxlength="400" bind:value={form.alternative}></textarea>
				{/snippet}
			</Feld>
			<Feld
				id="sg-licht-{uid}"
				label="Lichtstation"
				pflicht
				hilfe="Bleibt hell, ist immer leicht zu finden."
			>
				{#snippet children(a)}
					<input {...a} type="text" maxlength="200" bind:value={form.lichtstation} />
				{/snippet}
			</Feld>
			<Feld
				id="sg-happy-{uid}"
				label="Gutes Ende"
				pflicht
				hilfe="Wie die Geschichte für alle gut ausgeht."
			>
				{#snippet children(a)}
					<input {...a} type="text" maxlength="200" bind:value={form.happyEnd} />
				{/snippet}
			</Feld>
		</Teil>
	{/if}
	<Teil {lauf} id="vorbereiten">
		<Feld
			id="sg-vorb-{uid}"
			label="Vorher erledigen"
			hilfe="Eine Sache je Zeile, z. B. Raum gestalten, Pässe drucken."
		>
			{#snippet children(a)}
				<textarea {...a} rows="4" maxlength="800" bind:value={form.vorbereitung}></textarea>
			{/snippet}
		</Feld>
		<Feld
			id="sg-mat-{uid}"
			label="Material"
			hilfe="Eine Sache je Zeile. Was Spiele und Posten brauchen, kommt dazu."
		>
			{#snippet children(a)}
				<textarea {...a} rows="4" maxlength="800" bind:value={form.material}></textarea>
			{/snippet}
		</Feld>
		<Feld
			id="sg-pass-{uid}"
			label="Pass für die Kinder"
			hilfe="Ein Feld je {form.art === 'reise' ? 'Kapitel' : 'Posten'}, wird automatisch gedruckt."
		>
			{#snippet children(a)}
				<input
					{...a}
					type="text"
					maxlength="40"
					placeholder="z. B. Zirkuspass"
					bind:value={form.passTitel}
				/>
			{/snippet}
		</Feld>
		<Feld id="sg-feld-{uid}" label="Was ins Feld kommt">
			{#snippet children(a)}
				<input
					{...a}
					type="text"
					maxlength="30"
					placeholder="z. B. Stempel"
					bind:value={form.passFeld}
				/>
			{/snippet}
		</Feld>
		<details class="weitere" bind:open={weitereOffen}>
			<summary>
				<Icon name="chevron-down" groesse={18} />
				Darauf achten und Varianten
				<span class="freiwillig">freiwillig</span>
			</summary>
			<div class="spalte">
				<Feld id="sg-achtung-{uid}" label="Darauf achten" hilfe="Ein Hinweis je Zeile.">
					{#snippet children(a)}
						<textarea {...a} rows="3" maxlength="600" bind:value={form.achtung}></textarea>
					{/snippet}
				</Feld>
				<Feld id="sg-var-{uid}" label="Varianten" hilfe="Eine Abwandlung je Zeile.">
					{#snippet children(a)}
						<textarea {...a} rows="3" maxlength="600" bind:value={form.varianten}></textarea>
					{/snippet}
				</Feld>
			</div>
		</details>
	</Teil>
	<Teil {lauf} id="vorschau">
		<Vorschau
			{zeigen}
			{bereit}
			satz="So steht es in der Sammlung."
			zeilen={bereit
				? [
						{ name: 'Die Geschichte', text: entwurf.geschichte },
						{
							name: 'Rollen',
							text: entwurf.rollen.map((r) => r.name).join(', ')
						},
						{
							name: entwurf.art === 'reise' ? 'Kapitel' : 'Posten',
							text: stationen.map(
								(k, i) => `${i + 1}. ${k.titel || 'ohne Namen'}, ${k.minuten} Min`
							)
						},
						{ name: 'Vorher erledigen', text: entwurf.vorbereitung },
						{ name: 'Material', text: entwurf.material.join(', ') }
					]
				: []}
		>
			{#snippet karte()}<ul><SpielgeschichteKarte spielgeschichte={entwurf} /></ul>{/snippet}
			<section
				class="pruefung"
				class:gut={befunde.length === 0}
				aria-labelledby="sg-pruef-{uid}"
				aria-live="polite"
			>
				<h4 id="sg-pruef-{uid}">
					<Icon name={befunde.length ? 'triangle-alert' : 'circle-check'} groesse={18} />
					{befunde.length ? 'Noch nicht ganz stimmig' : 'Passt alles'}
				</h4>
				{#if befunde.length}
					<ul>
						{#each befunde as b (b)}<li>{b}</li>{/each}
					</ul>
					<p class="leise-text">Du kannst trotzdem speichern und später weitermachen.</p>
				{/if}
			</section>
		</Vorschau>
	</Teil>
</TeileDialog>

<style>
	.spalte {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		min-width: 0;
	}
	textarea {
		resize: vertical;
	}
	.reihe {
		margin: 0;
		padding: 0;
		border: 0;
		min-width: 0;
	}
	.reihe legend {
		padding: 0;
		margin-bottom: var(--abstand-1);
		font-weight: 700;
		font-size: 14px;
	}
	.reihe-felder {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
		font-size: 14px;
		color: var(--text-leise);
	}
	.tipp {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px;
		margin: var(--abstand-2) 0 0;
		font-size: 13px;
		color: var(--hinweis-text);
	}
	.leise {
		border: 0;
		background: none;
		padding: 4px;
		color: var(--akzent);
		font: inherit;
		font-weight: 700;
		text-decoration: underline;
		cursor: pointer;
	}
	/* Eingaben im Stil von Feld (dort scoped). */
	.eingabe,
	.stichworte textarea {
		width: 100%;
		box-sizing: border-box;
		min-height: 44px;
		padding: 10px 12px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
	}
	.eingabe:focus,
	.stichworte textarea:focus {
		outline: 3px solid color-mix(in srgb, var(--akzent) 30%, transparent);
		border-color: var(--akzent);
	}
	.stichworte {
		display: grid;
		gap: 4px;
		font-size: 13px;
		font-weight: 700;
	}
	.stichworte small {
		font-weight: 400;
		color: var(--text-leise);
	}
	.rollen,
	.posten {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
	}
	.rolle {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 9.5em 44px;
		gap: var(--abstand-2);
		align-items: center;
		padding: var(--abstand-2);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
	}
	.rolle .breit {
		grid-column: 1 / -1;
	}
	.rolle .weg {
		grid-column: 3;
		grid-row: 1;
	}
	@container (min-width: 720px) {
		.rolle {
			grid-template-columns: 12em 9em minmax(0, 1.4fr) minmax(0, 1fr) 44px;
		}
		.rolle .breit {
			grid-column: auto;
		}
		.rolle .weg {
			grid-column: auto;
			grid-row: auto;
		}
	}
	.werkzeug-knopf {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		cursor: pointer;
	}
	.werkzeug-knopf.weg:hover {
		border-color: var(--warnung);
		color: var(--warnung);
	}
	.werkzeug-knopf:focus-visible,
	.hinzu:focus-visible,
	summary:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.summe {
		align-self: flex-start;
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 2px var(--abstand-3);
		border-radius: var(--radius-pille);
		background: var(--flaeche-zart);
		color: var(--akzent);
		font-weight: 700;
		font-size: 14px;
	}
	.phasen {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.zentrale {
		padding: var(--abstand-3);
		border: 1.5px dashed color-mix(in srgb, var(--akzent) 45%, transparent);
		border-radius: var(--radius-mittel);
	}
	.posten-karte {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		padding: var(--abstand-3);
		border: 1px solid var(--farbe-linie);
		border-left: 4px solid var(--erfolg);
		border-radius: var(--radius-mittel);
	}
	.posten-kopf {
		display: grid;
		grid-template-columns: 32px minmax(0, 1fr) 44px;
		gap: var(--abstand-2);
		align-items: center;
	}
	.nr {
		display: grid;
		place-items: center;
		width: 32px;
		height: 32px;
		border-radius: 50%;
		background: var(--erfolg);
		color: var(--flaeche);
		font-weight: 700;
	}
	.titel {
		font-weight: 700;
	}
	.posten-felder {
		display: grid;
		gap: var(--abstand-2);
		grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
	}
	.posten-felder label {
		display: grid;
		gap: 4px;
		align-content: start;
		font-size: 13px;
		font-weight: 700;
	}
	.posten-felder label small {
		font-weight: 400;
		color: var(--text-leise);
	}
	/* Eingaben stehen im fett beschrifteten label, ihr Text bleibt normal. */
	.posten-felder .eingabe {
		font-weight: 400;
	}
	.reihe .reihe-felder + .reihe-felder {
		margin-top: var(--abstand-2);
	}
	.posten-felder .breit {
		grid-column: 1 / -1;
	}
	.hinzu {
		align-self: flex-start;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border: 1.5px solid var(--akzent);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--akzent);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		transition: background-color 0.15s;
	}
	.hinzu:hover {
		background: var(--flaeche-zart);
	}
	.fehler {
		margin: 0;
		color: var(--warnung);
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.weitere {
		border-top: 1px solid var(--farbe-linie);
		padding-top: var(--abstand-3);
	}
	summary {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		font-weight: 700;
		cursor: pointer;
		list-style: none;
		border-radius: var(--radius-mittel);
	}
	summary::-webkit-details-marker {
		display: none;
	}
	summary :global(svg) {
		color: var(--akzent);
		transition: rotate 0.15s;
	}
	.weitere[open] summary :global(svg) {
		rotate: 180deg;
	}
	.freiwillig {
		font-weight: 400;
		font-size: 13px;
		color: var(--text-leise);
	}
	.weitere > .spalte {
		margin-top: var(--abstand-3);
	}
	.pruefung {
		padding: var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
	}
	.pruefung.gut {
		background: color-mix(in srgb, var(--erfolg) 12%, var(--flaeche));
		color: var(--erfolg);
	}
	.pruefung h4 {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		margin: 0;
		font-size: 15px;
	}
	.pruefung ul {
		margin: var(--abstand-2) 0 0;
		padding-left: 1.2em;
		font-size: 14px;
	}
	.leise-text {
		margin: var(--abstand-1) 0 0;
		font-size: 13px;
	}
	@media (prefers-reduced-motion: reduce) {
		summary :global(svg) {
			transition: none;
		}
	}
</style>
