<script lang="ts">
	import Auswahlfeld from '#lib/components/Auswahlfeld.svelte';
	import {
		erstesBlatt,
		jahrText,
		passJahre,
		suchEintraege,
		type PassAbzeichen,
		type PassBlatt
	} from '#lib/pass/blaetter.ts';

	/*
	 * Wegweiser für Heft, Aufnähertuch und Album (Pass-Rework 12.12.): Jahr,
	 * Blatt im Jahr und Suche nach einem Abzeichen. Erst ab vier Blättern
	 * sichtbar, darunter reichen die Pfeile im Blatt, und der Pass sieht aus wie
	 * im Entwurf. Ohne Gesamtzahl (kein Zähler, Brief §11.4).
	 */
	let {
		blaetter,
		index,
		abzeichen,
		wessen,
		wort = 'Blatt',
		ongehe,
		onfinden
	}: {
		blaetter: PassBlatt[];
		index: number;
		abzeichen: readonly PassAbzeichen[];
		/** „Lenas“ für die Beschriftung. */
		wessen: string;
		/** Wie ein Blatt heißt: „Blatt“, „Tuch“, „Seite“. */
		wort?: string;
		ongehe: (index: number) => void;
		onfinden: (id: string) => void;
	} = $props();

	const blatt = $derived(blaetter[index]);
	const jahre = $derived(passJahre(blaetter));
	const eintraege = $derived(suchEintraege(abzeichen));
	let suchText = $state('');

	function finden(wert: string) {
		const id = eintraege.find((e) => e.wert === wert)?.id;
		if (id) onfinden(id);
		suchText = '';
	}
</script>

{#if blaetter.length > 3 && blatt}
	<nav class="wege hell-bleiben" aria-label="Im Pass von {wessen} blättern">
		{#if jahre.length > 1}
			<label class="pille jahr">
				<span class="unsichtbar">Jungscharjahr</span>
				<select
					value={blatt.jahr}
					onchange={(e) => {
						const i = erstesBlatt(blaetter, Number(e.currentTarget.value));
						if (i >= 0) ongehe(i);
					}}
				>
					{#each jahre as j (j)}<option value={j}>{jahrText(j)}</option>{/each}
				</select>
			</label>
		{/if}
		{#if blatt.imJahr > 1}
			<label class="pille blatt">
				<span class="unsichtbar">{wort}</span>
				<select
					value={blatt.nr}
					onchange={(e) => ongehe(index - blatt.nr + Number(e.currentTarget.value))}
				>
					{#each { length: blatt.imJahr }, nr (nr)}
						<option value={nr}>{wort} {nr + 1} von {blatt.imJahr}</option>
					{/each}
				</select>
			</label>
		{/if}
		{#if abzeichen.length}
			<div class="finden">
				<Auswahlfeld
					typ="search"
					icon="search"
					bind:wert={suchText}
					vorschlaege={eintraege}
					placeholder="Abzeichen suchen"
					aria-label="Abzeichen suchen (Name oder Datum)"
					listeName="Abzeichen"
					listeMinBreite={340}
					onwahl={finden}
				/>
			</div>
		{/if}
	</nav>
{/if}

<style>
	.wege {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		margin-bottom: var(--abstand-4);
		padding: 6px;
		border-radius: var(--radius-pille);
		background: rgb(255 255 255 / 0.9);
		box-shadow:
			0 0 0 1px var(--farbe-linie),
			0 6px 18px rgb(11 74 80 / 0.1);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.pille {
		display: inline-flex;
		flex: none;
	}
	.pille select {
		appearance: none;
		min-height: 44px;
		padding: 0 30px 0 var(--abstand-3);
		border: 0;
		border-radius: var(--radius-pille);
		background: var(--flaeche-zart)
			url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8'%3E%3Cpath d='M1 1l5 5 5-5' fill='none' stroke='%230b4a50' stroke-width='2'/%3E%3C/svg%3E")
			no-repeat right 12px center;
		color: var(--text);
		font: inherit;
		font-size: var(--text-klein);
		font-weight: 700;
		cursor: pointer;
	}
	.jahr select {
		background-color: var(--navigation);
		color: #fff;
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8'%3E%3Cpath d='M1 1l5 5 5-5' fill='none' stroke='%23fff' stroke-width='2'/%3E%3C/svg%3E");
		font-size: 1rem;
	}
	.pille select:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.finden {
		margin-left: auto;
		width: 340px;
		min-width: 0;
	}
	.finden :global(input) {
		border-radius: var(--radius-pille);
		background: var(--flaeche-zart);
		border-color: transparent;
	}
	/* Am Handy teilen sich Jahr, Blatt und Suche die Breite. */
	@media (max-width: 639px) {
		.wege {
			flex-wrap: wrap;
			gap: 4px;
			border-radius: var(--radius-gross, 20px);
		}
		.pille {
			flex: 1 1 0;
			min-width: 0;
		}
		.pille select {
			width: 100%;
			min-width: 0;
			text-overflow: ellipsis;
		}
		.finden {
			flex: 1 0 100%;
			width: auto;
			margin-left: 0;
		}
	}
</style>
