<script lang="ts">
	import { resolve } from '$app/paths';
	import MiniVerlaufSeite from '#lib/components/minis/MiniVerlaufSeite.svelte';
	import { darfPlanFuehren } from '#lib/demo/minisAktionen.svelte.ts';
	import type { PageProps } from './$types';

	/*
	 * Verlauf eines Minis für die Minis-Verantwortlichen (Rework P9f2b, Spez.
	 * §4.2): jeder Mini, auch Ehemalige. Zusätzlich zum Layout prüft die Seite
	 * das Recht am Minis-Plan. „Zurück“ führt auf den Reiter „Minis“.
	 * Gemeinsamer Baustein mit der Familien-Seite.
	 */
	let { data }: PageProps = $props();
</script>

<MiniVerlaufSeite
	kindId={data.kindId}
	darf={darfPlanFuehren()}
	zurueck={{
		href: resolve('/leitung/minis?bereich=minis' as '/'),
		text: 'Minis verwalten',
		bezeichnung: 'Zurück zu Minis verwalten'
	}}
/>
