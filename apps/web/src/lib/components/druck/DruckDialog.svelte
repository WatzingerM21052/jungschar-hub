<script lang="ts">
	import { tick } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import KachelWahl from '#lib/components/KachelWahl.svelte';
	import {
		druckWahl,
		druckWahlSetzen,
		type DruckFarbe,
		type StundeUmfang
	} from '#lib/druckwahl.svelte.ts';

	/*
	 * Druckdialog (H8): Farbe und, bei Gruppenstunden mit Spielen, der Umfang.
	 * Die Wahl wird erst beim Drucken gemerkt, Abbrechen ändert nichts.
	 */
	let { offen = $bindable(false), umfang = false }: { offen?: boolean; umfang?: boolean } =
		$props();

	let farbe = $state<DruckFarbe>('sw');
	let stunde = $state<StundeUmfang>('ablauf');
	let warOffen = false;
	$effect.pre(() => {
		if (offen && !warOffen) {
			farbe = druckWahl.farbe;
			stunde = druckWahl.stunde;
		}
		warOffen = offen;
	});

	async function drucken() {
		druckWahlSetzen(umfang ? { farbe, stunde } : { farbe });
		await tick();
		window.print();
	}
</script>

<Bestaetigung
	bind:offen
	icon="printer"
	titel="Drucken"
	bestaetigenText="Drucken"
	onbestaetigen={drucken}
>
	<div class="wahl">
		{#if umfang}
			<KachelWahl
				bezeichnung="Was soll aufs Papier?"
				bind:wert={stunde}
				optionen={[
					{ wert: 'ablauf', text: 'Ablauf', icon: 'notebook-pen', hinweis: 'Zeiten und Material' },
					{
						wert: 'spiele',
						text: 'Ablauf und Spiele',
						icon: 'book-open',
						hinweis: 'mit allen Anleitungen'
					}
				]}
			/>
		{/if}
		<KachelWahl
			bezeichnung="Farbe"
			bind:wert={farbe}
			optionen={[
				{ wert: 'sw', text: 'Schwarz-Weiß', icon: 'printer', hinweis: 'spart Tinte' },
				{ wert: 'bunt', text: 'Bunt', icon: 'palette', hinweis: 'mit Bild' }
			]}
		/>
	</div>
</Bestaetigung>

<style>
	.wahl {
		display: grid;
		gap: var(--abstand-4);
	}
</style>
