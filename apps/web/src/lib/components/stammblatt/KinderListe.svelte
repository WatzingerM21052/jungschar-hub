<script lang="ts">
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
						<span class="warnung"
							><span aria-hidden="true">⚠</span><span class="unsichtbar">, Allergie</span></span
						>
					{/if}
				</a>
			</li>
		{/each}
	</ul>
</nav>

<style>
	.kinderliste {
		background: var(--flaeche);
		border-radius: 20px;
		padding: 8px;
	}
	.kopf {
		margin: 4px 10px 8px;
		font-size: 12px;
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
		gap: 8px;
		min-height: 44px;
		padding: 0 12px;
		border-radius: 14px;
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
		color: var(--farbe-warnung);
		font-size: 14px;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border: 0;
	}
</style>
