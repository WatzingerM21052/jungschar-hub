<script lang="ts">
	import { resolve } from '$app/paths';
	import { belegung, type Aktion } from '#lib/demo/daten.ts';

	let { aktion, kind }: { aktion: Aktion; kind: string } = $props();

	const prozent = $derived(belegung(aktion));
</script>

<article class="aktion" aria-labelledby="aktion-{aktion.id}">
	<div
		class="ring"
		style="--anteil: {prozent}%"
		role="img"
		aria-label="{aktion.angemeldet} von {aktion.plaetze} Plätzen vergeben"
	>
		<span>{aktion.angemeldet}</span>
	</div>
	<div class="text">
		<span class="art">Aktion mit Anmeldung</span>
		<h2 id="aktion-{aktion.id}">{aktion.titel}</h2>
		<span class="details"
			>{aktion.zeitraum} · {aktion.angemeldet} von {aktion.plaetze} Plätzen · bis {aktion.anmeldeschluss}</span
		>
		<a href={resolve('/aktionen/[id]', { id: aktion.id })}>{kind} anmelden</a>
	</div>
</article>

<style>
	.aktion {
		background: var(--zweit-flaeche);
		color: var(--zweit-text);
		border-radius: var(--radius-karte);
		padding: 18px;
		display: flex;
		gap: 14px;
		align-items: center;
	}
	.ring {
		width: 72px;
		height: 72px;
		flex-shrink: 0;
		border-radius: 50%;
		background: conic-gradient(var(--zweit-akzent) 0 var(--anteil), #ffffff var(--anteil) 100%);
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.ring span {
		width: 54px;
		height: 54px;
		border-radius: 50%;
		background: var(--zweit-flaeche);
		display: flex;
		align-items: center;
		justify-content: center;
		font-weight: 700;
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.art {
		font-size: 12px;
		font-weight: 700;
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 21px;
		color: var(--text);
	}
	.details {
		font-size: 13px;
	}
	a {
		color: var(--zweit-text);
		font-weight: 700;
		font-size: 14px;
		padding-top: 4px;
	}
</style>
