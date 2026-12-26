<script lang="ts">
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import AbendDialog from '#lib/components/elternabend/AbendDialog.svelte';
	import AbendListe from '#lib/components/elternabend/AbendListe.svelte';
	import { asset, resolve } from '$app/paths';
	import { listeMerken } from '#lib/listeMerken.ts';
	import { flip } from 'svelte/animate';
	import { fade } from 'svelte/transition';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import BriefBlatt from '#lib/components/briefe/BriefBlatt.svelte';
	import BriefZeile from '#lib/components/briefe/BriefZeile.svelte';
	import NeuerBriefDialog from '#lib/components/briefe/NeuerBriefDialog.svelte';
	import {
		alleBriefe,
		briefArchiv,
		briefDarfSchreiben,
		briefGruppenErlaubt,
		briefKontext,
		briefLoeschen,
		briefTitel,
		briefWiederherstellen,
		briefeDarfAnlegen,
		empfaengerGruppen,
		vorlagenHier,
		type BriefArchivZeile
	} from '#lib/demo/elternbriefeAktionen.svelte.ts';
	import { briefEmpfaengerText } from '#lib/demo/neuigkeitenJetzt.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { VORLAGEN, type BriefVorlageId, type Elternbrief } from '#lib/elternbriefe/modell.ts';
	import { briefWerte, fuellenText } from '#lib/elternbriefe/platzhalter.ts';
	import { postErreichbar } from '#lib/echt/post.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		briefAlsEntwurf,
		briefStand,
		ganzerBrief,
		verschickteAufraeumen
	} from '#lib/post/briefe.svelte.ts';
	import type { BriefKontext } from '#lib/elternbriefe/platzhalter.ts';

	/*
	 * Elternbriefe (Block F1, 19.12.2026): alle Briefe der eigenen Gruppen,
	 * Entwürfe zuerst im Blick, verschickte mit Lesestand. Zurückgezogene
	 * bleiben hier als Archiv (nur ansehen oder als neuen Entwurf übernehmen).
	 * Der zweite Reiter zeigt die Vorlagen als Karten, ein Klick legt los.
	 * Der dritte (Block F2) plant Elternabende; `?ansicht=elternabende` öffnet ihn.
	 */
	const still =
		typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	const DAUER = still ? 0 : 200;

	const darfAnlegen = $derived(briefeDarfAnlegen());
	const eigene = $derived(briefGruppenErlaubt());

	let ansicht = $state<'briefe' | 'vorlagen' | 'elternabende'>('briefe');
	onMount(() => {
		const adresse = new URLSearchParams(location.search);
		if (adresse.get('ansicht') === 'elternabende') ansicht = 'elternabende';
		// Aus der Suche im Leitungsraum: gleich anlegen.
		if (adresse.has('neu') && darfAnlegen) {
			if (ansicht === 'elternabende') abendOffen = true;
			else neu();
		}
	});
	let abendOffen = $state(false);
	const zumAbend = (id: string) => goto(resolve('/leitung/elternabend/[id]', { id }));
	let filter = $state<'alle' | 'entwurf' | 'verschickt' | 'zurueckgezogen'>('alle');
	let suche = $state('');
	listeMerken(
		() => ({ ansicht, filter, suche }),
		(s) => ({ ansicht, filter, suche } = s)
	);

	/** Briefe, die die Leitung hier sieht: eigene Entwürfe und alles an ihre Gruppen. */
	const sichtbar = $derived(
		alleBriefe().filter(
			(b) => b.vonId === demo.ichId || empfaengerGruppen(b).some((g) => eigene.includes(g))
		)
	);
	const archiv = $derived(briefArchiv());
	const zeitVon = (b: Elternbrief) => b.verschickt?.zeit ?? b.erstellt;
	const titel = $derived(Object.fromEntries(sichtbar.map((b) => [b.id, briefTitel(b)])));
	const titelArchiv = (b: Elternbrief) => fuellenText(b.titel, briefWerte(b, briefKontext(b)));

	const entwuerfe = $derived(sichtbar.filter((b) => !b.verschickt));
	const verschickt = $derived(sichtbar.filter((b) => b.verschickt));
	const passt = (t: string) => {
		const s = suche.trim().toLowerCase();
		return !s || t.toLowerCase().includes(s);
	};
	const liste = $derived(
		(filter === 'entwurf' ? entwuerfe : filter === 'verschickt' ? verschickt : sichtbar)
			.filter((b) => passt(titel[b.id] ?? b.titel))
			// Entwürfe zuerst, dann nach Zeit, neueste oben.
			.sort(
				(a, b) =>
					Number(!!a.verschickt) - Number(!!b.verschickt) || zeitVon(b).localeCompare(zeitVon(a))
			)
	);
	const archivListe = $derived(
		filter === 'alle' || filter === 'zurueckgezogen'
			? archiv.filter((z) => passt(titelArchiv(z.brief)))
			: []
	);

	const kurz = new Intl.DateTimeFormat('de-AT', { day: 'numeric', month: 'short' });
	const datum = (iso: string) => kurz.format(new Date(iso));
	const gruppenVon = (b: Elternbrief) => empfaengerGruppen(b);
	const zeigen = (id: string) => goto(resolve('/leitung/elternbriefe/[id]', { id }));

	async function kopieren(b: Elternbrief) {
		const id = await briefAlsEntwurf(b);
		if (id) void zeigen(id);
	}
	$effect(verschickteAufraeumen);

	function menue(b: Elternbrief) {
		const eintraege: {
			text: string;
			icon: 'pencil' | 'copy' | 'trash' | 'mail-open';
			aktion: () => void;
			gefahr?: boolean;
		}[] = [
			{
				text: b.verschickt ? 'Ansehen' : 'Bearbeiten',
				icon: b.verschickt ? 'mail-open' : 'pencil',
				aktion: () => zeigen(b.id)
			}
		];
		if (darfAnlegen)
			eintraege.push({
				text: 'Als neuen Entwurf kopieren',
				icon: 'copy',
				aktion: () => void kopieren(b)
			});
		if (!b.verschickt && briefDarfSchreiben(b))
			eintraege.push({
				text: 'Entwurf löschen',
				icon: 'trash',
				gefahr: true,
				aktion: () => {
					const name = titel[b.id];
					const stand = briefLoeschen(b.id);
					if (stand)
						melden(`Entwurf „${name}“ gelöscht.`, {
							rueckgaengig: () => void briefWiederherstellen(stand)
						});
				}
			});
		return eintraege;
	}

	// ---------- Neuer Brief ----------
	let neuOffen = $state(false);
	let neuVorlage = $state<BriefVorlageId>('lager');
	function neu(v: BriefVorlageId = 'lager') {
		neuVorlage = v;
		neuOffen = true;
	}

	// ---------- Zurückgezogene ansehen ----------
	let ansehenOffen = $state(false);
	let ansehen = $state.raw<(BriefArchivZeile & { kontext: BriefKontext }) | null>(null);
	async function zurueckgezogenZeigen(z: BriefArchivZeile) {
		const ganz = await ganzerBrief(z.brief);
		if (!ganz) return;
		ansehen = { ...z, ...ganz };
		ansehenOffen = true;
	}
	const leerText = $derived(
		suche.trim()
			? 'Kein Brief passt zur Suche.'
			: filter === 'entwurf'
				? 'Gerade liegt kein Entwurf herum.'
				: filter === 'verschickt'
					? 'Noch kein Brief verschickt.'
					: filter === 'zurueckgezogen'
						? 'Kein Brief wurde zurückgezogen.'
						: 'Noch keine Elternbriefe.'
	);
