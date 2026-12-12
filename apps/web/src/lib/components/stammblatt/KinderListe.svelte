<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { resolve } from '$app/paths';
	import { darfIchSehen, gruppePerId, kinderDerGruppe } from '#lib/demo/auswahl.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { anzeigeNamen } from '#lib/namen.ts';
	import { gesundheitGueltig } from '#lib/verwaltung/einwilligung.ts';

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

<nav class="kinderliste" aria-label="Kinder der Gruppe {gruppe?.name ?? ''}">
	<p class="kopf">{gruppe?.symbol} Gruppe {gruppe?.name} · {kinder.length}</p>
	<ul>
		{#each kinder as k (k.id)}
			<li>
				<a
					href={resolve('/leitung/gruppe/[kind]', { kind: k.id })}
					aria-current={k.id === aktivId ? 'page' : undefined}
				>
					<span class="name">{namen.get(k.id)}</span>
					{#if k.notfall.allergene.length && gesundheitGueltig(k.einwilligung, heute)}
						<!-- Design-Runde D1: „Allergie“ sichtbar neben dem Warn-Icon, nicht nur für Screenreader. -->
						<span class="warnung"><Icon name="triangle-alert" groesse="1em" /> Allergie</span>
					{/if}
				</a>
			</li>
		{/each}
	</ul>
</nav>

<style>
	.kinderliste {
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		padding: var(--abstand-2);
	}
	.kopf {
		margin: var(--abstand-1) var(--abstand-2) var(--abstand-2);
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 2px;
	}
	a {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border-radius: var(--radius-mittel);
		color: var(--text);
		text-decoration: none;
	}
	a:hover {
		background: var(--hintergrund);
	}
	a[aria-current='page'] {
		background: var(--akzent-hell);
		color: var(--farbe-petrol-900);
		font-weight: 700;
	}
	.name {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.warnung {
		flex-shrink: 0;
		color: var(--warnung);
		font-size: var(--text-klein);
		font-weight: 700;
	}
	/* Im Dunkeln wird die Fläche dunkel; die feste Rohfarbe wäre dort unlesbar (Kontrast-Scan 11.12.). */
	:global(:root[data-modus='dunkel']) a[aria-current='page'] {
		color: var(--text-stark);
	}
</style>
