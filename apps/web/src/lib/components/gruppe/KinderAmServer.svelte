<script module lang="ts">
	/** Auswahlen, die keine Gruppe sind. */
	export const [ALLE, OHNE, WEG] = ['', '-ohne', '-weg'];
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import { allergenName } from '#lib/allergene.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		absageText,
		gruppeSetzen,
		gruppeSpeichern,
		karteOeffnen,
		kindAnlegen,
		name,
		nameAendern,
		sperren,
		type Bestand,
		type EchtesKind,
		type Gruppe,
		type Karte
	} from '#lib/testraum/kinder.ts';
	import { minisLaden } from '#lib/echt/minis.svelte.ts';
	import { minisGruppeSetzen } from '#lib/testraum/minis.ts';
	import { alterAm } from '#lib/verwaltung/stammblatt.ts';

	/*
	 * Gruppen und Kinder am Server (Entscheidung 0011) für die Leitung. Was hier
	 * zu sehen ist, bestimmt der Server. Eine Notfallkarte wird nur auf Tipp
	 * geholt, weil jeder Blick im Protokoll steht.
	 */
	let {
		daten,
		verwaltet,
		laden,
		fest,
		ongruppe,
		zusatz
	}: {
		daten: Bestand;
		/** Admin oder Verantwortliche in einer starken Sitzung. */
		verwaltet: boolean;
		laden: () => Promise<void>;
		/** Nur diese Auswahl zeigen, ohne eigene Gruppenwahl. */
		fest?: string;
		/** Eine Gruppe wurde gerade angelegt. */
		ongruppe?: (id: string) => void;
		/** Weitere Knöpfe je Kind. */
		zusatz?: Snippet<[EchtesKind]>;
	} = $props();
	const heute = tagSchluessel(new Date());

	async function fertig(text: string) {
		melden(text);
		await laden();
	}

	const gruppen = $derived(daten.gruppen.filter((g) => g.leitung));
	const kinder = $derived(daten.kinder.filter((k) => k.leitung));
	const gruppennamen = (k: EchtesKind) =>
		gruppen
			.filter((g) => k.gruppen.includes(g.id))
			.map((g) => g.name)
			.join(', ');

	let gewaehlt = $state(ALLE);
	const auswahl = $derived(fest ?? gewaehlt);
	const optionen = $derived([
		{ wert: ALLE, text: 'Alle Gruppen' },
		...gruppen.map((g) => ({ wert: g.id, text: g.name })),
		...(verwaltet
			? [
					{ wert: OHNE, text: 'Ohne Gruppe' },
					{ wert: WEG, text: 'Nicht mehr dabei' }
				]
			: [])
	]);
	const gruppe = $derived(gruppen.find((g) => g.id === auswahl));
	const HOECHSTENS = 60;
	let suche = $state('');
	let mehr = $state(HOECHSTENS);
	const klein = (t: string) => t.toLocaleLowerCase('de');
	const treffer = $derived(
		kinder.filter(
			(k) =>
				(auswahl === WEG) === (k.status === 'gesperrt') &&
				(auswahl === OHNE ? !k.gruppen.length : !gruppe || k.gruppen.includes(gruppe.id)) &&
				klein(`${name(k)} ${k.rufname}`).includes(klein(suche.trim()))
		)
	);

	let gruppeOffen = $state(false);
	let bearbeitet = $state<Gruppe>();
	let gName = $state('');
	let istMinis = $state(false);
	const andereMinis = $derived(gruppen.find((g) => g.minis && g.id !== bearbeitet?.id));
	let von = $state<number | null>(6);
	let bis = $state<number | null>(14);
	export function gruppeOeffnen(g?: Gruppe) {
		bearbeitet = g;
		gName = g?.name ?? '';
		istMinis = !!g?.minis;
		von = g?.alterVon ?? 6;
		bis = g?.alterBis ?? 14;
		gVersucht = false;
		gruppeOffen = true;
	}
	let gVersucht = $state(false);
	const gFehler = $derived.by(() => {
		if (!gVersucht) return {};
		const passt = (n: number | null) => typeof n === 'number' && n >= 0 && n <= 18;
		return {
			name: gName.trim() ? undefined : 'Bitte gib einen Namen ein.',
			von: passt(von) ? undefined : 'Bitte ein Alter von 0 bis 18.',
			bis: !passt(bis)
				? 'Bitte ein Alter von 0 bis 18.'
				: passt(von) && von! > bis!
					? 'Das ist jünger als „Alter von“.'
					: undefined
		};
	});
	function gruppePruefen() {
		gVersucht = true;
		return !gFehler.name && !gFehler.von && !gFehler.bis;
	}
	async function gruppeSenden() {
		if (von === null || bis === null) return;
		const e = await gruppeSpeichern({
			id: bearbeitet?.id,
			stand: bearbeitet?.stand,
			name: gName,
			symbol: bearbeitet?.symbol ?? '',
			alterVon: von,
			alterBis: bis
		});
		if (e.art !== 'ok') {
			if (e.art === 'inzwischen-geaendert') await laden();
			return absageText(e);
		}
		if (verwaltet && istMinis !== !!bearbeitet?.minis) {
			const m = await minisGruppeSetzen(istMinis ? e.daten.id : null);
			if (m.art !== 'ok') {
				await laden();
				// Die Gruppe selbst ist schon gespeichert, ein neuer Versuch braucht ihren neuen Stand.
				bearbeitet = gruppen.find((g) => g.id === e.daten.id) ?? bearbeitet;
				return absageText(m);
			}
			void minisLaden();
		}
		await fertig(bearbeitet ? 'Gruppe gespeichert.' : 'Gruppe angelegt.');
		gewaehlt = e.daten.id;
		if (!bearbeitet) ongruppe?.(e.daten.id);
	}

	let vorname = $state('');
	let nachname = $state('');
	let neuOffen = $state(false);
	let neuGruppe = $state('');
	export function neuOeffnen() {
		vorname = nachname = '';
		namenVersucht = false;
		neuGruppe = gruppe?.id ?? gruppen[0]?.id ?? '';
		neuOffen = true;
	}
	let namenVersucht = $state(false);
	const namenFehler = $derived({
		vorname: namenVersucht && !vorname.trim() ? 'Bitte gib den Vornamen ein.' : undefined,
		nachname: namenVersucht && !nachname.trim() ? 'Bitte gib den Nachnamen ein.' : undefined
	});
	function namenPruefen() {
		namenVersucht = true;
		return !!vorname.trim() && !!nachname.trim();
	}
	async function neuSenden() {
		const e = await kindAnlegen({ vorname, nachname, gruppe: neuGruppe });
		if (e.art !== 'ok') return absageText(e);
		await fertig('Kind angelegt.');
	}

	let kind = $state<EchtesKind>();
	let verwaltenOffen = $state(false);
	let dabei = $state<string[]>([]);
	function verwalten(k: EchtesKind) {
		kind = k;
		({ vorname, nachname } = k);
		dabei = [...k.gruppen];
		namenVersucht = false;
		verwaltenOffen = true;
	}
	async function verwaltenSenden() {
		const k = kind;
		if (!k) return;
		if (vorname.trim() !== k.vorname || nachname.trim() !== k.nachname) {
			const e = await nameAendern({ id: k.id, stand: k.stand, vorname, nachname });
			if (e.art !== 'ok') {
				if (e.art === 'inzwischen-geaendert') await laden();
				return absageText(e);
			}
			kind = { ...k, vorname: vorname.trim(), nachname: nachname.trim(), stand: e.daten.stand };
		}
		// Erst dazugeben, dann herausnehmen: Sonst fiele das Kind dazwischen aus der eigenen Zuständigkeit.
		const wechsel = gruppen
			.map((g) => ({ id: g.id, jetzt: dabei.includes(g.id), vorher: k.gruppen.includes(g.id) }))
			.filter((g) => g.jetzt !== g.vorher)
			.sort((a, b) => Number(b.jetzt) - Number(a.jetzt));
		for (const g of wechsel) {
			const e = await gruppeSetzen(k.id, g.id, g.jetzt);
			if (e.art !== 'ok') {
				await laden();
				return absageText(e);
			}
		}
		await fertig('Gespeichert.');
	}

	let wegOffen = $state(false);
	async function statusSetzen(k: EchtesKind, gesperrt: boolean) {
		const e = await sperren({ id: k.id, stand: k.stand, gesperrt });
		if (e.art !== 'ok') {
			if (e.art === 'inzwischen-geaendert') await laden();
			return absageText(e);
		}
		await fertig(
			gesperrt ? `${k.vorname} ist nicht mehr dabei.` : `${k.vorname} ist wieder dabei.`
		);
	}

	let karte = $state<Karte>();
	let karteOffen = $state(false);
	let beschaeftigt = $state(false);
	async function karteZeigen(k: EchtesKind) {
		if (beschaeftigt) return;
		beschaeftigt = true;
		const e = await karteOeffnen(k.id);
		beschaeftigt = false;
		if (e.art !== 'ok' || !e.daten.karte) {
			melden(absageText(e) ?? 'Es gibt keine Notfallkarte mehr.');
			if (e.art === 'ok') await laden();
			return;
		}
		kind = k;
		karte = e.daten.karte;
		karteOffen = true;
	}
