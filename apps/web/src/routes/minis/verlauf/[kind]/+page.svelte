<script lang="ts">
	import { resolve } from '$app/paths';
	import MiniVerlaufSeite from '#lib/components/minis/MiniVerlaufSeite.svelte';
	import { darfVerlaufSehen } from '#lib/demo/minisVerlauf.svelte.ts';
	import type { PageProps } from './$types';

	/*
	 * Verlauf eines eigenen Minis (Rework P9f2b, Spez. §4.2): nur das eigene
	 * Kind, auch nach dem Abschied. Gemeinsamer Baustein mit der Leitung.
	 */
	let { data }: PageProps = $props();
</script>

<MiniVerlaufSeite
	kindId={data.kindId}
	darf={darfVerlaufSehen(data.kindId)}
	zurueck={{ href: resolve('/minis'), text: 'Minis', bezeichnung: 'Zurück zu den Minis' }}
/>
