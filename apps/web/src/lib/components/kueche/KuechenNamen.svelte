<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Blaettern from '#lib/components/Blaettern.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import { kinderText, namenGruppen, type KuechenKind, type NamenGruppe } from '#lib/kueche.ts';

	/*
	 * Namen für die Küche (User 5.12.): im Dialog mit Suche, Filter und Blättern,
	 * damit es auch bei 100 Kindern übersichtlich bleibt. Das Öffnen hält fest,
	 * wer den Dialog aufruft.
	 */
	let {
		offen = $bindable(false),
		aktion,
		kinder,
		andere = 0,
		geleitet = kinder.length
	}: {
		offen?: boolean;
		aktion: string;
		kinder: readonly KuechenKind[];
		/** Kinder anderer Gruppen, deren Namen man nicht sieht. */
		andere?: number;
		/** So viele der Angemeldeten leitet man selbst. */
		geleitet?: number;
	} = $props();
	const JE_SEITE = 60;
	let suche = $state('');
	let filter = $state('');
	let seite = $state(0);
	$effect.pre(() => {
		if (!offen) {
			suche = filter = '';
			seite = 0;
		}
	});
	const klein = (t: string) =>
		t
			.trim()
			.normalize('NFD')
			.replace(/\p{Diacritic}/gu, '')
			.toLocaleLowerCase('de-AT');

	const gruppen = $derived(namenGruppen(kinder));
	const paare = $derived(
		gruppen
			.filter((g) => !filter || g.id === filter)
			.flatMap((g) => g.namen.map((n) => ({ g, n })))
			.filter(({ n }) => klein(n).includes(klein(suche)))
	);
	const sichtbar = $derived.by(() => {
		const liste: { g: NamenGruppe; namen: string[] }[] = [];
		for (const { g, n } of paare.slice(seite * JE_SEITE, (seite + 1) * JE_SEITE)) {
			const letzte = liste.at(-1);
			if (letzte?.g.id === g.id) letzte.namen.push(n);
			else liste.push({ g, namen: [n] });
		}
		return liste;
	});
</script>

<Bestaetigung
	bind:offen
	groesse="mittel"
	titel="Namen für die Küche"
	erklaerung="{aktion} · Nur bei Bedarf. Das Ansehen wird festgehalten."
	bestaetigenText="Fertig"
	abbrechen={false}
	onbestaetigen={() => {}}
>
	<div class="inhalt">
		{#if andere > 0}
			<p class="andere">
				Dazu {kinderText(andere)} aus anderen Gruppen: Frag deren Leitung nach Allergien.
			</p>
		{/if}
		{#if geleitet === 0}
			<p class="leise">Aus deinen Gruppen hat niemand einen fixen Platz.</p>
		{:else if gruppen.length === 0}
			<p class="leise">Auf den Notfallkarten steht nichts Besonderes.</p>
		{:else}
			<div class="filter">
				<div class="suche">
					<label class="unsichtbar" for="k-namen-suche">Namen durchsuchen</label>
					<Icon name="search" groesse={18} />
					<input
						id="k-namen-suche"
						type="search"
						placeholder="Name suchen"
						autocomplete="off"
						bind:value={suche}
						oninput={() => (seite = 0)}
					/>
				</div>
				<Klappwahl
					aria-label="Allergie oder Ernährung"
					wert={filter}
					an={filter !== ''}
					optionen={[
						{ wert: '', text: 'Alles' },
						...gruppen.map((g) => ({
							wert: g.id,
							text: g.code ? `${g.code} · ${g.titel}` : g.titel
						}))
					]}
					onwahl={(w) => {
						filter = w;
						seite = 0;
					}}
				/>
			</div>
			{#if sichtbar.length === 0}
				<p class="leise">Niemand passt.</p>
			{:else}
				<ul class="namen-gruppen">
					{#each sichtbar as { g, namen } (g.id)}
						<li class:ohne={g.id === 'ohne'}>
							<h3>
								{#if g.code}<span class="code">{g.code}</span>{/if}
								{g.titel} <span class="leise">· {g.namen.length}</span>
							</h3>
							<p>{namen.join(', ')}</p>
						</li>
					{/each}
				</ul>
				{#if paare.length > JE_SEITE}
					<Blaettern
						{seite}
						proSeite={JE_SEITE}
						gesamt={paare.length}
						was="Namen"
						onseite={(n) => (seite = n)}
					/>
				{/if}
			{/if}
		{/if}
	</div>
</Bestaetigung>

<style>
	.inhalt {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	p {
		margin: 0;
	}
	.andere {
		font-weight: 700;
	}
	.leise {
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	.filter {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
	}
	.suche {
		display: flex;
		flex: 1 1 200px;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text-leise);
	}
	.suche:focus-within {
		border-color: var(--akzent);
	}
	.suche input {
		flex: 1;
		min-width: 0;
		min-height: 40px;
		border: 0;
		background: transparent;
		color: var(--text);
		font: inherit;
	}
	.suche input:focus {
		outline: none;
	}
	.namen-gruppen {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li p {
		margin-top: var(--abstand-1);
		line-height: 1.6;
	}
	h3 {
		display: flex;
		align-items: center;
		gap: var(--abstand-1);
		margin: 0;
		font-size: var(--text-klein);
	}
	.ohne h3 {
		color: var(--warnung);
	}
	.code {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 22px;
		height: 22px;
		border-radius: var(--radius-klein);
		background: var(--zweit-flaeche);
		color: var(--zweit-text);
		font-size: var(--text-etikett);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}
</style>
