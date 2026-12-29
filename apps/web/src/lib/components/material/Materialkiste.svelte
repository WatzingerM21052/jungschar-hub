<script lang="ts">
	import Auswahlfeld from '#lib/components/Auswahlfeld.svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import {
		kistenGruppe,
		kistenGruppen,
		kistenGruppeWaehlen,
		kistenInhalt
	} from '#lib/demo/materialkiste.svelte.ts';
	import { MATERIAL_KATALOG, dingName, eigenesDing } from '#lib/demo/materialkiste.ts';
	import { darfKistePflegen, kisteEntfernen, kisteHinzufuegen } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	/*
	 * Materialkiste der Gruppe (Block D, 15.12.): was im Schrank liegt.
	 * Hinzufügen über eine echte Vorschlagsliste aus dem Katalog, Eigenes
	 * geht auch (dann zählt der Name als ganzes Wort). Entfernen sofort mit
	 * Rückgängig. Viel Inhalt: Suche, höchstens 60 sichtbar.
	 */
	let { offen = $bindable(false) }: { offen?: boolean } = $props();

	const gruppen = $derived(kistenGruppen());
	const gruppe = $derived(kistenGruppe());
	const kistenName = $derived(gruppen.find((g) => g.id === gruppe)?.name ?? '');
	const darf = $derived(gruppe ? darfKistePflegen(gruppe) : false);
	const kiste = $derived(gruppe ? kistenInhalt(gruppe) : []);

	let neu = $state('');
	let suche = $state('');
	const MAX = 60;

	const vorschlaege = $derived(
		MATERIAL_KATALOG.filter((b) => !kiste.includes(b.id)).map((b) => b.name)
	);
	const norm = (t: string) => t.toLocaleLowerCase('de').trim();
	const gefiltert = $derived(
		kiste
			.map((id) => ({ id, name: dingName(id) }))
			.filter((d) => !suche.trim() || norm(d.name).includes(norm(suche)))
			.sort((a, b) => a.name.localeCompare(b.name, 'de'))
	);

	function hinzufuegen(text: string) {
		const t = text.trim();
		if (!gruppe || !t) return;
		const katalog = MATERIAL_KATALOG.find((b) => norm(b.name) === norm(t));
		const ding = katalog ? katalog.id : eigenesDing(t);
		if (kisteHinzufuegen(gruppe, ding))
			melden(`${dingName(ding)} liegt jetzt in der Kiste „${kistenName}“.`);
		else melden(`${dingName(ding)} ist schon in der Kiste „${kistenName}“.`);
		neu = '';
	}
	function entfernen(id: string) {
		if (!gruppe) return;
		const umkehr = kisteEntfernen(gruppe, id);
		if (umkehr) melden(`${dingName(id)} aus der Kiste genommen.`, { rueckgaengig: umkehr });
	}
</script>

<Bestaetigung
	bind:offen
	groesse="mittel"
	icon="inbox"
	titel="Materialkiste"
	erklaerung="Was ihr im Schrank habt, für eure Gruppe oder gemeinsam für die ganze Pfarre. Materiallisten zeigen dann, was da ist und was fehlt."
	abbrechen={false}
	bestaetigenText="Fertig"
	onbestaetigen={() => {}}
>
	{#if !gruppe}
		<p class="leise">Die Materialkiste gehört zu einer Gruppe. Du leitest gerade keine.</p>
	{:else}
		<div class="kiste">
			{#if gruppen.length > 1}
				<div class="wahl">
					<span aria-hidden="true">Kiste</span>
					<Klappwahl
						aria-label="Welche Kiste"
						wert={gruppe}
						optionen={gruppen.map((g) => ({ wert: g.id, text: g.name }))}
						onwahl={kistenGruppeWaehlen}
					/>
				</div>
			{:else}
				<p class="leise">Diese Kiste gilt für: <strong>{kistenName}</strong></p>
			{/if}
			{#if darf}
				<form
					class="hinzu"
					onsubmit={(e) => {
						e.preventDefault();
						hinzufuegen(neu);
					}}
				>
					<Auswahlfeld
						icon="plus"
						aria-label="Material hinzufügen"
						listeName="Material aus dem Katalog"
						placeholder="z. B. Bälle, Schwungtuch …"
						{vorschlaege}
						bind:wert={neu}
						onwahl={hinzufuegen}
					/>
					<button type="submit" class="knopf-klein" disabled={!neu.trim()}>Hinzufügen</button>
				</form>
			{/if}
			{#if kiste.length > 12}
				<label class="suche">
					<Icon name="search" groesse={16} />
					<span class="unsichtbar">In der Kiste suchen</span>
					<input type="search" placeholder="In der Kiste suchen …" bind:value={suche} />
				</label>
			{/if}
			<p class="anzahl" role="status">
				{kiste.length}
				{kiste.length === 1 ? 'Ding' : 'Dinge'} in der Kiste
			</p>
			{#if kiste.length === 0}
				<p class="leise">Noch leer. Leg hinein, was ihr habt.</p>
			{:else}
				<ul class="dinge" aria-label="Inhalt der Materialkiste">
					{#each gefiltert.slice(0, MAX) as d (d.id)}
						<li>
							<span>{d.name}</span>
							{#if darf}
								<button
									type="button"
									class="weg"
									aria-label="{d.name} aus der Kiste nehmen"
									title="Aus der Kiste nehmen"
									onclick={() => entfernen(d.id)}><Icon name="x" groesse={14} /></button
								>
							{/if}
						</li>
					{/each}
				</ul>
				{#if gefiltert.length > MAX}
					<p class="leise">Und {gefiltert.length - MAX} weitere. Such nach dem, was du brauchst.</p>
				{/if}
			{/if}
		</div>
	{/if}
</Bestaetigung>

<style>
	.kiste {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.wahl {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		font-size: var(--text-mittel);
		font-weight: 700;
		color: var(--text-leise);
	}
	.hinzu {
		display: flex;
		gap: var(--abstand-2);
		align-items: center;
	}
	.hinzu > :global(:first-child) {
		flex: 1;
		min-width: 0;
	}
	.knopf-klein {
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border: 1.5px solid var(--akzent);
		border-radius: var(--radius-pille);
		background: var(--akzent);
		color: var(--akzent-text);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.knopf-klein:disabled {
		opacity: 0.5;
		cursor: default;
	}
	.suche {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		color: var(--text-leise);
	}
	.suche input {
		flex: 1;
		min-width: 0;
		border: 0;
		background: transparent;
		font: inherit;
		color: var(--text);
	}
	.suche input:focus {
		outline: none;
	}
	.anzahl {
		margin: 0;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.dinge {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.dinge li {
		display: inline-flex;
		align-items: center;
		gap: 2px;
		min-height: 36px;
		padding: 0 4px 0 12px;
		border-radius: var(--radius-pille);
		background: var(--flaeche-zart);
		border: 1px solid var(--farbe-linie);
		font-size: var(--text-mittel);
		font-weight: 700;
	}
	.weg {
		display: grid;
		place-items: center;
		width: 32px;
		height: 32px;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: transparent;
		color: var(--text-leise);
		cursor: pointer;
	}
	.weg:hover {
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
	}
	.weg:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 1px;
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
