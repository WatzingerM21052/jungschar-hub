<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { serverUebergabe, uebergabeLaden } from '#lib/echt/uebergabe.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import type { Uebersicht } from '#lib/testraum/einladungen.ts';
	import { fehlerText } from '#lib/testraum/konto.ts';
	import { uebergabeSchritt } from '#lib/testraum/uebergabe.ts';
	import { datumText } from '#lib/verwaltung/stammblatt.ts';
	import KontoDialog from './KontoDialog.svelte';

	/* Offener Antrag auf Admin-Übergabe (Entscheidung 0056). Gestellt wird er in der Leitungsliste. */
	let { daten, laden }: { daten: Uebersicht; laden: () => Promise<void> } = $props();
	const uid = $props.id();
	const stand = $derived(serverUebergabe());
	const antrag = $derived(stand.antrag);
	const ziel = $derived(daten.konten.find((k) => k.id === antrag?.ziel));
	let dialog = $state<KontoDialog>();

	type Schritt = Parameters<typeof uebergabeSchritt>[0];
	const TEXT: Record<Schritt, { titel: string; knopf: string; fertig: string }> = {
		widersprechen: {
			titel: 'Der Übergabe widersprechen?',
			knopf: 'Widersprechen',
			fertig: 'Widersprochen. Es ändert sich nichts.'
		},
		zurueckziehen: {
			titel: 'Antrag zurückziehen?',
			knopf: 'Zurückziehen',
			fertig: 'Antrag zurückgezogen.'
		},
		'sperre-aufheben': {
			titel: 'Sperre aufheben?',
			knopf: 'Aufheben',
			fertig: 'Sperre aufgehoben.'
		}
	};
	let was = $state<Schritt>('zurueckziehen');
	let id = '';
	let offen = $state(false);
	function fragen(s: Schritt, antragId: string) {
		was = s;
		id = antragId;
		offen = true;
	}
	async function absenden() {
		const e = await uebergabeSchritt(was, id);
		if (e.art !== 'ok') return fehlerText(e);
		melden(TEXT[was].fertig);
		await uebergabeLaden();
	}
	const neu = async () => void (await Promise.all([uebergabeLaden(), laden()]));
</script>

{#if antrag || stand.sperren.length}
	<section aria-labelledby="titel-{uid}">
		<div class="titelzeile">
			<h2 id="titel-{uid}">Admin-Übergabe</h2>
			<Erklaerung
				titel="Admin-Übergabe"
				text="Ist der Admin länger nicht erreichbar, können zwei Verantwortliche gemeinsam beantragen, dass jemand von ihnen zusätzlich Admin wird. Jeder Admin bekommt Bescheid und kann 14 Tage lang widersprechen."
			/>
		</div>
		{#if antrag}
			<div class="karte">
				<div class="text">
					<strong>{antrag.zielName} soll zusätzlich Admin werden</strong>
					<span class="info"
						>Beantragt von {antrag.vonName}{antrag.zweitName
							? ` und ${antrag.zweitName}`
							: ''}</span
					>
					<span class="marke"
						>{antrag.laeuft
							? `Ohne Widerspruch am ${datumText(antrag.bis)}`
							: `Wartet bis ${datumText(antrag.bis)} auf eine zweite Person`}</span
					>
				</div>
				<div class="knoepfe">
					{#if antrag.bestaetigen && ziel}
						<Knopf
							variante="haupt"
							onclick={() => void dialog?.oeffnen(ziel, 'uebergabe-bestaetigen', antrag.id)}
							>Bestätigen…</Knopf
						>
					{/if}
					{#if antrag.widersprechen}
						{#if daten.ursprung && ziel}
							<Knopf onclick={() => void dialog?.oeffnen(ziel, 'admin')}>Zustimmen…</Knopf>
						{/if}
						<Knopf variante="gefahr" onclick={() => fragen('widersprechen', antrag.id)}
							>Widersprechen…</Knopf
						>
					{/if}
					{#if antrag.zurueckziehen}
						<Knopf variante="leise" onclick={() => fragen('zurueckziehen', antrag.id)}
							>Zurückziehen…</Knopf
						>
					{/if}
				</div>
			</div>
		{/if}
		{#each stand.sperren as s (s.id)}
			<div class="karte">
				<div class="text">
					<strong>{s.namen.join(' und ')}</strong>
					<span class="info"
						>Nach dem Widerspruch kein gemeinsamer Antrag bis {datumText(s.bis)}</span
					>
				</div>
				{#if s.aufheben}
					<div class="knoepfe">
						<Knopf onclick={() => fragen('sperre-aufheben', s.id)}>Sperre aufheben…</Knopf>
					</div>
				{/if}
			</div>
		{/each}
	</section>
{/if}

<KontoDialog bind:this={dialog} {daten} laden={neu} />
<Bestaetigung
	bind:offen
	titel={TEXT[was].titel}
	bestaetigenText={TEXT[was].knopf}
	gefaehrlich={was === 'widersprechen'}
	{absenden}
>
	{#if was === 'widersprechen'}
		Die beiden können danach 90 Tage lang keinen gemeinsamen Antrag stellen.
	{:else if was === 'zurueckziehen'}
		Niemand wird dadurch Admin.
	{:else}
		Die beiden können dann wieder gemeinsam einen Antrag stellen.
	{/if}
</Bestaetigung>

<style>
	section {
		display: grid;
		gap: var(--abstand-2);
		max-width: 760px;
		margin-bottom: var(--abstand-5);
	}
	.titelzeile {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
	}
	h2 {
		margin: 0;
		font-size: var(--text-h3);
	}
	.karte {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
		padding: var(--abstand-3);
		background: var(--flaeche);
		border-radius: var(--radius-mittel);
	}
	.text {
		flex: 1 1 240px;
		min-width: 0;
		display: grid;
		justify-items: start;
		gap: var(--abstand-1);
		overflow-wrap: anywhere;
	}
	.info {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.marke {
		padding: 2px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--akzent-hell);
		color: var(--text-stark);
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
		margin-left: auto;
	}
</style>
