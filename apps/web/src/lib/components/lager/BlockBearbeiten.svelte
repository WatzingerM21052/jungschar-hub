<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import {
		DUNKEL_AB,
		ablaufAm,
		blockName,
		istZeit,
		lagerPruefen,
		minutenVon,
		wochentag,
		zeitfenster,
		type BlockId,
		type LagerBlock,
		type LagerPunkt
	} from '#lib/demo/lagerplan.ts';
	import {
		lagerBlockSetzen,
		lagerLeitung,
		lagerRahmen,
		lagerSammlung,
		werName
	} from '#lib/demo/lagerplanAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import PunktWahl from './PunktWahl.svelte';

	/*
	 * Einen Block des Lagerprogramms bearbeiten (Block E1): Reiter „Programm“
	 * und „Plan B bei Regen“, darunter „Wer übernimmt?“. Die Hinweise kommen
	 * live aus derselben Prüfung wie auf der Seite. Gespeichert wird erst mit
	 * „Speichern“, danach mit Rückgängig.
	 */
	let {
		offen = $bindable(false),
		aktionId,
		tag,
		block
	}: { offen?: boolean; aktionId: string; tag: number; block: BlockId } = $props();

	const uid = $props.id();
	const plan = $derived(demo.lagerplaene[aktionId]);
	const lagerTag = $derived(plan?.tage[tag]);
	const ablauf = $derived(plan && lagerTag ? ablaufAm(plan, lagerTag) : null);
	const blockText = $derived(ablauf ? blockName(ablauf, block) : '');
	const fenster = $derived(ablauf ? zeitfenster(ablauf, block) : null);
	const dunkel = $derived(
		!!fenster && istZeit(fenster.bis) && minutenVon(fenster.bis) >= minutenVon(DUNKEL_AB)
	);

	let reiter = $state<'punkt' | 'planB'>('punkt');
	let punkt = $state<LagerPunkt | undefined>();
	let planB = $state<LagerPunkt | undefined>();
	let wer = $state<string[]>([]);
	let werSuche = $state('');
	/* Bei jedem Öffnen frisch aus dem Plan (nicht aus einer Liste, die am offenen Dialog hängt). */
	let warOffen = false;
	/* Zählt die Öffnungen: der Inhalt startet jedes Mal neu (Entwürfe in PunktWahl). */
	let oeffnung = $state(0);
	$effect.pre(() => {
		if (offen && !warOffen) {
			oeffnung++;
			const b = demo.lagerplaene[aktionId]?.tage[tag]?.bloecke[block];
			const kopie = (x: unknown) => (x ? JSON.parse(JSON.stringify(x)) : undefined);
			punkt = kopie(b?.punkt);
			planB = kopie(b?.planB);
			wer = [...(b?.wer ?? [])];
			reiter = 'punkt';
			werSuche = '';
		}
		warOffen = offen;
	});

	const entwurf = $derived<LagerBlock>({
		...(punkt ? { punkt } : {}),
		...(planB ? { planB } : {}),
		wer
	});
	const hinweise = $derived.by(() => {
		if (!plan || !lagerTag) return [];
		const tage = plan.tage.map((t, i) =>
			i === tag ? { ...t, bloecke: { ...t.bloecke, [block]: entwurf } } : t
		);
		return lagerPruefen({ ...plan, tage }, lagerRahmen(aktionId), lagerSammlung()).filter(
			(h) => h.tag === tag && h.block === block
		);
	});

	const leitung = $derived(lagerLeitung());
	// Veraltete IDs (Person nicht mehr im Team) bleiben sichtbar, damit man sie abwählen kann.
	const werListe = $derived([
		...leitung,
		...wer
			.filter((id) => !leitung.some((p) => p.id === id))
			.map((id) => ({ id, name: werName(id) }))
	]);
	const werGefiltert = $derived(
		werListe.length > 10 && werSuche.trim()
			? werListe.filter(
					(p) =>
						wer.includes(p.id) ||
						p.name.toLocaleLowerCase('de').includes(werSuche.trim().toLocaleLowerCase('de'))
				)
			: werListe
	);
	function werUmschalten(id: string) {
		wer = wer.includes(id) ? wer.filter((x) => x !== id) : [...wer, id];
	}

	function speichern() {
		const umkehr = lagerBlockSetzen(aktionId, tag, block, entwurf);
		if (!umkehr) return;
		const t = demo.lagerplaene[aktionId]?.tage[tag];
		melden(`${t ? wochentag(t.datum) : ''} ${blockText} gespeichert.`, { rueckgaengig: umkehr });
	}
