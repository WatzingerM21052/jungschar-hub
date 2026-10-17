<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import AbzeichenVergeben from '#lib/components/leitung/AbzeichenVergeben.svelte';
	import Anwesenheit from '#lib/components/leitung/Anwesenheit.svelte';
	import { kinderDerGruppe, leitungNamen, sichtbareGruppen } from '#lib/demo/auswahl.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { alterText } from '#lib/verwaltung/modell.ts';
	import { anzeigeNamen } from '#lib/namen.ts';

	/*
	 * Bereich „Gruppe“ (Spez. §1.3): Anwesenheit, Kinder (mit Kind-Detail) und
	 * Abzeichen vergeben. Ein Segment-Umschalter innerhalb des Bereichs, keine
	 * Leiste zu anderen Bereichen. „#kinder“ usw. wählt den Teil vor.
	 */
	type Teil = 'anwesenheit' | 'kinder' | 'abzeichen';
	const teile: Teil[] = ['anwesenheit', 'kinder', 'abzeichen'];
	const ausHash = page.url.hash.slice(1) as Teil;
	let teil = $state<Teil>(teile.includes(ausHash) ? ausHash : 'anwesenheit');

	// GL sehen ihre Gruppe(n), Verantwortliche und Admin alle (Spez. §1).
	const gruppenListe = $derived(sichtbareGruppen());
	let gruppeId = $state(sichtbareGruppen()[0].id);
	const gruppe = $derived(gruppenListe.find((g) => g.id === gruppeId) ?? gruppenListe[0]);
	const kinder = $derived(kinderDerGruppe(gruppe.id));
	const namen = $derived(anzeigeNamen(kinder));
	const anzahlAbzeichen = (kindId: string) => demo.abzeichen[kindId]?.length ?? 0;
</script>

<svelte:head><title>Gruppe {gruppe.name} · Leitungsraum · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	ueber="Leitungsraum"
	titel="Gruppe {gruppe.name}"
	untertitel="{alterText(gruppe)} · Leitung {leitungNamen(gruppe).join(' und ')}"
/>

{#if gruppenListe.length > 1}
	<div class="werkzeug">
		<Umschalter
			bezeichnung="Gruppe"
			optionen={gruppenListe.map((g) => ({ id: g.id, label: g.name }))}
			bind:wert={gruppeId}
		/>
	</div>
{/if}

<div class="werkzeug">
	<Umschalter
		bezeichnung="Teil der Gruppe"
		optionen={[
			{ id: 'anwesenheit', label: 'Anwesenheit' },
			{ id: 'kinder', label: `Kinder (${kinder.length})` },
			{ id: 'abzeichen', label: 'Abzeichen' }
		]}
		bind:wert={teil}
	/>
</div>

{#if teil === 'anwesenheit'}
	{#key gruppe.id}<Anwesenheit {gruppe} />{/key}
{:else if teil === 'kinder'}
	<InfoBox>Notfallkarten und volle Namen stehen im Detail des Kindes.</InfoBox>
	<ul class="kinder">
		{#each kinder as kind (kind.id)}
			<li>
				<a href={resolve('/leitung/gruppe/[kind]', { kind: kind.id })} class="kind">
					<span class="name">{namen.get(kind.id)}</span>
					<span class="info"
						>{anzahlAbzeichen(kind.id)} Abzeichen{kind.notfall.allergene.length
							? ' · Allergie hinterlegt'
							: ''}</span
					>
					<span class="pfeil" aria-hidden="true">›</span>
				</a>
			</li>
		{/each}
	</ul>
{:else}
	{#key gruppe.id}<AbzeichenVergeben {gruppe} />{/key}
{/if}

<style>
	.werkzeug {
		padding-bottom: 18px;
		overflow-x: auto;
		scrollbar-width: none;
	}
	.kinder {
		list-style: none;
		margin: 16px 0 0;
		padding: 0;
		display: grid;
		gap: 8px;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr));
	}
	.kind {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		grid-template-areas: 'name pfeil' 'info pfeil';
		align-items: center;
		column-gap: 12px;
		min-height: 60px;
		padding: 10px 16px;
		background: var(--flaeche);
		border-radius: 18px;
		color: var(--text);
		text-decoration: none;
	}
	.kind:hover {
		box-shadow: inset 0 0 0 2px var(--akzent-hell);
	}
	.name {
		grid-area: name;
		font-weight: 700;
	}
	.info {
		grid-area: info;
		font-size: 13px;
		color: var(--text-leise);
	}
	.pfeil {
		grid-area: pfeil;
		color: var(--akzent);
		font-size: 22px;
	}
</style>
