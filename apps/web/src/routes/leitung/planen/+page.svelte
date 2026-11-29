<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';

	/*
	 * User 30.11.: „Planen“ ist aufgelöst. Termine legt man im Kalender an, die
	 * Info an die Gruppe öffnet ein Dialog im Leitungsraum. Alte Links (auch mit
	 * „#infos“) führen dorthin; der Anker ist nur im Browser sichtbar.
	 */
	onMount(() => {
		if (location.hash === '#infos')
			// eslint-disable-next-line svelte/no-navigation-without-resolve -- Pfad aufgelöst, nur ?info angehängt
			goto(`${resolve('/leitung')}?info`, { replaceState: true });
		else goto(resolve('/kalender'), { replaceState: true });
	});
</script>

<svelte:head><title>Weiterleitung · Jungschar-Hub</title></svelte:head>

<p>Einen Moment, es geht gleich weiter …</p>
