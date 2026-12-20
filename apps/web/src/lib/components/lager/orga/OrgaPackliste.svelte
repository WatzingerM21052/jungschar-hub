<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import {
		istDaheimKategorie,
		packGruppen,
		packIcon,
		packKategorienFehler,
		type Lagerorga,
		type PackPosten
	} from '#lib/demo/lagerorga.ts';
	import {
		packDazu,
		packHaken,
		packKategorienSetzen,
		packOrdnen,
		packWeg,
		type PackListe
	} from '#lib/demo/lagerorgaAktionen.svelte.ts';
	import KategorienDialog, { type KategorieEintrag } from './KategorienDialog.svelte';
	import { lagerMaterial, type Lagerplan } from '#lib/demo/lagerplan.ts';
	import { lagerSammlung } from '#lib/demo/lagerplanAktionen.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import OrgaKarte from './OrgaKarte.svelte';
	import PackGruppe from './PackGruppe.svelte';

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
	const kategorien = $derived<readonly string[]>(orga.packKategorien[liste]);
	const posten = $derived(liste === 'kinder' ? orga.packKinder : orga.packTeam);
	const gruppen = $derived(packGruppen(posten, kategorien));

	// Kategorien (20.12.): je Lager und Liste selbst einstellen
	let kategorienOffen = $state(false);
	const kategorienEintraege = $derived<KategorieEintrag[]>(
		kategorien.map((k) => ({
			id: k,
			name: k,
			anzahl: posten.filter((p) => p.kategorie === k).length
		}))
	);
	function kategorienSpeichern(l: KategorieEintrag[]) {
		const u = packKategorienSetzen(
			aktionId,
			liste,
			l.map((e) => ({ alt: e.id.startsWith('neu-') ? undefined : e.id, name: e.name }))
		);
		if (u) melden('Kategorien gespeichert.', { rueckgaengig: u });
	}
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
	{#snippet aktion()}
		{#if darf}
			<button type="button" class="knopf-klein" onclick={() => (kategorienOffen = true)}
				><Icon name="tag" groesse={16} /> Kategorien</button
			>
		{/if}
	{/snippet}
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

	<div class="spalten">
		{#each gruppen as g (g.k)}
			<PackGruppe
				name={g.k}
				icon={packIcon(g.k)}
				posten={g.p}
				team={liste === 'team'}
				warn={istDaheimKategorie(g.k)}
				{darf}
				gepackt={orga.gepackt}
				onhaken={(id, an) => packHaken(aktionId, id, an)}
				onweg={weg}
				onordnen={(ids) => packOrdnen(aktionId, liste, ids)}
			/>
		{/each}
		{#if programm.length}
			<PackGruppe
				name="Aus dem Programm"
				icon="palette"
				posten={programm}
				team
				fest
				{darf}
				gepackt={orga.gepackt}
				onhaken={(id, an) => packHaken(aktionId, id, an)}
				onweg={weg}
				onordnen={() => {}}
			/>
		{/if}
	</div>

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

{#if darf}
	<KategorienDialog
		bind:offen={kategorienOffen}
		titel={liste === 'kinder' ? 'Kategorien: Für die Kinder' : 'Kategorien: Fürs Team'}
		erklaerung="Gilt nur für dieses Lager. Umbenennen nimmt die Posten mit."
		eintraege={kategorienEintraege}
		zaehlwort={(n) => (n === 1 ? '1 Posten' : `${n} Posten`)}
		listeFehler={(l) => packKategorienFehler(l.map((e) => e.name))}
		onspeichern={kategorienSpeichern}
	/>
{/if}

<style>
	.wahl {
		margin-bottom: var(--abstand-3);
	}
	.spalten {
		columns: 2 300px;
		column-gap: var(--abstand-3);
	}
	.neu-zeile {
		margin-top: var(--abstand-1);
	}
</style>
