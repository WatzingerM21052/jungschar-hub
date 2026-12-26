<!--
	Neuer Elternbrief (Block F1): Vorlage, Aktion und Empfänger in einem
	Dialog. Die Vorlage bestimmt, ob eine Aktion dazugehört (Lagerbrief: nur
	Lager, Einladung: jede Aktion, Jahresbrief: keine, Einladung zum
	Elternabend: ein geplanter Elternabend, Block F2). Danach öffnet der
	Editor mit einem fertigen Entwurf.
-->
<script lang="ts">
	import { asset } from '$app/paths';
	import Bestaetigung from '../Bestaetigung.svelte';
	import GruppenPunkt from '../GruppenPunkt.svelte';
	import Icon from '../Icon.svelte';
	import Klappwahl from '../Klappwahl.svelte';
	import { alleAktionen } from '../../demo/aktionenJetzt.svelte';
	import { briefAnlegen, briefGruppenErlaubt } from '../../demo/elternbriefeAktionen.svelte';
	import {
		abendDarfSchreiben,
		abendeSichtbar,
		einladungAnlegen
	} from '../../demo/elternabendAktionen.svelte';
	import { abendVorbei, abendWann } from '../../elternbriefe/elternabend';
	import { tagSchluessel } from '../../kalender';
	import { demo, demoJetzt } from '../../demo/zustand.svelte';
	import {
		VORLAGEN,
		VORLAGEN_REIHENFOLGE,
		type Bezug,
		type BriefVorlageId
	} from '../../elternbriefe/modell';
	import { istVerwaltung } from '../../verwaltung/rechte';

	let {
		offen = $bindable(false),
		vorlage: vorlageStart = 'lager',
		aktionId: aktionStart = '',
		onangelegt
	}: {
		offen?: boolean;
		vorlage?: BriefVorlageId;
		/** Vorbelegt, z. B. vom Knopf an einer Aktion. */
		aktionId?: string;
		onangelegt: (id: string) => void;
	} = $props();

	const erlaubt = $derived(briefGruppenErlaubt());
	const verwaltung = $derived.by(() => {
		const p = demo.personen.find((x) => x.id === demo.ichId);
		return !!p && istVerwaltung(p);
	});
	const gruppenListe = $derived(demo.gruppen.filter((g) => erlaubt.includes(g.id)));

	let vorlage = $state<BriefVorlageId>('lager');
	let aktionId = $state('');
	let abendId = $state('');
	let alle = $state(false);
	let gruppen = $state<string[]>([]);
	let fehler = $state('');

	// Beim Öffnen neu belegen: Vorlage und Aktion aus den Props, eigene Gruppen.
	let warOffen = false;
	$effect(() => {
		if (offen && !warOffen) {
			vorlage = vorlageStart;
			aktionId = aktionStart;
			alle = false;
			gruppen = erlaubt.length === 1 || !verwaltung ? [...erlaubt] : [];
			fehler = '';
			passend();
		}
		warOffen = offen;
	});

	const info = $derived(VORLAGEN[vorlage]);
	const fuerAbend = $derived(info.bezug === 'elternabend');
	/** Kommende Elternabende, die die Leitung planen darf. */
	const abende = $derived(
		abendeSichtbar().filter(
			(a) => abendDarfSchreiben(a) && !abendVorbei(a, tagSchluessel(demoJetzt()))
		)
	);
	const moegliche = $derived(
		info.bezug === 'keiner'
			? []
			: alleAktionen().filter((a) => info.bezug !== 'lager' || a.art === 'lager')
	);
	/** Passt die gewählte Aktion nicht zur Vorlage, die erste passende nehmen. */
	function passend() {
		const b = VORLAGEN[vorlage].bezug;
		if (b === 'elternabend') {
			aktionId = '';
			if (!abende.some((a) => a.id === abendId)) abendId = abende[0]?.id ?? '';
			return;
		}
		const liste =
			b === 'keiner' ? [] : alleAktionen().filter((a) => b !== 'lager' || a.art === 'lager');
		if (b === 'keiner') aktionId = '';
		else if (!liste.some((a) => a.id === aktionId))
			aktionId = b === 'beliebig' ? '' : (liste[0]?.id ?? '');
	}
	function waehle(v: BriefVorlageId) {
		vorlage = v;
		passend();
		fehler = '';
	}
	function umschalten(id: string) {
		alle = false;
		gruppen = gruppen.includes(id) ? gruppen.filter((g) => g !== id) : [...gruppen, id];
		fehler = '';
	}

	function pruefen(): boolean {
		if (fuerAbend) {
			if (abendId) return true;
			fehler = 'Plant zuerst einen Elternabend unter „Elternabende“.';
			return false;
		}
		if (!alle && gruppen.length === 0) {
			fehler = 'Bitte mindestens eine Gruppe wählen.';
			return false;
		}
		if ((info.bezug === 'lager' || info.bezug === 'aktion') && !aktionId) {
			fehler =
				info.bezug === 'lager'
					? 'Für den Lagerbrief gibt es noch kein Lager.'
					: 'Bitte eine Aktion wählen.';
			return false;
		}
		return true;
	}
	function anlegen() {
		if (fuerAbend) {
			// Die Einladung gehört zum Abend: Gruppen von dort, eine bestehende wird geöffnet.
			const id = einladungAnlegen(abendId);
			if (id) onangelegt(id);
			return;
		}
		const bezug: Bezug = aktionId ? { art: 'aktion', id: aktionId } : { art: 'keiner' };
		const reihenfolge = demo.gruppen.map((g) => g.id).filter((id) => gruppen.includes(id));
		const id = briefAnlegen(vorlage, bezug, alle ? 'alle' : reihenfolge);
		if (id) onangelegt(id);
	}
