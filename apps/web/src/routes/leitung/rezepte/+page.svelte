<script lang="ts">
	import { tick } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Blaettern from '#lib/components/Blaettern.svelte';
	import DruckStil from '#lib/components/DruckStil.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import KuecheReiter from '#lib/components/KuecheReiter.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import RezeptBearbeiten from '#lib/components/rezepte/RezeptBearbeiten.svelte';
	import RezeptDetail from '#lib/components/rezepte/RezeptDetail.svelte';
	import RezeptImport from '#lib/components/rezepte/RezeptImport.svelte';
	import { allergene } from '#lib/allergene.ts';
	import { MAHLZEIT_ARTEN, rezeptMenge, type Rezept } from '#lib/demo/rezepte.ts';
	import {
		darfRezepteAendern,
		rezeptArchivieren,
		rezeptLoeschen,
		rezeptMitNamen,
		rezeptVerwendet,
		rezepteImportieren,
		type RezeptEntwurf
	} from '#lib/demo/rezepteAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { herunterladen } from '#lib/herunterladen.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { rezepteAlsDatei, type Erkannt } from '#lib/rezepte/erkennen.ts';
	import { wortschatz } from '#lib/wortschatz.ts';

	/*
	 * Rezeptsammlung (Block E2b, 19.12.2026): eine Sammlung für alle Lager und
	 * Feste, unter „Anmeldungen & Küche“ (nicht in der Ideenkiste, die ist für
	 * Spiele und Stunden). Suche, Filter, höchstens 60 je Seite. Nicht mehr
	 * gebrauchte Rezepte wandern ins Archiv; geplante Mahlzeiten bleiben.
	 */
	const darf = $derived(darfRezepteAendern());

	// ---------- Liste ----------
	const PRO_SEITE = 60;
	let suche = $state('');
	let mahlzeit = $state('');
	let ernaehrung = $state<'' | 'vegetarisch' | 'vegan'>('');
	let ohne = $state('');
	let archiv = $state(false);
	let sortierung = $state<'name' | 'neu' | 'geplant'>('name');
	let seite = $state(0);

	const verwendet = $derived(
		Object.fromEntries(demo.rezepte.map((r) => [r.id, rezeptVerwendet(r.id)]))
	);
	const imArchiv = $derived(demo.rezepte.filter((r) => r.archiviert).length);
	const treffer = $derived.by(() => {
		const s = suche.trim().toLowerCase();
		const liste = demo.rezepte.filter(
			(r) =>
				!!r.archiviert === archiv &&
				(!s ||
					r.name.toLowerCase().includes(s) ||
					r.zutaten.some((z) => z.name.toLowerCase().includes(s))) &&
				(!mahlzeit || r.mahlzeiten.includes(mahlzeit as Rezept['mahlzeiten'][number])) &&
				(ernaehrung !== 'vegetarisch' || r.vegetarisch) &&
				(ernaehrung !== 'vegan' || r.vegan) &&
				(!ohne || !r.allergene.includes(ohne as Rezept['allergene'][number]))
		);
		const name = (a: Rezept, b: Rezept) => a.name.localeCompare(b.name, 'de');
		return liste.sort((a, b) =>
			sortierung === 'neu'
				? b.geaendert.localeCompare(a.geaendert) || name(a, b)
				: sortierung === 'geplant'
					? (verwendet[b.id] ?? 0) - (verwendet[a.id] ?? 0) || name(a, b)
					: name(a, b)
		);
	});
	const sichtbar = $derived(treffer.slice(seite * PRO_SEITE, (seite + 1) * PRO_SEITE));
	// Jeder Filter springt auf Seite 1.
	$effect(() => {
		void [suche, mahlzeit, ernaehrung, ohne, archiv, sortierung];
		seite = 0;
	});
	const gefiltert = $derived(!!(suche.trim() || mahlzeit || ernaehrung || ohne));

	// ---------- Ansehen, bearbeiten, archivieren ----------
	let detailOffen = $state(false);
	let detailId = $state('');
	const detail = $derived(demo.rezepte.find((r) => r.id === detailId) ?? null);
	function zeigen(id: string) {
		detailId = id;
		detailOffen = true;
	}

	let bearbeitenOffen = $state(false);
	let bearbeiten = $state<Rezept | null>(null);
	function neu() {
		bearbeiten = null;
		bearbeitenOffen = true;
	}

	function archivUmschalten(r: Rezept) {
		const u = rezeptArchivieren(r.id, !r.archiviert);
		if (!u) return;
		detailOffen = false;
		melden(r.archiviert ? `„${r.name}“ ist im Archiv.` : `„${r.name}“ ist wieder da.`, {
			rueckgaengig: u
		});
	}

	let loeschenOffen = $state(false);
	function loeschenJa() {
		if (!detail) return;
		const name = detail.name;
		const u = rezeptLoeschen(detail.id);
		if (u) melden(`„${name}“ gelöscht.`, { rueckgaengig: u });
	}

	// ---------- Drucken ----------
	let druck = $state<{ rezept: Rezept; personen: number } | null>(null);
	async function drucken(personen: number) {
		if (!detail) return;
		druck = { rezept: detail, personen };
		detailOffen = false;
		await tick();
		window.print();
	}

	// ---------- Import und Export ----------
	let importOffen = $state(false);
	let vorschauOffen = $state(false);
	let erkannt = $state<(Erkannt & { an: boolean })[]>([]);
	let pruefIndex = $state(-1);
	let pruefOffen = $state(false);

	function nachErkennen(liste: Erkannt[]) {
		erkannt = liste.map((r) => ({ ...r, an: true }));
		vorschauOffen = true;
	}
	function pruefen(i: number) {
		pruefIndex = i;
		vorschauOffen = false;
		pruefOffen = true;
	}
	function geprueft(e: RezeptEntwurf) {
		const alt = erkannt[pruefIndex];
		if (alt) erkannt[pruefIndex] = { ...e, hinweise: [], an: alt.an };
		vorschauOffen = true;
	}
	const gewaehlt = $derived(erkannt.filter((r) => r.an));
	function uebernehmen() {
		const r = rezepteImportieren(gewaehlt);
		if (!r) return;
		melden(r.ids.length === 1 ? 'Rezept übernommen.' : `${r.ids.length} Rezepte übernommen.`, {
			rueckgaengig: r.umkehr
		});
		if (r.ids.length === 1) zeigen(r.ids[0]);
	}
	function exportieren() {
		const datei = rezepteAlsDatei(demo.rezepte.filter((r) => !r.archiviert));
		herunterladen(new Blob([datei], { type: 'application/json' }), 'rezepte.json');
	}

	const ALLERGEN_KURZ = Object.fromEntries(allergene.map((a) => [a.id, a.name]));
	const vegText = (r: Rezept) => (r.vegan ? 'vegan' : r.vegetarisch ? 'vegetarisch' : '');
