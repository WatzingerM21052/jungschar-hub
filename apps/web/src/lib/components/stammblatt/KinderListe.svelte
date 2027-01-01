<script lang="ts">
	import { resolve } from '$app/paths';
	import { darfIchSehen, gruppePerId, kinderDerGruppe } from '#lib/demo/auswahl.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { anzeigeNamen } from '#lib/namen.ts';
	import { gesundheitGueltig } from '#lib/verwaltung/einwilligung.ts';
	import KinderListeAnsicht from './KinderListeAnsicht.svelte';

	/*
	 * Kinder der Gruppe neben dem Stammblatt (Entwurf F, nur am PC). Namen wie in
	 * der Gruppenliste; gezeigt wird nur, wen man auch sehen darf.
	 */
	let { gruppeId, aktivId }: { gruppeId: string; aktivId: string } = $props();

	const heute = demoStichtag(tagSchluessel(new Date()));
	const alle = $derived(kinderDerGruppe(gruppeId));
	const namen = $derived(anzeigeNamen(alle));
	const kinder = $derived(alle.filter((k) => darfIchSehen(k, heute)));
	const gruppe = $derived(gruppePerId(gruppeId));
</script>

<KinderListeAnsicht
	gruppe={gruppe?.name ?? ''}
	symbol={gruppe?.symbol}
	{aktivId}
	kinder={kinder.map((k) => ({
		id: k.id,
		name: namen.get(k.id) ?? k.vorname,
		href: resolve('/leitung/gruppe/[kind]', { kind: k.id }),
		allergie: !!k.notfall.allergene.length && gesundheitGueltig(k.einwilligung, heute)
	}))}
/>
