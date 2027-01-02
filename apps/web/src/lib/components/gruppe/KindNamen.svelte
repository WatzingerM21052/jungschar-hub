<script lang="ts">
	import Feld from '#lib/components/Feld.svelte';

	let {
		id,
		vorname = $bindable(),
		nachname = $bindable()
	}: { id: string; vorname: string; nachname: string } = $props();

	let versucht = $state(false);
	export const zuruecksetzen = () => void (versucht = false);
	export function pruefen() {
		versucht = true;
		return !!vorname.trim() && !!nachname.trim();
	}
	const fehler = $derived({
		vorname: versucht && !vorname.trim() ? 'Bitte gib den Vornamen ein.' : undefined,
		nachname: versucht && !nachname.trim() ? 'Bitte gib den Nachnamen ein.' : undefined
	});
</script>

<Feld id="{id}-vorname" label="Vorname" pflicht fehler={fehler.vorname}>
	{#snippet children(a)}
		<input {...a} type="text" autocomplete="off" maxlength="40" bind:value={vorname} />
	{/snippet}
</Feld>
<Feld id="{id}-nachname" label="Nachname" pflicht fehler={fehler.nachname}>
	{#snippet children(a)}
		<input {...a} type="text" autocomplete="off" maxlength="40" bind:value={nachname} />
	{/snippet}
</Feld>
