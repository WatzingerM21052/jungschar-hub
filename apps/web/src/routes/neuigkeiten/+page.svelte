<script lang="ts">
	import { resolve } from '$app/paths';
	import { replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import NeuigkeitenListe, {
		NEUIGKEITEN_FILTER,
		type NeuigkeitenFilter
	} from '#lib/components/NeuigkeitenListe.svelte';
	import RueckLink from '#lib/components/RueckLink.svelte';
	import { navRolle } from '#lib/demo/bereich.svelte.ts';
	import { wortschatz } from '#lib/wortschatz.ts';

	/*
	 * Alle Neuigkeiten (Rework P6, Spez. §3), seit Paket 3 (30.11.) mit Filtern
	 * und den Infos der Leitung (`NeuigkeitenListe`). Erreichbar über „Alle
	 * Neuigkeiten“, kein eigener Navigationspunkt. Der Filter steht in der
	 * Adresse (`?filter=infos`), damit Zurück und geteilte Links ihn behalten.
	 */
	const ausUrl = page.url.searchParams.get('filter') as NeuigkeitenFilter | null;
	let filter = $state<NeuigkeitenFilter>(
		ausUrl && NEUIGKEITEN_FILTER.includes(ausUrl) ? ausUrl : 'alle'
	);
	const leitung = $derived(navRolle() === 'leitung');

	function inAdresse(f: NeuigkeitenFilter) {
		const ziel = f === 'alle' ? '/neuigkeiten' : `/neuigkeiten?filter=${f}`;
		try {
			replaceState(resolve(ziel as '/neuigkeiten'), {});
		} catch {
			// Vor dem Start des Routers (Komponententest): Adresse bleibt, Filter wirkt trotzdem.
		}
	}
</script>

<svelte:head><title>Neuigkeiten · Jungschar-Hub</title></svelte:head>

{#if leitung}
	<RueckLink href={resolve('/leitung')} text="Leitungsraum" bezeichnung="Zurück zum Leitungsraum" />
{:else}
	<RueckLink
		href={resolve('/')}
		text={wortschatz.start.name}
		bezeichnung="Zurück zum {wortschatz.start.name}"
	/>
{/if}

<NeuigkeitenListe bind:filter onfilter={inAdresse} />
