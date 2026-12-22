<script lang="ts">
	import type { Snippet } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import MinisStatus from '#lib/components/minis/MinisStatus.svelte';
	import type { ExtraSicht, ProbeSicht } from '#lib/demo/minisExtras.svelte.ts';
	import { formatTag, formatUhrzeit } from '#lib/format.ts';
	import type { DemnaechstEintrag } from '#lib/minis/demnaechst.ts';
	import {
		artWortNoetig,
		besetzt,
		bestaetigte,
		bestaetigtText,
		gemeldete,
		PROBE_WORT,
		probenStandText,
		type ProbenStand
	} from '#lib/minis/extras.ts';

	/*
	 * Details zu einer Zeile aus „Demnächst“ (Rework P9f2b §0b.2), Dialog
	 * mittel. Gottesdienst: die Wochenansicht (Snippet `woche` der Seite, wie
	 * bisher aufgeklappt). Extra-Dienst: Stand, wer bestätigt bzw. gemeldet
	 * ist, „Bearbeiten“ und „Absagen“ (abgesagt nur „Absage zurücknehmen“).
	 * Probe: „Wer kommt?“ in drei Gruppen, „Bearbeiten“ und „Absagen“.
	 * „Bearbeiten“ schließt erst den Dialog und ruft dann die Seite.
	 * „Absagen“ und „Absage zurücknehmen“ lassen ihn offen (Review W1): Die
	 * Rückfrage steht darüber, danach zeigt der Dialog den neuen Stand. Die
	 * Rechte prüft die Seite. „Fertig“ schließt nur.
	 */
	let {
		offen = $bindable(false),
		eintrag,
		woche,
		extra,
		probe,
		name,
		stand,
		onbearbeiten,
		onabsagen,
		onzuruecknehmen,
		ordnen = (ids) => [...ids]
	}: {
		offen?: boolean;
		eintrag: DemnaechstEintrag | undefined;
		woche?: Snippet<[string]>;
		extra?: ExtraSicht;
		probe?: ProbeSicht;
		name: (id: string) => string;
		stand: (terminId: string) => ProbenStand | undefined;
		onbearbeiten: (terminId: string) => void;
		onabsagen: (terminId: string) => void;
		onzuruecknehmen: (terminId: string) => void;
		/** P9f2c: Reihenfolge der Namen (Obermini → Minis → Neulinge); Standard: wie gegeben. */
		ordnen?: (ids: readonly string[]) => string[];
	} = $props();

	const TRENNER = ' · ';
	const namen = (ids: readonly string[]) => ordnen(ids).map(name).join(', ');
	const sicht = $derived(
		eintrag?.art === 'extra' ? extra : eintrag?.art === 'probe' ? probe : undefined
	);
	const ort = $derived(sicht ? `${TRENNER}${sicht.termin.ort}` : '');
	// Art-Wort nur, wenn der Titel es nicht schon enthält (Review M10).
	const artWort = $derived(
		eintrag?.art === 'probe' && probe && artWortNoetig(eintrag.titel, probe.art)
			? `${PROBE_WORT[probe.art]}${TRENNER}`
			: ''
	);
	const erklaerung = $derived(
		eintrag
			? `${artWort}${formatTag(eintrag.start)}${TRENNER}${formatUhrzeit(eintrag.start)}${ort}`
			: ''
	);
	const probenStand = $derived(eintrag?.art === 'probe' ? stand(eintrag.terminId) : undefined);
	const gruppen = (s: ProbenStand) => [
		{ wort: 'Kommen', ids: s.kommen },
		{ wort: 'Kommen nicht', ids: s.nicht },
		{ wort: 'Noch offen', ids: s.offen }
	];

	let inhalt = $state<HTMLElement>();
	function dann(aktion: (terminId: string) => void, schliessen = false) {
		if (!eintrag || eintrag.art === 'gottesdienst') return;
		const id = eintrag.terminId;
		if (schliessen) offen = false;
		aktion(id);
		if (schliessen) return;
		// Der gedrückte Knopf kann danach fehlen („Absage zurücknehmen“): Fokus auf den Titel.
		setTimeout(() => {
			if (document.activeElement && document.activeElement !== document.body) return;
			const titel = inhalt?.closest('dialog')?.querySelector<HTMLElement>('h2');
			titel?.setAttribute('tabindex', '-1');
			titel?.focus();
		});
	}
