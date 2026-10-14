<script lang="ts">
	import { resolve } from '$app/paths';
	import Fortschritt from '#lib/components/Fortschritt.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import StatusChip from '#lib/components/StatusChip.svelte';
	import { aktionen, anmeldeStatus } from '#lib/demo/aktionen.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { tagSchluessel } from '#lib/kalender.ts';

	const heute = demoStichtag(tagSchluessel(new Date()));
</script>

<svelte:head><title>Aktionen & Anmeldungen · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	titel="Aktionen"
	untertitel="Ausflüge, Sternsingen und Lager. Alles, wofür man sich anmelden kann."
/>

<ul class="liste">
	{#each aktionen as aktion (aktion.id)}
		<li>
			<a class="karte" href={resolve('/aktionen/[id]', { id: aktion.id })}>
				<div class="kopf">
					<StatusChip status={anmeldeStatus(aktion, heute)} />
					<span class="zeit">{aktion.zeitraum}</span>
				</div>
				<h2>{aktion.titel}</h2>
				<p>{aktion.kurz}</p>
				<Fortschritt angemeldet={aktion.angemeldet} plaetze={aktion.plaetze} />
				<span class="mehr">Anmeldung bis {aktion.anmeldeschlussText} · Details →</span>
			</a>
		</li>
	{/each}
</ul>

<style>
	.liste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 14px;
	}
	@media (min-width: 760px) {
		.liste {
			grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
			gap: 18px;
		}
	}
	.karte {
		height: 100%;
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding: 20px;
		background: var(--flaeche);
		border-radius: var(--radius-blatt-b);
		color: var(--text);
		text-decoration: none;
		border: 1px solid transparent;
		transition:
			border-color 0.15s ease,
			box-shadow 0.15s ease;
	}
	.karte:hover {
		border-color: var(--farbe-linie);
		box-shadow: 0 10px 28px rgba(11, 74, 80, 0.08);
	}
	.kopf {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 8px;
		flex-wrap: wrap;
	}
	.zeit {
		font-size: 13px;
		color: var(--text-leise);
		font-weight: 500;
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 24px;
		line-height: 1.1;
	}
	p {
		margin: 0;
		color: var(--text-leise);
	}
	.mehr {
		margin-top: auto;
		font-size: 14px;
		font-weight: 700;
		color: var(--akzent);
	}
</style>