</script>

<Bestaetigung
	bind:offen
	groesse="mittel"
	icon="calendar-clock"
	titel="{lagerTag ? wochentag(lagerTag.datum) : ''} · {blockText}"
	erklaerung={fenster
		? `${fenster.von}–${fenster.bis} Uhr, ${fenster.minuten} Min bis zum nächsten Fixpunkt.`
		: undefined}
	bestaetigenText="Speichern"
	rueckmeldung="speichern"
	onbestaetigen={speichern}
>
	<div class="block-form">
		<Umschalter
			bezeichnung="Was bearbeiten"
			bind:wert={reiter}
			optionen={[
				{ id: 'punkt', label: 'Programm' },
				{ id: 'planB', label: 'Plan B bei Regen' }
			]}
		/>

		{#key oeffnung}{#if fenster}
				{#if reiter === 'punkt'}
					<PunktWahl
						bind:punkt
						name="Programm"
						sammlung={lagerSammlung()}
						rahmen={lagerRahmen(aktionId)}
						{dunkel}
						fenster={fenster.minuten}
						hinweise={hinweise.filter((h) => !h.planB && h.art !== 'wer' && h.art !== 'planB')}
					/>
				{:else if punkt}
					<PunktWahl
						bind:punkt={planB}
						name="Plan B"
						sammlung={lagerSammlung()}
						rahmen={lagerRahmen(aktionId)}
						{dunkel}
						fenster={fenster.minuten}
						hinweise={hinweise.filter((h) => h.planB || h.art === 'planB')}
						nurDrinnen
					/>
				{:else}
					<p class="leise">Erst ein Programm wählen, dann den Plan B dazu.</p>
				{/if}
			{/if}{/key}

		<fieldset class="wer">
			<legend>Wer übernimmt?</legend>
			{#if werListe.length > 10}
				<input
					class="wer-suche"
					type="search"
					placeholder="Name suchen …"
					aria-label="Leitung suchen"
					bind:value={werSuche}
				/>
			{/if}
			<div class="chips">
				{#each werGefiltert as p (p.id)}
					<label class={['chip', { an: wer.includes(p.id) }]}>
						<input
							type="checkbox"
							checked={wer.includes(p.id)}
							onchange={() => werUmschalten(p.id)}
							aria-describedby={wer.length === 0 ? `${uid}-wer` : undefined}
						/>
						{#if wer.includes(p.id)}<Icon name="check" groesse={14} />{/if}
						{p.name}
					</label>
				{/each}
			</div>
			{#if punkt && wer.length === 0}
				<p class="wer-hinweis" id="{uid}-wer">
					<Icon name="triangle-alert" groesse={14} /> Noch niemand übernimmt diesen Block.
				</p>
			{/if}
		</fieldset>
	</div>
</Bestaetigung>

<style>
	.block-form {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-4);
		color: var(--text);
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
	}
	.wer {
		margin: 0;
		padding: 0;
		border: 0;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
	}
	.wer legend {
		padding: 0;
		margin-bottom: var(--abstand-1);
		font-weight: 700;
		font-size: var(--text-mittel);
	}
	.wer-suche {
		max-width: 260px;
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.chip {
		position: relative;
		display: inline-flex;
		align-items: center;
		gap: 4px;
		min-height: 44px;
		padding: 0 14px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: 999px;
		background: var(--flaeche);
		font-size: var(--text-mittel);
		cursor: pointer;
	}
	.chip.an {
		border-color: var(--akzent);
		background: color-mix(in srgb, var(--akzent) 12%, var(--flaeche));
		font-weight: 700;
	}
	.chip input {
		position: absolute;
		opacity: 0;
		inset: 0;
		margin: 0;
		cursor: pointer;
	}
	.chip:has(input:focus-visible) {
		outline: 2px solid var(--akzent);
		outline-offset: 2px;
	}
	.wer-hinweis {
		display: flex;
		align-items: center;
		gap: 6px;
		margin: 0;
		font-size: var(--text-klein);
		color: var(--hinweis-text);
	}
</style>