</script>

{#if eintrag}
	<Bestaetigung
		bind:offen
		groesse="mittel"
		icon={eintrag.icon}
		titel={eintrag.titel}
		{erklaerung}
		bestaetigenText="Fertig"
		abbrechen={false}
		onbestaetigen={() => {}}
	>
		<div class="inhalt" bind:this={inhalt}>
			{#if eintrag.art === 'gottesdienst'}
				{@render woche?.(eintrag.wocheId)}
			{:else if eintrag.art === 'extra' && extra}
				{@const x = extra.extra}
				<p class="stand">
					{#if extra.abgesagt}
						<MinisStatus ton="abgesagt" text="abgesagt" />
					{:else}
						<MinisStatus ton={besetzt(x) ? 'gut' : 'gesucht'} text={bestaetigtText(x)} />
					{/if}
				</p>
				{#if !extra.abgesagt}
					{@const dabei = bestaetigte(x)}
					{@const gemeldet = gemeldete(x)}
					<dl class="namen">
						<div>
							<dt>Bestätigt</dt>
							<dd>{dabei.length ? namen(dabei) : 'noch niemand'}</dd>
						</div>
						{#if gemeldet.length}
							<div>
								<dt>Gemeldet</dt>
								<dd>{namen(gemeldet)}</dd>
							</div>
						{/if}
					</dl>
				{/if}
			{:else if eintrag.art === 'probe'}
				{#if probe?.abgesagt}
					<p class="stand"><MinisStatus ton="abgesagt" text="abgesagt" /></p>
				{:else if probenStand}
					<p class="stand"><MinisStatus ton="alle" text={probenStandText(probenStand)} /></p>
					<h3 class="unterzeile">Wer kommt?</h3>
					<div class="gruppen">
						{#each gruppen(probenStand) as g (g.wort)}
							<div class="gruppe" role="group" aria-label={g.wort}>
								<span class="gruppe-wort">{g.wort}</span>
								<span class="gruppe-namen">{g.ids.length ? namen(g.ids) : 'niemand'}</span>
							</div>
						{/each}
					</div>
				{/if}
			{/if}
		</div>
		{#snippet fuss()}
			{#if eintrag && eintrag.art !== 'gottesdienst'}
				{@const abgesagt = eintrag.art === 'extra' ? extra?.abgesagt : probe?.abgesagt}
				<div class="aktionen">
					{#if abgesagt}
						<ErfolgKnopf
							art="wiederherstellen"
							ansage="Absage zurückgenommen"
							onaktion={() => dann(onzuruecknehmen)}>Absage zurücknehmen</ErfolgKnopf
						>
					{:else}
						<Knopf onclick={() => dann(onbearbeiten, true)}>Bearbeiten</Knopf>
						<Knopf variante="gefahr" onclick={() => dann(onabsagen)}>Absagen</Knopf>
					{/if}
				</div>
			{/if}
		{/snippet}
	</Bestaetigung>
{/if}

<style>
	.inhalt {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		color: var(--text);
	}
	.stand {
		margin: 0;
	}
	.namen {
		margin: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
	}
	.namen div,
	.gruppe {
		display: grid;
		grid-template-columns: 8.5em minmax(0, 1fr);
		gap: var(--abstand-2);
	}
	.namen dt,
	.gruppe-wort {
		font-weight: 700;
		font-size: var(--text-mittel);
	}
	.namen dd {
		margin: 0;
	}
	.namen dd,
	.gruppe-namen {
		overflow-wrap: anywhere;
		color: var(--text-leise);
	}
	.unterzeile {
		margin: 0;
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--akzent);
	}
	.gruppen {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
	}
	.aktionen {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
</style>
