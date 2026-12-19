<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Stepper from '#lib/components/Stepper.svelte';
	import { allergene } from '#lib/allergene.ts';
	import { quellenLink, rezeptMenge, type Rezept } from '#lib/demo/rezepte.ts';

	/*
	 * Ein Rezept ansehen (Block E2b): Zutaten für eine wählbare Zahl an
	 * Personen (Mengen sind je Kinderportion gespeichert), Zubereitung,
	 * Quelle. Eine Quelle wird nur bei http(s) zum Link; importierte Texte
	 * stehen immer als Text da, nie als HTML.
	 */
	let {
		offen = $bindable(false),
		rezept,
		verwendet,
		darf,
		onbearbeiten,
		onarchiv,
		onloeschen,
		ondrucken
	}: {
		offen?: boolean;
		rezept: Rezept | null;
		/** In wie vielen Mahlzeiten aller Lager geplant. */
		verwendet: number;
		darf: boolean;
		onbearbeiten: () => void;
		onarchiv: () => void;
		onloeschen: () => void;
		ondrucken: (personen: number) => void;
	} = $props();
	const uid = $props.id();

	let personen = $state(10);
	const link = $derived(quellenLink(rezept?.quelle));
	const allergenName = (id: string) => allergene.find((a) => a.id === id)?.name ?? id;
</script>

<Bestaetigung
	bind:offen
	groesse="gross"
	icon="chef-hat"
	titel={rezept?.name ?? 'Rezept'}
	abbrechen={false}
	bestaetigenText="Fertig"
	onbestaetigen={() => {}}
>
	{#if rezept}
		<div class="detail">
			<p class="marken">
				{#each rezept.mahlzeiten as m (m)}<span class="chip">{m}</span>{/each}
				{#if rezept.vegan}<span class="chip gut">vegan</span>
				{:else if rezept.vegetarisch}<span class="chip gut">vegetarisch</span>{/if}
				{#if rezept.dauer}<span class="chip"
						><Icon name="clock" groesse={13} /> {rezept.dauer} Minuten</span
					>{/if}
				<span class="chip">{verwendet ? `${verwendet}-mal geplant` : 'noch nicht geplant'}</span>
				{#if rezept.archiviert}<span class="chip warn">im Archiv</span>{/if}
			</p>
			{#if rezept.allergene.length}
				<p class="leise">Enthält: {rezept.allergene.map(allergenName).join(', ')}</p>
			{/if}

			<section aria-labelledby="{uid}-zutaten">
				<div class="kopf">
					<h3 id="{uid}-zutaten">Zutaten</h3>
					<span class="personen">
						<label for="{uid}-personen">für</label>
						<Stepper
							id="{uid}-personen"
							bezeichnung="Personen"
							min={1}
							max={300}
							bind:wert={() => personen, (v) => (personen = v ?? 1)}
						/>
						Personen
					</span>
				</div>
				{#if rezept.zutaten.length}
					<ul class="zutaten">
						{#each rezept.zutaten as z, i (i)}
							<li>
								<b>{rezeptMenge(z.menge * personen, z.einheit)}</b>
								<span>{z.name}</span>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="leise">Noch keine Zutaten.</p>
				{/if}
			</section>

			{#if rezept.zubereitung.length}
				<section aria-labelledby="{uid}-schritte">
					<h3 id="{uid}-schritte">Zubereitung</h3>
					<ol class="schritte">
						{#each rezept.zubereitung as s, i (i)}<li>{s}</li>{/each}
					</ol>
				</section>
			{/if}

			{#if rezept.quelle}
				<p class="leise quelle">
					Quelle:
					{#if link}<a href={link} target="_blank" rel="noopener noreferrer external"
							>{rezept.quelle}</a
						>{:else}{rezept.quelle}{/if}
				</p>
			{/if}

			<div class="aktionen">
				<button type="button" class="knopf-klein" onclick={() => ondrucken(personen)}
					><Icon name="printer" groesse={16} /> Drucken</button
				>
				{#if darf}
					<button type="button" class="knopf-klein" onclick={onbearbeiten}
						><Icon name="pencil" groesse={16} /> Bearbeiten</button
					>
					<button type="button" class="knopf-klein" onclick={onarchiv}
						><Icon name="history" groesse={16} />
						{rezept.archiviert ? 'Aus dem Archiv holen' : 'Ins Archiv'}</button
					>
					{#if rezept.archiviert && verwendet === 0}
						<button type="button" class="knopf-klein gefahr" onclick={onloeschen}
							><Icon name="trash" groesse={16} /> Endgültig löschen</button
						>
					{/if}
				{/if}
			</div>
		</div>
	{/if}
</Bestaetigung>

<style>
	.detail {
		display: grid;
		gap: var(--abstand-3);
	}
	.marken {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
		margin: 0;
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
		font-size: 14px;
	}
	h3 {
		margin: 0;
		font-size: 16px;
	}
	.kopf {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
		margin-bottom: 6px;
	}
	.personen {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		font-size: 14px;
		font-weight: 700;
	}
	.zutaten {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
		gap: 2px var(--abstand-3);
	}
	.zutaten li {
		display: grid;
		grid-template-columns: 7.5em minmax(0, 1fr);
		gap: 8px;
		padding: 6px 0;
		border-bottom: 1px solid var(--farbe-linie);
		overflow-wrap: anywhere;
	}
	.zutaten b {
		font-variant-numeric: tabular-nums;
	}
	.schritte {
		margin: 6px 0 0;
		padding-left: 1.4em;
		display: grid;
		gap: 6px;
	}
	.quelle a {
		color: var(--akzent);
		overflow-wrap: anywhere;
	}
	.aktionen {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		padding-top: var(--abstand-2);
		border-top: 1px solid var(--farbe-linie);
	}
	.chip {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 2px 10px;
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--text) 7%, transparent);
		font-size: 13px;
		font-weight: 700;
	}
	.chip.gut {
		background: color-mix(in srgb, var(--erfolg) 16%, transparent);
	}
	.chip.warn {
		background: var(--warnung-flaeche);
		color: var(--warnung-dunkel);
	}
	.knopf-klein {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 40px;
		padding: 0 14px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: 14px;
		font-weight: 700;
		cursor: pointer;
	}
	.knopf-klein:hover {
		border-color: var(--akzent);
	}
	.knopf-klein.gefahr {
		color: var(--fehler, #b3261e);
	}
</style>
