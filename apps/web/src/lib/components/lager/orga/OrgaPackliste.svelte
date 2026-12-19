<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import {
		KINDER_KATEGORIEN,
		TEAM_KATEGORIEN,
		type Lagerorga,
		type PackPosten
	} from '#lib/demo/lagerorga.ts';
	import {
		packDazu,
		packHaken,
		packWeg,
		type PackListe
	} from '#lib/demo/lagerorgaAktionen.svelte.ts';
	import { lagerMaterial, type Lagerplan } from '#lib/demo/lagerplan.ts';
	import { lagerSammlung } from '#lib/demo/lagerplanAktionen.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import OrgaKarte from './OrgaKarte.svelte';

	/*
	 * Packlisten (Block E2): „Für die Kinder“ geht gedruckt an die Familien
	 * (ohne Haken), „Fürs Team“ wird beim Packen abgehakt; dazu kommt das
	 * Material aus dem Lagerprogramm.
	 */
	let {
		aktionId,
		orga,
		plan,
		darf
	}: { aktionId: string; orga: Lagerorga; plan: Lagerplan | null; darf: boolean } = $props();

	let liste = $state<PackListe>('kinder');
	const kategorien = $derived<readonly string[]>(
		liste === 'kinder' ? KINDER_KATEGORIEN : TEAM_KATEGORIEN
	);
	const posten = $derived(liste === 'kinder' ? orga.packKinder : orga.packTeam);
	const gruppen = $derived.by(() => {
		const bekannt = kategorien.map((k) => ({ k, p: posten.filter((x) => x.kategorie === k) }));
		const rest = posten.filter((x) => !kategorien.includes(x.kategorie));
		return [...bekannt, ...(rest.length ? [{ k: 'Sonstiges', p: rest }] : [])].filter(
			(g) => g.p.length
		);
	});
	const programm = $derived<PackPosten[]>(
		liste === 'team' && plan
			? lagerMaterial(plan, lagerSammlung()).map((m) => ({
					id: `programm:${m.text}`,
					text: m.text,
					kategorie: 'Aus dem Programm'
				}))
			: []
	);
	const alleTeam = $derived([...orga.packTeam, ...programm]);
	const gepacktZahl = $derived(alleTeam.filter((p) => orga.gepackt.includes(p.id)).length);

	let neu = $state('');
	let neuKat = $state('');
	const kat = $derived(kategorien.includes(neuKat) ? neuKat : kategorien[0]);
	function dazu(e: SubmitEvent) {
		e.preventDefault();
		const u = packDazu(aktionId, liste, neu, kat);
		if (u) {
			melden('Auf die Packliste gesetzt.', { rueckgaengig: u });
			neu = '';
		}
	}
	function weg(p: PackPosten) {
		const u = packWeg(aktionId, liste, p.id);
		if (u) melden(`„${p.text}“ entfernt.`, { rueckgaengig: u });
	}
</script>

<OrgaKarte
	titel="Packliste"
	icon="shirt"
	info={liste === 'kinder'
		? 'Geht gedruckt mit dem Elternbrief an die Familien.'
		: `Für Leitung, Küche und Haus, mit dem Material aus dem Programm. Gepackt: ${gepacktZahl} von ${alleTeam.length}.`}
>
	<div class="wahl">
		<Umschalter
			bezeichnung="Welche Packliste"
			optionen={[
				{ id: 'kinder', label: 'Für die Kinder' },
				{ id: 'team', label: 'Fürs Team' }
			]}
			bind:wert={liste}
		/>
	</div>

	{#each [...gruppen, ...(programm.length ? [{ k: 'Aus dem Programm', p: programm }] : [])] as g (g.k)}
		<h3 class={['gruppenkopf', { warn: g.k === 'Bitte zu Hause lassen' }]}>
			{g.k} <span class="zahl">{g.p.length}</span>
		</h3>
		<ul class="liste">
			{#each g.p as p (p.id)}
				{@const an = orga.gepackt.includes(p.id)}
				<li class={['posten', { an: liste === 'team' && an }]}>
					{#if liste === 'team'}
						<label>
							<input
								type="checkbox"
								checked={an}
								disabled={!darf}
								onchange={(e) => packHaken(aktionId, p.id, e.currentTarget.checked)}
							/>
							<span class="text">{p.text}</span>
						</label>
					{:else}
						<span class="text punkt">{p.text}</span>
					{/if}
					{#if darf && !p.id.startsWith('programm:')}
						<button
							type="button"
							class="icon-knopf"
							aria-label="Entfernen: {p.text}"
							onclick={() => weg(p)}><Icon name="x" groesse={16} /></button
						>
					{/if}
				</li>
			{/each}
		</ul>
	{/each}

	{#if darf}
		<form class="neu-zeile" onsubmit={dazu}>
			<input
				type="text"
				aria-label="Neuer Posten"
				placeholder="z. B. Taschenlampe"
				maxlength="80"
				bind:value={neu}
			/>
			<Klappwahl
				aria-label="Bereich des Postens"
				wert={kat}
				optionen={kategorien.map((k) => ({ wert: k, text: k }))}
				listeMinBreite={200}
				onwahl={(w) => (neuKat = w)}
			/>
			<button type="submit" class="knopf-klein voll"><Icon name="plus" groesse={16} /> Dazu</button>
		</form>
	{/if}
</OrgaKarte>

<style>
	.wahl {
		margin-bottom: var(--abstand-2);
	}
	.posten {
		display: flex;
		align-items: center;
		gap: 4px;
		min-height: 44px;
	}
	.posten label {
		flex: 1;
		display: flex;
		align-items: center;
		gap: 10px;
		min-height: 44px;
		padding: 2px 10px;
		cursor: pointer;
	}
	.posten input {
		width: 18px;
		height: 18px;
		margin: 0;
		accent-color: var(--akzent);
	}
	.text {
		flex: 1;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.punkt {
		padding: 2px 10px;
	}
	.an .text {
		text-decoration: line-through;
		color: var(--text-leise);
	}
</style>
