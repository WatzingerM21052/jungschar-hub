<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import MinisStatus from './MinisStatus.svelte';
	import type { Handlung } from '#lib/echt/minis.svelte.ts';
	import { GEWAND_MESSHINWEIS, gewandText } from '#lib/minis/gewand.ts';

	/*
	 * Gewand eines eigenen Kindes (Rework P9f2b, Spez. §1.1), Dialog „mittel“
	 * aus dem Chip in „Meine Minis“. Zeigt die Größe und lässt „Gewand wird zu
	 * klein“ melden bzw. eine offene Meldung zurückziehen (ErfolgKnopf, dazu
	 * die Meldung der Seite mit Rückgängig). Eine Ansicht: nur „Fertig“ und das
	 * Kreuz, kein „Abbrechen“ (wie DemnaechstDialog).
	 */
	let {
		offen = $bindable(false),
		name,
		fuerKind,
		gewand,
		gemeldet,
		darfMelden,
		darfZurueckziehen,
		melden,
		zurueck
	}: {
		offen?: boolean;
		name: string;
		fuerKind: boolean;
		gewand: string | undefined;
		gemeldet: boolean;
		darfMelden: boolean;
		darfZurueckziehen: boolean;
		melden: Handlung;
		zurueck: Handlung;
	} = $props();

	let laeuft = $state(false);
</script>

<Bestaetigung
	bind:offen
	titel={fuerKind ? `Gewand von ${name}` : 'Dein Gewand'}
	groesse="mittel"
	icon="shirt"
	erklaerung={GEWAND_MESSHINWEIS}
	abbrechen={false}
	bestaetigenText="Fertig"
	onbestaetigen={() => {}}
>
	<div class="gewand">
		<p class="groesse">Gewand: {gewandText(gewand)}</p>
		{#if gemeldet}
			<div class="zeile">
				<MinisStatus ton="wartet" text="Gewand zu klein gemeldet" />
				<ErfolgKnopf
					variante="leise"
					art="zurueckziehen"
					ansage="Zurückgezogen"
					pruefen={() => darfZurueckziehen}
					gesperrt={laeuft}
					onlaeuft={(an) => (laeuft = an)}
					{...zurueck}>Zurückziehen</ErfolgKnopf
				>
			</div>
		{:else}
			<p class="leise">
				{fuerKind
					? `Ist das Gewand für ${name} zu kurz? Dann sagt den Minis-Verantwortlichen Bescheid.`
					: 'Ist dein Gewand zu kurz? Dann sag den Minis-Verantwortlichen Bescheid.'}
			</p>
			<div class="zeile">
				<ErfolgKnopf
					variante="neben"
					art="senden"
					ansage="Gemeldet"
					pruefen={() => darfMelden}
					gesperrt={laeuft}
					onlaeuft={(an) => (laeuft = an)}
					{...melden}>Gewand wird zu klein</ErfolgKnopf
				>
			</div>
		{/if}
	</div>
</Bestaetigung>

<style>
	.gewand {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.groesse {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-size: var(--text-h2);
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
	}
	.zeile {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
	}
</style>
