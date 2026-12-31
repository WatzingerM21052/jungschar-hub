<script lang="ts">
	import { aktualisieren, pwa } from '#lib/pwa/zustand.svelte.ts';
	import HinweisLeiste from './HinweisLeiste.svelte';

	/*
	 * „Neue Version verfügbar“ (Rework P9e2, Spez. §2): erscheint, sobald eine
	 * neue Version geladen ist und wartet. Erst der Klick auf „Aktualisieren“
	 * schaltet um und lädt neu; „Später“ blendet die Leiste bis zum nächsten
	 * Start aus.
	 */
	let spaeter = $state(false);
</script>

<!--
	Der Statusbereich entsteht erst mit dem Hinweis: Ein zweiter, dauerhaft leerer
	`role="status"` neben den Meldungen wäre auf jeder Seite ein Bereich ohne Inhalt.
-->
{#if pwa.neueVersion && !spaeter}
	<HinweisLeiste
		name="Neue Version"
		text="Neue Version verfügbar."
		knopf="Aktualisieren"
		onlos={aktualisieren}
		onzu={() => (spaeter = true)}
	/>
{/if}