</script>

<svelte:head><title>Rezepte · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	titel={wortschatz.anmeldungenKueche.name}
	untertitel="Rezepte für alle Lager und Feste: einmal anlegen, überall planen."
>
	{#snippet aktionen()}
		{#if darf}
			<Knopf variante="haupt" onclick={neu}><Icon name="plus" groesse={18} /> Neues Rezept</Knopf>
			<MehrMenue
				bezeichnung="Weitere Aktionen für Rezepte"
				eintraege={[
					{ text: 'Rezepte importieren', aktion: () => (importOffen = true) },
					{ text: 'Sammlung exportieren', aktion: exportieren }
				]}
			/>
		{/if}
	{/snippet}
</SeitenKopf>
<KuecheReiter aktuell="rezepte" />

<div class="filter">
	<label class="suche">
		<Icon name="search" groesse={18} />
		<span class="unsichtbar">Rezepte durchsuchen</span>
		<input type="search" placeholder="Rezept oder Zutat suchen …" bind:value={suche} />
	</label>
	<div class="auswahl">
		<Klappwahl
			aria-label="Mahlzeit"
			wert={mahlzeit}
			icon="utensils"
			an={!!mahlzeit}
			optionen={[
				{ wert: '', text: 'Alle Mahlzeiten' },
				...MAHLZEIT_ARTEN.map((m) => ({ wert: m, text: m }))
			]}
			onwahl={(w) => (mahlzeit = w)}
		/>
		<Klappwahl
			aria-label="Ernährung"
			wert={ernaehrung}
			icon="sparkles"
			an={!!ernaehrung}
			optionen={[
				{ wert: '', text: 'Alles' },
				{ wert: 'vegetarisch', text: 'Vegetarisch' },
				{ wert: 'vegan', text: 'Vegan' }
			]}
			onwahl={(w) => (ernaehrung = w as typeof ernaehrung)}
		/>
		<Klappwahl
			aria-label="Ohne Allergen"
			wert={ohne}
			icon="triangle-alert"
			an={!!ohne}
			listeMinBreite={220}
			optionen={[
				{ wert: '', text: 'Alle Allergene' },
				...allergene.map((a) => ({ wert: a.id, text: `Ohne ${a.name}` }))
			]}
			onwahl={(w) => (ohne = w)}
		/>
		<Klappwahl
			aria-label="Sortierung"
			wert={sortierung}
			icon="arrow-up-down"
			optionen={[
				{ wert: 'name', text: 'A bis Z' },
				{ wert: 'neu', text: 'Zuletzt geändert' },
				{ wert: 'geplant', text: 'Am öftesten geplant' }
			]}
			onwahl={(w) => (sortierung = w as typeof sortierung)}
		/>
	</div>
</div>

<p class="anzahl" aria-live="polite">
	{#if gefiltert}{treffer.length} von {demo.rezepte.filter((r) => !!r.archiviert === archiv)
			.length}{:else}{treffer.length}{/if}
	{archiv ? 'im Archiv' : treffer.length === 1 ? 'Rezept' : 'Rezepte'}
	{#if imArchiv || archiv}
		<button type="button" class="archiv-link" onclick={() => (archiv = !archiv)}
			><Icon name="history" groesse={15} />
			{archiv ? 'Zurück zur Sammlung' : `Archiv (${imArchiv})`}</button
		>
	{/if}
</p>

{#if treffer.length === 0}
	<Leer
		bild="wegweiser"
		titel={gefiltert ? 'Kein Rezept passt' : archiv ? 'Das Archiv ist leer' : 'Noch keine Rezepte'}
		text={gefiltert
			? 'Andere Suche oder weniger Filter probieren.'
			: archiv
				? 'Rezepte, die gerade niemand braucht, kommen hierher.'
				: 'Leg das erste an oder importiere Rezepte aus Text, PDF oder Datei.'}
	/>
{:else}
	<ul class="rezepte">
		{#each sichtbar as r (r.id)}
			{@const n = verwendet[r.id] ?? 0}
			<li>
				<button type="button" class="rezept" onclick={() => zeigen(r.id)}>
					<span class="r-name">{r.name}</span>
					<span class="marken">
						{#if vegText(r)}<span class="chip gut">{vegText(r)}</span>{/if}
						{#each r.mahlzeiten as m (m)}<span class="chip">{m}</span>{/each}
						{#if r.allergene.length}<span
								class="chip"
								title={r.allergene.map((a) => ALLERGEN_KURZ[a] ?? a).join(', ')}
								><span class="unsichtbar">Allergene </span>{r.allergene.join(' ')}</span
							>{/if}
						<span class="leise">{n ? `${n}-mal geplant` : `${r.zutaten.length} Zutaten`}</span>
					</span>
					<Icon name="chevron-right" groesse={18} />
				</button>
			</li>
		{/each}
	</ul>
	{#if treffer.length > PRO_SEITE}
		<Blaettern
			{seite}
			proSeite={PRO_SEITE}
			gesamt={treffer.length}
			was="Rezepte"
			onseite={(s) => (seite = s)}
		/>
	{/if}
{/if}

<RezeptDetail
	bind:offen={detailOffen}
	rezept={detail}
	verwendet={detail ? (verwendet[detail.id] ?? 0) : 0}
	{darf}
	onbearbeiten={() => {
		bearbeiten = detail;
		detailOffen = false;
		bearbeitenOffen = true;
	}}
	onarchiv={() => detail && archivUmschalten(detail)}
	onloeschen={() => {
		detailOffen = false;
		loeschenOffen = true;
	}}
	ondrucken={drucken}
/>

{#if darf}
	<RezeptBearbeiten
		bind:offen={bearbeitenOffen}
		rezept={bearbeiten}
		ongespeichert={(id) => {
			if (!bearbeiten) zeigen(id);
		}}
	/>

	<Bestaetigung
		bind:offen={loeschenOffen}
		titel="Rezept endgültig löschen?"
		gefaehrlich
		bestaetigenText="Löschen"
		onbestaetigen={loeschenJa}
	>
		<p>„{detail?.name}“ ist in keinem Lager geplant und verschwindet aus dem Archiv.</p>
	</Bestaetigung>

	<RezeptImport bind:offen={importOffen} onerkannt={nachErkennen} />

	<Bestaetigung
		bind:offen={vorschauOffen}
		groesse="mittel"
		icon="list-checks"
		titel={erkannt.length === 1 ? 'Erkanntes Rezept' : `${erkannt.length} erkannte Rezepte`}
		erklaerung="Bitte prüfen: Die Erkennung kann sich bei Mengen und Allergenen irren."
		bestaetigenText={gewaehlt.length === 1 ? 'Übernehmen' : `${gewaehlt.length} übernehmen`}
		pruefen={() => gewaehlt.length > 0}
		onbestaetigen={uebernehmen}
	>
		<ul class="vorschau">
			{#each erkannt as r, i (i)}
				{@const doppelt = rezeptMitNamen(r.name)}
				<li class={{ aus: !r.an }}>
					<label class="haken">
						<input type="checkbox" bind:checked={r.an} />
						<span class="unsichtbar">Übernehmen: {r.name}</span>
					</label>
					<span class="v-text">
						<b>{r.name}</b>
						<span class="leise">
							{r.zutaten.length} Zutaten · {r.zubereitung.length} Schritte · Vorlage für {r.portionen}
							{r.portionen === 1 ? 'Person' : 'Personen'}
						</span>
						{#if r.zutaten.length}
							<span class="leise klein"
								>{r.zutaten
									.slice(0, 4)
									.map((z) => `${rezeptMenge(z.menge * r.portionen, z.einheit)} ${z.name}`)
									.join(', ')}{r.zutaten.length > 4 ? ' …' : ''}</span
							>
						{/if}
						<span class="marken">
							{#if doppelt}<span class="chip warn">Gibt es schon</span>{/if}
							{#if r.hinweise.length}<span class="chip warn"
									><Icon name="triangle-alert" groesse={13} />
									{r.hinweise.length}
									{r.hinweise.length === 1 ? 'Hinweis' : 'Hinweise'}</span
								>{/if}
						</span>
					</span>
					<button type="button" class="knopf-klein" onclick={() => pruefen(i)}
						><Icon name="pencil" groesse={15} /> Prüfen</button
					>
				</li>
			{/each}
		</ul>
	</Bestaetigung>

	<RezeptBearbeiten
		bind:offen={pruefOffen}
		rezept={null}
		vorlage={erkannt[pruefIndex]}
		hinweise={erkannt[pruefIndex]?.hinweise ?? []}
		onentwurf={geprueft}
		onschliessen={() => (vorschauOffen = true)}
	/>
{/if}

<DruckStil />
{#if druck}
	{@const r = druck.rezept}
	<div class="druck bogen">
		<h1>{r.name}</h1>
		<p>
			Für {druck.personen} Personen{r.dauer ? ` · etwa ${r.dauer} Minuten` : ''}{r.vegan
				? ' · vegan'
				: r.vegetarisch
					? ' · vegetarisch'
					: ''}{r.allergene.length ? ` · enthält ${r.allergene.join(', ')}` : ''}
		</p>
		<h2>Zutaten</h2>
		<ul>
			{#each r.zutaten as z, i (i)}<li>
					<b>{rezeptMenge(z.menge * druck.personen, z.einheit)}</b>
					{z.name}
				</li>{/each}
		</ul>
		{#if r.zubereitung.length}
			<h2>Zubereitung</h2>
			<ol>
				{#each r.zubereitung as s, i (i)}<li>{s}</li>{/each}
			</ol>
		{/if}
		{#if r.quelle}<p class="quelle">Quelle: {r.quelle}</p>{/if}
	</div>
{/if}

<style>
	.filter {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		padding-bottom: var(--abstand-2);
	}
	.suche {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 48px;
		padding: 0 var(--abstand-4);
		border-radius: var(--radius-pille);
		border: 1px solid var(--farbe-linie);
		background: var(--flaeche);
		color: var(--text-leise);
	}
	.suche:focus-within {
		border-color: var(--akzent);
		outline: 2px solid color-mix(in srgb, var(--akzent) 25%, transparent);
	}
	.suche input {
		flex: 1;
		min-width: 0;
		min-height: 46px;
		border: 0;
		background: transparent;
		font: inherit;
		color: var(--text);
	}
	.suche input:focus {
		outline: none;
	}
	.auswahl {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}
	.anzahl {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
		margin: 0 0 var(--abstand-2);
		color: var(--text-leise);
		font-weight: 700;
	}
	.archiv-link {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		min-height: 40px;
		padding: 0 10px;
		border: 0;
		border-radius: var(--radius-pille);
		background: none;
		color: var(--akzent);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.archiv-link:hover {
		background: color-mix(in srgb, var(--akzent) 8%, transparent);
	}
	.rezepte {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr));
		gap: var(--abstand-2);
	}
	.rezept {
		width: 100%;
		height: 100%;
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		grid-template-rows: auto auto;
		align-items: center;
		gap: 4px var(--abstand-2);
		min-height: 64px;
		padding: 10px 12px 10px 16px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		text-align: left;
		font: inherit;
		cursor: pointer;
	}
	.rezept:hover {
		border-color: var(--akzent);
	}
	.rezept :global(svg) {
		grid-row: 1 / 3;
		grid-column: 2;
		color: var(--text-leise);
	}
	.r-name {
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	.marken {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px;
	}
	.leise {
		color: var(--text-leise);
		font-size: 13px;
	}
	.chip {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 1px 9px;
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--text) 7%, transparent);
		font-size: 12.5px;
		font-weight: 700;
	}
	.chip.gut {
		background: color-mix(in srgb, var(--erfolg) 16%, transparent);
	}
	.chip.warn {
		background: var(--warnung-flaeche);
		color: var(--warnung-dunkel);
	}
	.vorschau {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 6px;
	}
	.vorschau li {
		display: grid;
		grid-template-columns: 44px minmax(0, 1fr) auto;
		align-items: center;
		gap: 6px;
		padding: 8px 8px 8px 0;
		border-bottom: 1px solid var(--farbe-linie);
	}
	.vorschau li.aus .v-text {
		opacity: 0.55;
	}
	.haken {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		cursor: pointer;
	}
	.haken input {
		width: 20px;
		height: 20px;
		accent-color: var(--akzent);
	}
	.v-text {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.klein {
		font-size: 12.5px;
	}
	.knopf-klein {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 40px;
		padding: 0 12px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: 14px;
		font-weight: 700;
		cursor: pointer;
	}
	.knopf-klein:hover {
		border-color: var(--akzent);
	}
	@media (max-width: 479px) {
		.vorschau li {
			grid-template-columns: 44px minmax(0, 1fr);
		}
		.vorschau .knopf-klein {
			grid-column: 2;
			justify-self: start;
		}
	}
	.bogen {
		display: none;
	}
	@media print {
		.bogen {
			display: block !important;
			font-size: 12pt;
		}
		.bogen h1 {
			font-size: 18pt;
			margin: 0 0 2mm;
		}
		.bogen h2 {
			font-size: 13pt;
			margin: 5mm 0 2mm;
		}
		.bogen ul,
		.bogen ol {
			display: block !important;
			margin: 0;
			padding-left: 6mm;
		}
		.bogen ul {
			columns: 2;
			column-gap: 8mm;
		}
		.bogen li {
			display: list-item !important;
			break-inside: avoid;
			padding: 0.8mm 0;
		}
		.quelle {
			margin-top: 6mm;
			font-size: 9pt;
		}
	}
</style>
