<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import {
		EINHEITEN,
		HOECHSTENS_ERINNERUNGEN,
		STUNDE,
		TAG,
		VORGABEN,
		eigeneZeit,
		vorherText,
		zerlegen,
		type Einheit
	} from '#lib/benachrichtigung/modell.ts';

	/*
	 * Wann erinnern (User 24.12.): bis zu zwei Zeiten, jede aus fertigen Vorgaben
	 * oder als eigene Zeit mit Zahl und Einheit. Gespeichert wird sofort; eine
	 * ungültige eigene Zeit wartet mit einem Hinweis, bis sie stimmt.
	 */
	let {
		id,
		wofuer,
		zeiten,
		onaendern
	}: { id: string; wofuer: string; zeiten: number[]; onaendern: (zeiten: number[]) => void } =
		$props();

	type Eigen = { zahl: number | null; einheit: Einheit };
	let eigen = $state<Record<number, Eigen | undefined>>({});
	const istVorgabe = (min: number) => (VORGABEN as readonly number[]).includes(min);
	const eigenBei = (i: number): Eigen | undefined =>
		eigen[i] ?? (istVorgabe(zeiten[i]) ? undefined : zerlegen(zeiten[i]));

	const optionen = [
		...VORGABEN.map((m) => ({ wert: String(m), text: vorherText(m) })),
		{ wert: 'eigene', text: 'Eigene Zeit' }
	];
	const setzen = (i: number, min: number) => onaendern(zeiten.map((z, n) => (n === i ? min : z)));

	function waehlen(i: number, wert: string) {
		if (wert === 'eigene') eigen[i] = zerlegen(zeiten[i]);
		else {
			eigen[i] = undefined;
			setzen(i, Number(wert));
		}
	}
	function eigeneSetzen(i: number, teil: Partial<Eigen>) {
		const neu = { ...eigenBei(i)!, ...teil };
		eigen[i] = neu;
		const min = eigeneZeit(neu.zahl, neu.einheit);
		if (min !== undefined) setzen(i, min);
	}
	function weg(i: number) {
		eigen = {};
		onaendern(zeiten.filter((_, n) => n !== i));
	}
	const dazu = () => onaendern([...zeiten, zeiten.includes(2 * STUNDE) ? TAG : 2 * STUNDE]);
</script>

<ul class="zeiten" aria-label="Erinnerungen: {wofuer}">
	{#each zeiten as min, i (i)}
		{@const e = eigenBei(i)}
		{@const name = `${i + 1}. Erinnerung, ${wofuer}`}
		<li>
			<div class="wahl">
				<Klappwahl
					art="feld"
					icon="clock"
					aria-label={name}
					{optionen}
					wert={e ? 'eigene' : String(min)}
					onwahl={(w) => waehlen(i, w)}
				/>
			</div>
			{#if e}
				{@const falsch = eigeneZeit(e.zahl, e.einheit) === undefined}
				<div class="eigen">
					<input
						type="number"
						inputmode="numeric"
						min="1"
						step="1"
						aria-label="Wie lange vorher, {name}"
						aria-invalid={falsch}
						aria-describedby={falsch ? `${id}-${i}-fehler` : undefined}
						value={e.zahl}
						oninput={(ev) =>
							eigeneSetzen(i, {
								zahl: Number.isNaN(ev.currentTarget.valueAsNumber)
									? null
									: ev.currentTarget.valueAsNumber
							})}
					/>
					<div class="einheit">
						<Klappwahl
							art="feld"
							aria-label="Einheit, {name}"
							listeMinBreite={120}
							optionen={EINHEITEN.map((x) => ({ wert: x.id, text: x.viele }))}
							wert={e.einheit}
							onwahl={(w) => eigeneSetzen(i, { einheit: w as Einheit })}
						/>
					</div>
					<span>vorher</span>
				</div>
				{#if falsch}
					<p class="fehler" id="{id}-{i}-fehler">
						Bitte eine ganze Zahl eingeben, höchstens 4 Wochen (28 Tage).
					</p>
				{/if}
			{/if}
			{#if zeiten.length > 1}
				<button type="button" class="weg" aria-label="{name} entfernen" onclick={() => weg(i)}
					><Icon name="x" groesse={18} /></button
				>
			{/if}
		</li>
	{/each}
</ul>
{#if zeiten.length < HOECHSTENS_ERINNERUNGEN}
	<button type="button" class="dazu" onclick={dazu}
		><Icon name="plus" groesse={16} />Zweite Erinnerung</button
	>
{/if}

<style>
	.zeiten {
		display: grid;
		gap: var(--abstand-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
	}
	.wahl {
		flex: 1 1 200px;
		max-width: 280px;
	}
	.eigen {
		order: 1;
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
	}
	@media (min-width: 720px) {
		.eigen {
			order: 0;
		}
	}
	.einheit {
		width: 128px;
	}
	input {
		box-sizing: border-box;
		width: 76px;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-knopf);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
	}
	input[aria-invalid='true'] {
		border-color: var(--warnung);
	}
	.fehler {
		order: 2;
		flex-basis: 100%;
		margin: 0;
		color: var(--warnung);
		font-size: var(--text-klein);
	}
	.weg,
	.dazu {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 44px;
		border: 0;
		background: none;
		color: var(--akzent);
		font: inherit;
		font-size: var(--text-mittel);
		font-weight: 700;
		cursor: pointer;
	}
	.weg {
		justify-content: center;
		width: 44px;
		color: var(--text-leise);
	}
	.dazu {
		justify-self: start;
		padding: 0;
	}
	.dazu:hover {
		text-decoration: underline;
	}
</style>
