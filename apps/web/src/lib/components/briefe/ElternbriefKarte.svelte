<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import NeuerBriefDialog from '#lib/components/briefe/NeuerBriefDialog.svelte';
	import {
		briefLesestand,
		briefTitel,
		briefeDarfAnlegen
	} from '#lib/demo/elternbriefeAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import type { BriefVorlageId } from '#lib/elternbriefe/modell.ts';

	/*
	 * Elternbriefe an einer Aktion (Block F1, „Archiv beim Ding“): die Briefe,
	 * die sich auf diese Aktion beziehen, mit Stand und Lesestand, dazu ein
	 * Knopf für einen neuen Brief mit der passenden Vorlage. Nur für die
	 * Leitung; ohne Briefe und ohne Recht zum Anlegen erscheint nichts.
	 */
	let { aktionId, vorlage }: { aktionId: string; vorlage: BriefVorlageId } = $props();

	const briefe = $derived(
		demo.elternbriefe
			.filter((b) => b.bezug.art === 'aktion' && b.bezug.id === aktionId)
			.sort((a, b) =>
				(b.verschickt?.zeit ?? b.erstellt).localeCompare(a.verschickt?.zeit ?? a.erstellt)
			)
	);
	const darfAnlegen = $derived(briefeDarfAnlegen());
	let dialogOffen = $state(false);
</script>

{#if demo.rolle === 'leitung' && (briefe.length || darfAnlegen)}
	<section class="brief-karte" aria-labelledby="eb-titel-{aktionId}">
		<div class="kopf">
			<span class="symbol" aria-hidden="true"><Icon name="mail-open" groesse={22} /></span>
			<div class="kopf-text">
				<span class="ueber">Elternbriefe</span>
				<h2 id="eb-titel-{aktionId}">
					{briefe.length
						? `${briefe.length} ${briefe.length === 1 ? 'Brief' : 'Briefe'} zu dieser Aktion`
						: 'Noch kein Brief zu dieser Aktion'}
				</h2>
			</div>
			{#if darfAnlegen}
				<button type="button" class="neu" onclick={() => (dialogOffen = true)}
					><Icon name="plus" groesse={16} />Brief schreiben</button
				>
			{/if}
		</div>

		{#if briefe.length}
			<ul class="liste">
				{#each briefe as b (b.id)}
					{@const stand = b.verschickt ? briefLesestand(b) : undefined}
					{@const gesamt = stand ? stand.gelesen.length + stand.offen.length : 0}
					<li>
						<a href={resolve('/leitung/elternbriefe/[id]', { id: b.id })}>
							<span class="titel">{briefTitel(b) || 'Ohne Betreff'}</span>
							{#if stand}
								<span class="stand verschickt">
									<Icon name="send" groesse={13} />
									{`${stand.gelesen.length} von ${gesamt} gelesen`}
								</span>
							{:else}
								<span class="stand entwurf"><Icon name="pen-line" groesse={13} /> Entwurf</span>
							{/if}
							<Icon name="chevron-right" groesse={16} />
						</a>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="leer">
				Einladung, Packliste und Eckdaten kommen von selbst aus der Aktion in den Brief.
			</p>
		{/if}
	</section>

	{#if darfAnlegen}
		<NeuerBriefDialog
			bind:offen={dialogOffen}
			{vorlage}
			{aktionId}
			onangelegt={(id) => goto(resolve('/leitung/elternbriefe/[id]', { id }))}
		/>
	{/if}
{/if}

<style>
	.brief-karte {
		padding: var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
	}
	.kopf {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--abstand-3);
	}
	.symbol {
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border-radius: 12px;
		background: var(--flaeche-zart);
		color: var(--akzent);
	}
	.kopf-text {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.ueber {
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	h2 {
		margin: 0;
		font-size: 16px;
		font-family: inherit;
		font-weight: 700;
	}
	.neu {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 40px;
		padding: 0 14px;
		border: 1.5px solid var(--akzent);
		border-radius: var(--radius-pille);
		background: transparent;
		color: var(--akzent);
		font: inherit;
		font-size: var(--text-mittel);
		font-weight: 700;
		cursor: pointer;
	}
	.neu:hover {
		background: var(--flaeche-zart);
	}
	.neu:focus-visible,
	.liste a:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.liste {
		display: grid;
		gap: 4px;
		margin: var(--abstand-3) 0 0;
		padding: 0;
		list-style: none;
	}
	.liste a {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto auto;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 6px 10px;
		border-radius: var(--radius-klein);
		color: var(--text);
		text-decoration: none;
	}
	.liste a:hover {
		background: var(--flaeche-zart);
	}
	.titel {
		overflow: hidden;
		font-weight: 700;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.stand {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-size: var(--text-klein);
		white-space: nowrap;
		color: var(--text-leise);
	}
	.stand.entwurf {
		color: var(--warnung-dunkel);
	}
	.leer {
		margin: var(--abstand-2) 0 0;
		font-size: var(--text-mittel);
		color: var(--text-leise);
	}
	@media (max-width: 480px) {
		.kopf {
			grid-template-columns: auto minmax(0, 1fr);
		}
		.neu {
			grid-column: 1 / -1;
			justify-self: start;
		}
	}
</style>