</script>

<section class="karte" aria-label="Kinder">
	<div class="filter" class:fest={fest !== undefined}>
		{#if fest === undefined}
			<Klappwahl
				art="feld"
				aria-label="Gruppe"
				wert={auswahl}
				{optionen}
				onwahl={(w) => {
					gewaehlt = w;
					mehr = HOECHSTENS;
				}}
			/>
		{/if}
		<input type="search" aria-label="Name suchen" placeholder="Name suchen" bind:value={suche} />
		{#if gruppe}<Knopf onclick={() => gruppeOeffnen(gruppe)}>Gruppe bearbeiten</Knopf>{/if}
	</div>
	<p class="leise" role="status">
		{treffer.length === 1 ? '1 Kind' : `${treffer.length} Kinder`}
	</p>
	<ul>
		{#each treffer.slice(0, mehr) as k (k.id)}
			<li>
				<div class="inhalt">
					<strong>{name(k)}</strong>
					<span class="leise"
						>{[
							k.geburtsdatum ? `${alterAm(k.geburtsdatum, heute)} Jahre` : 'Alter offen',
							gruppennamen(k) || 'ohne Gruppe'
						].join(' · ')}</span
					>
				</div>
				<div class="knoepfe">
					{@render zusatz?.(k)}
					{#if k.karte}
						<Knopf
							disabled={beschaeftigt}
							aria-label="Notfallkarte: {name(k)}"
							onclick={() => void karteZeigen(k)}>Notfallkarte</Knopf
						>
					{:else}
						<span class="marke">Notfallkarte fehlt</span>
					{/if}
					{#if k.status === 'gesperrt'}
						{#if verwaltet}
							<Knopf
								aria-label="Wieder dabei: {name(k)}"
								onclick={async () => {
									const e = await statusSetzen(k, false);
									if (e) melden(e);
								}}>Wieder dabei</Knopf
							>
						{/if}
					{:else}
						<Knopf aria-label="Verwalten: {name(k)}" onclick={() => verwalten(k)}>Verwalten</Knopf>
					{/if}
				</div>
			</li>
		{/each}
	</ul>
	{#if !treffer.length}
		<Leer
			titel={kinder.length ? 'Niemand gefunden.' : 'Noch keine Kinder.'}
			text={kinder.length
				? 'Wähle eine andere Gruppe oder such nach einem anderen Namen.'
				: 'Leg ein Kind an oder gib den Gruppen-Code an die Familien weiter.'}
		/>
	{:else if treffer.length > mehr}
		<Knopf onclick={() => (mehr += HOECHSTENS)}>Mehr anzeigen</Knopf>
	{/if}
</section>

{#snippet namen(id: string)}
	<Feld id="{id}-vorname" label="Vorname" pflicht fehler={namenFehler.vorname}>
		{#snippet children(a)}
			<input {...a} type="text" autocomplete="off" maxlength="40" bind:value={vorname} />
		{/snippet}
	</Feld>
	<Feld id="{id}-nachname" label="Nachname" pflicht fehler={namenFehler.nachname}>
		{#snippet children(a)}
			<input {...a} type="text" autocomplete="off" maxlength="40" bind:value={nachname} />
		{/snippet}
	</Feld>
{/snippet}

<Bestaetigung
	bind:offen={gruppeOffen}
	titel={bearbeitet ? 'Gruppe bearbeiten' : 'Neue Gruppe'}
	bestaetigenText={bearbeitet ? 'Speichern' : 'Anlegen'}
	pruefen={gruppePruefen}
	absenden={gruppeSenden}
>
	<div class="formular">
		<Feld id="g-name" label="Name" pflicht fehler={gFehler.name}>
			{#snippet children(a)}
				<input {...a} type="text" autocomplete="off" maxlength="30" bind:value={gName} />
			{/snippet}
		</Feld>
		<div class="zwei">
			<Feld id="g-von" label="Alter von" pflicht fehler={gFehler.von}>
				{#snippet children(a)}
					<input {...a} type="number" min="0" max="18" bind:value={von} />
				{/snippet}
			</Feld>
			<Feld id="g-bis" label="Alter bis" pflicht fehler={gFehler.bis}>
				{#snippet children(a)}
					<input {...a} type="number" min="0" max="18" bind:value={bis} />
				{/snippet}
			</Feld>
		</div>
		{#if verwaltet}
			<label class="haken">
				<input type="checkbox" bind:checked={istMinis} />
				<span>Das sind die Minis (mit Dienstplan)</span>
			</label>
			{#if istMinis && andereMinis}
				<p class="leise">Bisher war das „{andereMinis.name}“. Es kann nur eine Gruppe sein.</p>
			{/if}
		{/if}
	</div>
</Bestaetigung>

<Bestaetigung
	bind:offen={neuOffen}
	titel="Kind anlegen"
	bestaetigenText="Anlegen"
	erklaerung="Alles andere ergänzt die Familie selbst."
	pruefen={namenPruefen}
	absenden={neuSenden}
>
	<div class="formular">
		{@render namen('neu')}
		<div class="feld">
			<label for="g-gruppe">Gruppe</label>
			<Klappwahl
				id="g-gruppe"
				art="feld"
				wert={neuGruppe}
				optionen={gruppen.map((g) => ({ wert: g.id, text: g.name }))}
				onwahl={(w) => (neuGruppe = w)}
			/>
		</div>
	</div>
</Bestaetigung>

<Bestaetigung
	bind:offen={verwaltenOffen}
	titel={kind ? name(kind) : ''}
	bestaetigenText="Speichern"
	pruefen={namenPruefen}
	absenden={verwaltenSenden}
>
	<div class="formular">
		{@render namen('verwalten')}
		<fieldset>
			<legend>Gruppen</legend>
			{#each gruppen as g (g.id)}
				<label class="haken">
					<input type="checkbox" value={g.id} bind:group={dabei} />
					<span>{g.name}</span>
				</label>
			{/each}
		</fieldset>
		<div class="knoepfe">
			{#if kind?.gruppen.length}
				<a class="weg" href="{resolve('/konto/einladen')}?kind={kind.id}">Eltern einladen</a>
			{/if}
			<Knopf
				variante="gefahr"
				onclick={() => {
					verwaltenOffen = false;
					wegOffen = true;
				}}>Nicht mehr dabei</Knopf
			>
		</div>
	</div>
</Bestaetigung>

<Bestaetigung
	bind:offen={wegOffen}
	titel="{kind?.vorname} ist nicht mehr dabei?"
	bestaetigenText="Nicht mehr dabei"
	gefaehrlich
	absenden={async () => (kind ? statusSetzen(kind, true) : undefined)}
>
	Nur die Verantwortlichen sehen {kind?.vorname} dann noch und können das zurücknehmen. Gelöscht wird
	nichts.
</Bestaetigung>

<Bestaetigung
	bind:offen={karteOffen}
	titel="Notfallkarte von {kind?.vorname}"
	bestaetigenText="Fertig"
	abbrechen={false}
	onbestaetigen={() => (karte = undefined)}
	onschliessen={() => (karte = undefined)}
>
	{#if karte}
		<dl>
			{#each karte.kontakte as k, i (i)}
				<div>
					<dt>{k.beziehung || 'Kontakt'}</dt>
					<dd>
						{k.name}, <a href="tel:{k.telefon.replace(/[^\d+]/g, '')}">{k.telefon}</a>
					</dd>
				</div>
			{/each}
			<div>
				<dt>Allergien</dt>
				<dd>{karte.allergene.map(allergenName).join(', ') || 'Keine bekannt'}</dd>
			</div>
			<div>
				<dt>Medikamente</dt>
				<dd>{karte.medikamente || 'Keine Angabe'}</dd>
			</div>
			<div>
				<dt>Ernährung</dt>
				<dd>{karte.ernaehrung || 'Keine Angabe'}</dd>
			</div>
			{#if karte.hinweis}<div>
					<dt>Hinweis</dt>
					<dd>{karte.hinweis}</dd>
				</div>{/if}
		</dl>
	{/if}
</Bestaetigung>

<style>
	.karte {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--abstand-3);
		min-width: 0;
		padding: var(--abstand-4) var(--abstand-5);
		border-radius: var(--radius-gross);
		background: var(--papier);
		color: var(--papier-text);
		box-shadow: 0 0 0 1px var(--farbe-linie);
	}
	p {
		margin: 0;
		line-height: 1.5;
	}
	.leise {
		color: var(--text-leise);
		font-size: var(--text-mittel);
		overflow-wrap: anywhere;
	}
	.filter {
		display: grid;
		gap: var(--abstand-2);
		width: 100%;
	}
	@media (min-width: 700px) {
		.filter {
			grid-template-columns: 1fr 1fr auto;
			align-items: center;
		}
		.filter.fest {
			grid-template-columns: 1fr auto;
		}
	}
	input[type='search'] {
		width: 100%;
		min-width: 0;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1px solid var(--farbe-linie-stark, var(--farbe-linie));
		border-radius: var(--radius-knopf);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
	}
	input::placeholder {
		color: var(--text-leise);
		opacity: 1;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		width: 100%;
	}
	li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
		padding: var(--abstand-3) 0;
		border-top: 1px solid var(--farbe-linie);
	}
	.inhalt {
		flex: 1 1 200px;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.inhalt strong {
		overflow-wrap: anywhere;
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
	}
	.marke {
		padding: 1px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.formular,
	.feld {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.feld {
		gap: var(--abstand-1);
	}
	.feld label,
	legend {
		padding: 0;
		font-weight: 700;
		font-size: var(--text-mittel);
	}
	.zwei {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--abstand-3);
	}
	fieldset {
		margin: 0;
		padding: 0;
		border: none;
		display: flex;
		flex-wrap: wrap;
		gap: 0 var(--abstand-4);
	}
	.haken {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
	}
	.haken input {
		width: 22px;
		height: 22px;
		accent-color: var(--akzent);
	}
	.weg {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border-radius: var(--radius-knopf);
		background: var(--akzent-hell);
		color: var(--akzent-dunkel);
		font-weight: 700;
		text-decoration: none;
	}
	dl {
		margin: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	dt {
		color: var(--text-leise);
		font-size: var(--text-etikett);
	}
	dd {
		margin: 0;
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	dd a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}
</style>
