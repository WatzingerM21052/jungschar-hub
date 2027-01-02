<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { melden } from '#lib/meldung.svelte.ts';
	import { fehlerText } from '#lib/testraum/konto.ts';
	import { sicherungDauerSetzen, sicherungHolen } from '#lib/testraum/sicherung.ts';
	import { istFrist, tageText } from '#lib/verwaltung/fristen.ts';
	import {
		DAUER_HOECHSTENS,
		DAUER_MINDESTENS,
		type SicherungStand
	} from '#lib/verwaltung/sicherung.ts';

	/* Nächtliche Sicherung (Entscheidung 0054): läuft sie, und wie lange bleibt sie? Nur für Admins. */
	const uid = $props.id();
	let stand = $state.raw<SicherungStand>();
	let offen = $state(false);
	let tage = $state<number | null>();
	const laden = async () => void (stand = (await sicherungHolen()) ?? stand);
	$effect(() => void laden());

	const gueltig = $derived(istFrist(tage, DAUER_MINDESTENS, DAUER_HOECHSTENS));
	const wann = (ms: number) =>
		new Date(ms).toLocaleString('de-AT', { dateStyle: 'medium', timeStyle: 'short' });
	async function senden() {
		const r = await sicherungDauerSetzen(tage as number);
		if (r.art !== 'ok') return fehlerText(r);
		melden('Dauer gespeichert.');
		await laden();
	}
</script>

{#if stand}
	<section class="sicherung" aria-label="Sicherung">
		<span class="zeichen" class:warnung={stand.ueberfaellig}>
			<Icon name={stand.ueberfaellig ? 'triangle-alert' : 'shield-check'} groesse={20} />
		</span>
		<dl>
			<div>
				<dt>Letzte Sicherung</dt>
				<dd class:warnung={stand.ueberfaellig}>
					{stand.letzte ? wann(stand.letzte) : stand.ueberfaellig ? 'Keine' : 'Kommt heute Nacht'}
				</dd>
			</div>
			<div>
				<dt>Bleibt</dt>
				<dd>{tageText(stand.tage)}</dd>
			</div>
		</dl>
		<Knopf
			onclick={() => {
				tage = stand?.tage;
				offen = true;
			}}>Dauer ändern</Knopf
		>
		{#if stand.ueberfaellig}
			<p class="warnung" role="status">Seit über zwei Tagen ist keine Sicherung fertig geworden.</p>
		{/if}
	</section>
{/if}

<Bestaetigung
	bind:offen
	titel="Wie lange Sicherungen bleiben"
	bestaetigenText="Speichern"
	erklaerung="Ist die neue Dauer kürzer, sind ältere Sicherungen sofort weg."
	pruefen={() => gueltig}
	absenden={senden}
>
	<Feld
		id="dauer-{uid}"
		label="Tage"
		pflicht
		hilfe="Endgültig Gelöschtes steckt noch so lange in den Sicherungen."
		fehler={gueltig
			? undefined
			: `Bitte eine ganze Zahl von ${DAUER_MINDESTENS} bis ${DAUER_HOECHSTENS}.`}
	>
		{#snippet children(a)}
			<input
				{...a}
				type="number"
				inputmode="numeric"
				min={DAUER_MINDESTENS}
				max={DAUER_HOECHSTENS}
				step="1"
				bind:value={tage}
			/>
		{/snippet}
	</Feld>
</Bestaetigung>

<style>
	.sicherung {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
		max-width: 760px;
		margin-top: var(--abstand-3);
		padding: var(--abstand-3);
		background: var(--flaeche);
		border-radius: var(--radius-mittel);
	}
	.zeichen {
		display: inline-flex;
		color: var(--akzent);
	}
	dl {
		flex: 1 1 220px;
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2) var(--abstand-5);
		margin: 0;
	}
	dt {
		color: var(--text-leise);
		font-size: var(--text-etikett);
	}
	dd {
		margin: 0;
		font-weight: 700;
	}
	p {
		flex-basis: 100%;
		margin: 0;
		font-size: var(--text-klein);
	}
	.zeichen.warnung,
	dd.warnung,
	p.warnung {
		color: var(--warnung);
	}
</style>