</script>

<svelte:head><title>Elternbriefe · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	titel="Elternbriefe"
	untertitel="Briefe an die Eltern: in der App zum Lesen, auf Papier zum Mitgeben."
>
	{#snippet aktionen()}
		{#if darfAnlegen && ansicht === 'elternabende'}
			<Knopf variante="haupt" onclick={() => (abendOffen = true)}
				><Icon name="plus" groesse={18} /> Elternabend planen</Knopf
			>
		{:else if darfAnlegen}
			<Knopf variante="haupt" onclick={() => neu()}
				><Icon name="plus" groesse={18} /> Neuer Brief</Knopf
			>
		{/if}
	{/snippet}
</SeitenKopf>

<div class="kopfzeile">
	<Umschalter
		bezeichnung="Ansicht"
		bind:wert={ansicht}
		optionen={[
			{ id: 'briefe', label: 'Briefe' },
			{ id: 'elternabende', label: 'Elternabende' },
			{ id: 'vorlagen', label: 'Vorlagen' }
		]}
	/>
</div>

{#if ansicht === 'elternabende'}
	<AbendListe darfPlanen={darfAnlegen} onplanen={() => (abendOffen = true)} />
{:else if ansicht === 'briefe'}
	<div class="filter">
		<div class="chips" role="group" aria-label="Stand">
			{#each [['alle', 'Alle', sichtbar.length + archiv.length], ['entwurf', 'Entwürfe', entwuerfe.length], ['verschickt', 'Verschickt', verschickt.length], ['zurueckgezogen', 'Zurückgezogen', archiv.length]] as const as [id, text, zahl] (id)}
				{#if id !== 'zurueckgezogen' || zahl > 0}
					<button
						type="button"
						class="chip"
						aria-pressed={filter === id}
						onclick={() => (filter = filter === id && id !== 'alle' ? 'alle' : id)}
						>{text} <span class="zahl">{zahl}</span></button
					>
				{/if}
			{/each}
		</div>
		<label class="suche">
			<Icon name="search" groesse={18} />
			<span class="unsichtbar">Briefe durchsuchen</span>
			<input type="search" placeholder="Betreff suchen …" bind:value={suche} />
		</label>
	</div>

	{#if !darfAnlegen}
		<p class="hinweis">
			<Icon name="circle-info" groesse={16} /> Ihr seht die Briefe eurer Gruppen. Schreiben dürfen Leitungen
			mit dem Werkzeug „Planen“.
		</p>
	{/if}

	{#if !postErreichbar()}
		<p class="hinweis" role="status">
			<Icon name="circle-info" groesse={16} /> Verschickte Briefe sind gerade nicht erreichbar. Hier stehen
			nur Entwürfe.
		</p>
	{/if}
	{#if liste.length === 0 && archivListe.length === 0}
		<div class="leer">
			<img src={asset('bilder/briefe/leer.svg')} alt="" width="320" height="200" />
			<p class="leer-titel">{leerText}</p>
			{#if darfAnlegen && !suche.trim() && filter !== 'zurueckgezogen'}
				<p class="leer-text">Mit einer Vorlage ist der erste Brief in ein paar Minuten fertig.</p>
				<Knopf variante="neben" onclick={() => (ansicht = 'vorlagen')}
					><Icon name="file-text" groesse={18} /> Vorlagen ansehen</Knopf
				>
			{/if}
		</div>
	{:else}
		<ul class="briefe">
			{#each liste as b (b.id)}
				<li animate:flip={{ duration: DAUER }} in:fade={{ duration: DAUER }}>
					<BriefZeile
						brief={b}
						titel={titel[b.id] ?? b.titel}
						empfaenger={briefEmpfaengerText(b)}
						gruppen={gruppenVon(b)}
						stand={b.verschickt ? 'verschickt' : 'entwurf'}
						zeile={b.verschickt
							? `verschickt von ${b.verschickt.von} am ${datum(b.verschickt.zeit)}`
							: `angelegt von ${b.von} am ${datum(b.erstellt)}`}
						lesestand={b.verschickt ? briefStand(b) : undefined}
						href={resolve('/leitung/elternbriefe/[id]', { id: b.id })}
						aktionen={menue(b)}
					/>
				</li>
			{/each}
		</ul>
		{#if archivListe.length}
			<h2 class="abschnitt"><Icon name="history" groesse={18} /> Zurückgezogen</h2>
			<ul class="briefe">
				{#each archivListe as z (z.brief.id + z.am)}
					<li>
						<BriefZeile
							brief={z.brief}
							titel={titelArchiv(z.brief)}
							empfaenger={briefEmpfaengerText(z.brief)}
							gruppen={gruppenVon(z.brief)}
							stand="zurueckgezogen"
							zeile="zurückgezogen von {z.von} am {datum(z.am)}"
							onoeffnen={() => void zurueckgezogenZeigen(z)}
							aktionen={darfAnlegen
								? [
										{
											text: 'Als neuen Entwurf übernehmen',
											icon: 'copy',
											aktion: () => void kopieren(z.brief)
										}
									]
								: []}
						/>
					</li>
				{/each}
			</ul>
		{/if}
	{/if}
{:else}
	<p class="vorlagen-intro">
		Jede Vorlage ist ein fertiger, freundlicher Brief. Datum, Ort, Kosten und Packliste kommen von
		der Aktion, den Rest passt ihr an.
	</p>
	<ul class="vorlagen">
		{#each vorlagenHier() as v (v)}
			<li>
				<article class="vorlage">
					<img src={asset(`bilder/briefe/${v}.svg`)} alt="" width="320" height="200" />
					<div class="v-text">
						<h2><Icon name={VORLAGEN[v].icon} groesse={18} /> {VORLAGEN[v].name}</h2>
						<p>{VORLAGEN[v].zweck}</p>
						<p class="v-bezug">
							{VORLAGEN[v].bezug === 'lager'
								? 'Für das Lager'
								: VORLAGEN[v].bezug === 'aktion'
									? 'Zu einer Aktion'
									: VORLAGEN[v].bezug === 'beliebig'
										? 'Mit oder ohne Aktion'
										: VORLAGEN[v].bezug === 'elternabend'
											? 'Zu einem Elternabend'
											: 'Ohne Aktion'}
						</p>
					</div>
					{#if darfAnlegen}
						<button type="button" class="v-los" onclick={() => neu(v)}>
							<span class="unsichtbar">{VORLAGEN[v].name}: </span>Brief schreiben
						</button>
					{/if}
				</article>
			</li>
		{/each}
	</ul>
{/if}

{#if darfAnlegen}
	<AbendDialog bind:offen={abendOffen} onfertig={(id) => zumAbend(id)} />
	<NeuerBriefDialog bind:offen={neuOffen} vorlage={neuVorlage} onangelegt={(id) => zeigen(id)} />
{/if}

{#if ansehen}
	<Bestaetigung
		bind:offen={ansehenOffen}
		groesse="gross"
		icon="history"
		titel="Zurückgezogener Brief"
		erklaerung="Zurückgezogen von {ansehen.von} am {datum(
			ansehen.am
		)}. Familien sehen ihn nicht mehr."
		abbrechen={false}
		bestaetigenText="Schließen"
		onbestaetigen={() => {}}
	>
		<BriefBlatt brief={ansehen.brief} kontext={ansehen.kontext} modus="lesen" />
	</Bestaetigung>
{/if}

<style>
	.kopfzeile {
		margin-bottom: var(--abstand-4);
	}
	.filter {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-3);
		margin-bottom: var(--abstand-4);
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.chip {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 36px;
		padding: 0 13px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: var(--text-mittel);
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.18s ease,
			border-color 0.18s ease,
			color 0.18s ease;
	}
	.chip:hover {
		border-color: var(--akzent);
	}
	.chip[aria-pressed='true'] {
		border-color: var(--akzent);
		background: var(--akzent);
		color: var(--akzent-text);
	}
	.chip .zahl {
		font-size: var(--text-etikett);
		opacity: 0.75;
	}
	.chip[aria-pressed='true'] .zahl {
		opacity: 1;
	}
	.suche {
		display: flex;
		align-items: center;
		gap: 8px;
		flex: 0 1 300px;
		min-height: 40px;
		padding: 0 12px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text-leise);
	}
	@media (max-width: 639px) {
		.suche {
			flex: 1 1 100%;
		}
	}
	.suche:focus-within {
		border-color: var(--akzent);
		outline: 2px solid color-mix(in srgb, var(--akzent) 30%, transparent);
	}
	.suche input {
		flex: 1;
		min-width: 0;
		border: 0;
		background: none;
		color: var(--text);
		font: inherit;
		outline: none;
	}
	.hinweis {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 0 0 var(--abstand-4);
		padding: 10px 14px;
		border-radius: var(--radius-mittel);
		background: var(--flaeche-zart);
		color: var(--text-leise);
		font-size: 0.9rem;
	}
	.briefe {
		display: flex;
		flex-direction: column;
		gap: 10px;
		margin: 0 0 var(--abstand-5);
		padding: 0;
		list-style: none;
	}
	.abschnitt {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: var(--abstand-5) 0 var(--abstand-3);
		font-size: 1rem;
		color: var(--text-leise);
	}
	.leer {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
		padding: var(--abstand-5) var(--abstand-4) var(--abstand-6);
		text-align: center;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
	}
	.leer img {
		width: min(320px, 80%);
		height: auto;
		margin-bottom: 8px;
		border-radius: var(--radius-mittel);
	}
	.leer-titel {
		margin: 0;
		font-weight: 700;
		font-size: 1.05rem;
	}
	.leer-text {
		margin: 0 0 10px;
		color: var(--text-leise);
	}

	.vorlagen-intro {
		max-width: 62ch;
		margin: 0 0 var(--abstand-4);
		color: var(--text-leise);
	}
	.vorlagen {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
		gap: 14px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.vorlage {
		position: relative;
		display: flex;
		flex-direction: column;
		height: 100%;
		overflow: hidden;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		transition:
			border-color 0.15s,
			box-shadow 0.15s;
	}
	.vorlage:hover,
	.vorlage:has(.v-los:focus-visible) {
		border-color: color-mix(in srgb, var(--akzent) 40%, var(--farbe-linie));
		box-shadow: var(--schatten-schwebend, 0 4px 14px rgb(0 0 0 / 0.08));
	}
	.vorlage img {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 16 / 10;
	}
	.v-text {
		display: flex;
		flex-direction: column;
		gap: 4px;
		flex: 1;
		padding: 12px 14px 14px;
	}
	.v-text h2 {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 0;
		font-size: 1.02rem;
	}
	.v-text h2 :global(svg) {
		color: var(--akzent);
	}
	.v-text p {
		margin: 0;
		font-size: 0.9rem;
		color: var(--text-leise);
	}
	.v-text .v-bezug {
		margin-top: auto;
		padding-top: 8px;
		font-size: 0.78rem;
		font-weight: 700;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}
	/* Die ganze Karte ist der Knopf; sichtbar nur als Hover-Fläche. */
	.v-los {
		position: absolute;
		inset: 0;
		border: 0;
		background: transparent;
		color: transparent;
		font: inherit;
		cursor: pointer;
	}
	.v-los:focus-visible {
		outline: 2px solid var(--akzent);
		outline-offset: -2px;
		border-radius: inherit;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	@media (prefers-reduced-motion: reduce) {
		.chip,
		.vorlage {
			transition: none;
		}
	}
</style>
