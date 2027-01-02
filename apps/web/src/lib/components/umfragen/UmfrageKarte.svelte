<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import { abstimmen, umfrageLoeschen, umfrageVorbei } from '#lib/demo/umfragen.svelte.ts';
	import { formatTag, mehrzahl } from '#lib/format.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { getippt, type Umfrage } from '#lib/umfragen.ts';

	/* Eine Umfrage (Entscheidung 0052): Antippen stimmt ab, danach stehen die Balken da. */
	let { umfrage: u }: { umfrage: Umfrage } = $props();
	const uid = $props.id();
	const vorbei = $derived(umfrageVorbei(u));
	const darf = $derived(u.bekommt && !vorbei);
	const anteil = (id: string) =>
		u.stimmen ? Math.round(((u.zahlen?.[id] ?? 0) / u.stimmen) * 100) : 0;

	let laeuft = $state(false);
	async function tippen(id: string) {
		if (laeuft) return;
		laeuft = true;
		const fehler = await abstimmen(u, getippt(u, id));
		laeuft = false;
		if (fehler) melden(fehler);
	}
	let loeschenOffen = $state(false);
</script>

<article class="umfrage" aria-labelledby="frage-{uid}">
	<header>
		<div>
			<h3 id="frage-{uid}">{u.frage}</h3>
			<p class="leise">
				{vorbei ? 'Beendet' : `Bis ${formatTag(`${u.bis}T12:00`)}`} · {u.gruppen.join(
					', '
				)}{#if u.stimmen !== null}
					· {mehrzahl(u.stimmen, 'Stimme', 'Stimmen')}{/if}
			</p>
		</div>
		{#if u.leitung}
			<MehrMenue
				bezeichnung={u.frage}
				eintraege={[
					{ text: 'Löschen', icon: 'trash', gefahr: true, aktion: () => (loeschenOffen = true) }
				]}
			/>
		{/if}
	</header>
	<ul>
		{#each u.antworten as a (a.id)}
			{@const ich = u.meine.includes(a.id)}
			<li>
				{#snippet inhalt()}
					{#if u.zahlen}<span class="balken" style:width="{anteil(a.id)}%"></span>{/if}
					{#if darf}<span class="punkt" class:eckig={u.mehrfach} aria-hidden="true"
							>{#if ich}<Icon name="check" groesse={14} />{/if}</span
						>{/if}
					<span class="text">{a.text}</span>
					{#if u.zahlen}<span class="zahl"
							>{u.zahlen[a.id] ?? 0}<span class="unsichtbar"> Stimmen</span></span
						>{/if}
				{/snippet}
				{#if darf}
					<button
						type="button"
						class="antwort"
						class:ich
						aria-pressed={ich}
						disabled={laeuft}
						onclick={() => void tippen(a.id)}>{@render inhalt()}</button
					>
				{:else}
					<div class="antwort" class:ich>{@render inhalt()}</div>
				{/if}
			</li>
		{/each}
	</ul>
	{#if darf && u.mehrfach}<p class="leise">Mehrere möglich</p>{/if}
</article>

<Bestaetigung
	bind:offen={loeschenOffen}
	titel="Umfrage löschen?"
	bestaetigenText="Ja, löschen"
	gefaehrlich
	rueckmeldung="loeschen"
	absenden={() => umfrageLoeschen(u)}
	onbestaetigen={() => {}}
>
	Auch alle Stimmen sind dann weg.
</Bestaetigung>

<style>
	.umfrage {
		display: grid;
		gap: var(--abstand-3);
		padding: var(--abstand-4);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
	}
	header {
		display: flex;
		align-items: start;
		justify-content: space-between;
		gap: var(--abstand-2);
	}
	h3,
	p,
	ul {
		margin: 0;
	}
	h3 {
		font-size: var(--text-h3);
		overflow-wrap: anywhere;
	}
	.leise {
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	ul {
		display: grid;
		gap: var(--abstand-2);
		padding: 0;
		list-style: none;
	}
	.antwort {
		position: relative;
		isolation: isolate;
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		box-sizing: border-box;
		width: 100%;
		min-height: 48px;
		padding: var(--abstand-2) var(--abstand-3);
		overflow: hidden;
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: none;
		color: var(--text);
		font: inherit;
		text-align: left;
	}
	button.antwort {
		cursor: pointer;
	}
	button.antwort:hover {
		border-color: var(--akzent);
	}
	button.antwort:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.antwort.ich {
		border-color: var(--akzent);
		font-weight: 700;
	}
	.balken {
		position: absolute;
		z-index: -1;
		inset: 0 auto 0 0;
		background: var(--akzent-hell);
		transition: width 0.4s ease;
	}
	.punkt {
		display: grid;
		flex: none;
		place-items: center;
		box-sizing: border-box;
		width: 22px;
		height: 22px;
		border: 2px solid var(--text-leise);
		border-radius: 50%;
		background: var(--flaeche);
	}
	.punkt.eckig {
		border-radius: 6px;
	}
	.text {
		flex: 1;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.zahl {
		font-variant-numeric: tabular-nums;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}
	@media (prefers-reduced-motion: reduce) {
		.balken {
			transition: none;
		}
	}
</style>
