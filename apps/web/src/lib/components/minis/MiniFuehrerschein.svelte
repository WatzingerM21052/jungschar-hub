<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { darfPlanFuehren } from '#lib/demo/minisAktionen.svelte.ts';
	import {
		fuehrerscheinPunkte,
		fuehrerscheinSetzen,
		fuehrerscheinVon
	} from '#lib/demo/minisFuehrerschein.svelte.ts';
	import { merkmalSetzen } from '#lib/demo/minisPlanAktionen.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import FuehrerscheinDialog from './FuehrerscheinDialog.svelte';

	/* Mini-Führerschein (Entscheidung 0046): Die Leitung hakt ab, die Familie schaut zu. */
	let { kindId, name }: { kindId: string; name: string } = $props();
	const uid = $props.id();
	const kann = $derived(fuehrerscheinVon(kindId));
	const fuehrt = $derived(darfPlanFuehren());
	const punkte = $derived(fuehrerscheinPunkte());
	const fertig = $derived(kann?.length === punkte.length);
	let aendern = $state(false);

	function aufnehmen() {
		const umkehr = merkmalSetzen(kindId, 'inVorbereitung', false);
		if (!umkehr) return;
		melden(`${name} ist jetzt fix dabei.`, { rueckgaengig: umkehr });
		void goto(resolve('/minis/urkunde/[kind]', { kind: kindId }));
	}
</script>

{#if kann}
	<section class="schein" aria-labelledby="schein-{uid}">
		<div class="kopf">
			<span class="siegel" aria-hidden="true"><Icon name="sparkles" groesse={22} /></span>
			<h2 id="schein-{uid}">Mini-Führerschein</h2>
			<span class="zahl">{kann.length} von {punkte.length}</span>
			{#if fuehrt}
				<button
					type="button"
					class="stift"
					aria-label="Punkte ändern"
					title="Punkte ändern"
					onclick={() => (aendern = true)}><Icon name="pencil" groesse={18} /></button
				>
			{/if}
		</div>
		<div class="weg" aria-hidden="true">
			{#each punkte as p (p.id)}<span class:an={kann.includes(p.id)}></span>{/each}
		</div>
		<ul>
			{#each punkte as p (p.id)}
				{@const an = kann.includes(p.id)}
				<li class:an>
					{#if fuehrt}
						<label>
							<input
								type="checkbox"
								checked={an}
								onchange={(ev) => fuehrerscheinSetzen(kindId, p.id, ev.currentTarget.checked)}
							/>
							<span class="text"><strong>{p.text}</strong><span>{p.mehr}</span></span>
						</label>
					{:else}
						<div class="zeile">
							<span class="haken"><Icon name={an ? 'circle-check' : 'clock'} groesse={22} /></span>
							<span class="text"
								><strong
									>{p.text}<span class="vorlesen">{an ? ', geschafft' : ', kommt noch'}</span
									></strong
								><span>{p.mehr}</span></span
							>
						</div>
					{/if}
				</li>
			{/each}
		</ul>
		{#if fertig}
			{#if fuehrt}
				<Knopf variante="haupt" onclick={aufnehmen}
					><Icon name="star" groesse={18} />Aufnehmen und Urkunde ansehen</Knopf
				>
			{:else}
				<p role="status">Alles geschafft! Bald ist die Aufnahme.</p>
			{/if}
		{/if}
	</section>
	{#if fuehrt}<FuehrerscheinDialog bind:offen={aendern} />{/if}
{/if}

<style>
	.schein {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		max-width: 1180px;
		margin-bottom: var(--abstand-4);
		padding: var(--abstand-4);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
	}
	.kopf {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
	}
	.siegel {
		display: grid;
		flex: none;
		place-items: center;
		width: 44px;
		height: 44px;
		border-radius: var(--radius-pille);
		background: var(--akzent-hell);
		color: var(--akzent);
	}
	h2,
	p,
	ul {
		margin: 0;
	}
	h2 {
		font-size: var(--text-h3);
	}
	.zahl {
		margin-left: auto;
		font-weight: 700;
		white-space: nowrap;
	}
	.stift {
		display: grid;
		flex: none;
		place-items: center;
		width: 44px;
		height: 44px;
		border: 0;
		border-radius: var(--radius-pille);
		background: none;
		color: var(--akzent);
		cursor: pointer;
	}
	.stift:hover {
		background: var(--akzent-hell);
	}
	.weg {
		display: flex;
		gap: 4px;
	}
	.weg span {
		flex: 1;
		height: 8px;
		border-radius: var(--radius-pille);
		background: var(--farbe-linie);
	}
	.weg .an {
		background: var(--akzent);
	}
	ul {
		display: grid;
		padding: 0;
		list-style: none;
		column-gap: var(--abstand-5);
	}
	@media (min-width: 900px) {
		ul {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	label,
	.zeile {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 56px;
	}
	label {
		cursor: pointer;
	}
	input {
		flex: none;
		width: 24px;
		height: 24px;
		margin: 0;
		accent-color: var(--akzent);
	}
	.text {
		display: grid;
		min-width: 0;
	}
	.text > span {
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	.haken {
		display: inline-flex;
		color: var(--text-leise);
	}
	.an .haken {
		color: var(--akzent);
	}
	.vorlesen {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