</script>

<Bestaetigung
	bind:offen
	groesse="gross"
	icon="mail"
	titel="Neuer Elternbrief"
	erklaerung="Vorlage wählen, die Empfänger festlegen. Den Text passt ihr danach an."
	bestaetigenText="Entwurf anlegen"
	{pruefen}
	onbestaetigen={anlegen}
>
	<fieldset class="vorlagen">
		<legend>Vorlage</legend>
		<div class="raster">
			{#each VORLAGEN_REIHENFOLGE as v (v)}
				<label class="vorlage" class:gewaehlt={vorlage === v}>
					<input
						type="radio"
						name="vorlage"
						value={v}
						checked={vorlage === v}
						onchange={() => waehle(v)}
					/>
					<img src={asset(`bilder/briefe/${v}.svg`)} alt="" width="320" height="200" />
					<span class="v-name">{VORLAGEN[v].name}</span>
					<span class="v-zweck">{VORLAGEN[v].zweck}</span>
				</label>
			{/each}
		</div>
	</fieldset>

	<div class="zweispaltig">
		{#if fuerAbend}
			<div class="block">
				<span class="titel" id="neu-abend">Elternabend</span>
				{#if abende.length}
					<Klappwahl
						art="feld"
						aria-label="Elternabend"
						wert={abendId}
						icon="users"
						listeMinBreite={260}
						optionen={abende.map((a) => ({ wert: a.id, text: a.titel }))}
						onwahl={(w) => {
							abendId = w;
							fehler = '';
						}}
					/>
					{@const gewaehlt = abende.find((a) => a.id === abendId)}
					<p class="hilfe">
						{gewaehlt ? `${abendWann(gewaehlt)}. ` : ''}Termin, Ort und Tagesordnung kommen von
						dort, die Einladung geht an dieselben Gruppen.
					</p>
				{:else}
					<p class="hilfe">
						Noch kein Elternabend geplant. Unter „Elternabende“ plant ihr Termin und Tagesordnung,
						dann schreibt ihr dort die Einladung.
					</p>
				{/if}
			</div>
		{:else if info.bezug !== 'keiner'}
			<div class="block">
				<span class="titel" id="neu-aktion">{info.bezug === 'lager' ? 'Lager' : 'Aktion'}</span>
				{#if moegliche.length}
					<Klappwahl
						art="feld"
						aria-label={info.bezug === 'lager' ? 'Lager' : 'Aktion'}
						wert={aktionId}
						icon={info.bezug === 'lager' ? 'aktionen' : 'calendar-days'}
						listeMinBreite={260}
						optionen={[
							...(info.bezug === 'beliebig' ? [{ wert: '', text: 'Ohne Aktion' }] : []),
							...moegliche.map((a) => ({ wert: a.id, text: a.titel }))
						]}
						onwahl={(w) => {
							aktionId = w;
							fehler = '';
						}}
					/>
					<p class="hilfe">Datum, Ort und Kosten kommen von dort in den Brief.</p>
				{:else}
					<p class="hilfe">Noch kein Lager angelegt. Den Brief könnt ihr trotzdem schreiben.</p>
				{/if}
			</div>
		{/if}

		{#if !fuerAbend}<fieldset class="block">
				<legend class="titel">An die Eltern der</legend>
				<div class="gruppen">
					{#if verwaltung}
						<button
							type="button"
							class="chip"
							aria-pressed={alle}
							onclick={() => {
								alle = !alle;
								gruppen = [];
								fehler = '';
							}}><Icon name="users" groesse={16} /> Alle Gruppen</button
						>
					{/if}
					{#each gruppenListe as g (g.id)}
						<button
							type="button"
							class="chip"
							aria-pressed={!alle && gruppen.includes(g.id)}
							onclick={() => umschalten(g.id)}
							><GruppenPunkt gruppe={g.id} groesse={8} /> {g.name}</button
						>
					{/each}
				</div>
			</fieldset>{/if}
	</div>

	{#if fehler}
		<p class="fehler" role="alert"><Icon name="circle-alert" groesse={16} /> {fehler}</p>
	{/if}
</Bestaetigung>

<style>
	fieldset {
		margin: 0;
		padding: 0;
		border: 0;
		min-width: 0;
	}
	legend,
	.titel {
		display: block;
		margin-bottom: 0.5rem;
		padding: 0;
		font-size: 0.8rem;
		font-weight: 700;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.raster {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
		gap: 0.6rem;
	}
	.vorlage {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		padding: 0.4rem 0.4rem 0.6rem;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		cursor: pointer;
		transition:
			border-color 0.15s,
			box-shadow 0.15s;
	}
	.vorlage:hover {
		border-color: color-mix(in srgb, var(--akzent) 45%, var(--farbe-linie));
	}
	.vorlage.gewaehlt {
		border-color: var(--akzent);
		box-shadow: 0 0 0 1px var(--akzent);
	}
	.vorlage:has(input:focus-visible) {
		outline: 2px solid var(--akzent);
		outline-offset: 2px;
	}
	.vorlage input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}
	.vorlage img {
		width: 100%;
		height: auto;
		aspect-ratio: 16 / 10;
		margin-bottom: 0.3rem;
		border-radius: calc(var(--radius-mittel) - 4px);
		object-fit: cover;
	}
	.v-name {
		padding-inline: 0.2rem;
		font-weight: 700;
		font-size: 0.92rem;
		line-height: 1.25;
	}
	.v-zweck {
		padding-inline: 0.2rem;
		font-size: 0.78rem;
		line-height: 1.35;
		color: var(--text-leise);
	}
	.zweispaltig {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
		gap: 1.2rem 1.6rem;
		margin-top: 1.4rem;
	}
	.gruppen {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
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
	.hilfe {
		margin: 0.4rem 0 0;
		font-size: 0.82rem;
		color: var(--text-leise);
	}
	.fehler {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		margin: 1rem 0 0;
		color: var(--warnung);
		font-weight: 700;
		font-size: 0.9rem;
	}
	@media (prefers-reduced-motion: reduce) {
		.chip,
		.vorlage {
			transition: none;
		}
	}
</style>
