<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { hervorgehoben, type SuchBlock, type SuchTreffer } from '#lib/suche/treffer.ts';

	/*
	 * Treffer in Blöcken, Inhalt einer Listbox: für die Suche im Kopf und für
	 * „Was möchtest du tun?“. Der Fokus bleibt im Suchfeld, `aktiv` ist der
	 * Treffer, den Enter öffnet.
	 */
	let {
		bloecke,
		wort,
		aktiv = $bindable(),
		uid,
		onwahl
	}: {
		bloecke: SuchBlock[];
		wort: string;
		aktiv: number;
		/** Vorsilbe der Kennungen, Treffer heißen `{uid}-o{Nummer}`. */
		uid: string;
		onwahl: (t: SuchTreffer) => void;
	} = $props();

	const treffer = $derived(bloecke.flatMap((b) => b.treffer));
</script>

{#each bloecke as b, n (b.titel)}
	<div role="group" aria-labelledby="{uid}-g{n}">
		<div class="block" id="{uid}-g{n}" role="presentation">
			{b.titel}{#if b.gesamt > b.treffer.length}
				<span class="mehr">{b.treffer.length} von {b.gesamt}</span>{/if}
		</div>
		{#each b.treffer as t (t.id)}
			{@const [vor, mitte, nach] = hervorgehoben(t.titel, wort)}
			{@const i = treffer.indexOf(t)}
			<div
				id="{uid}-o{i}"
				data-nr={i}
				class={['option', { aktiv: i === aktiv }]}
				role="option"
				tabindex="-1"
				aria-selected={i === aktiv}
				onpointerdown={(e) => e.preventDefault()}
				onpointermove={() => (aktiv = i)}
				onclick={() => onwahl(t)}
				onkeydown={() => {}}
			>
				<Icon name={t.icon} groesse={20} />
				<span class="text"
					><strong
						>{vor}{#if mitte}<mark>{mitte}</mark>{/if}{nach}</strong
					><span>{t.unter}</span></span
				>
			</div>
		{/each}
	</div>
{/each}

<style>
	.block {
		display: flex;
		justify-content: space-between;
		gap: var(--abstand-3);
		padding: var(--abstand-2) var(--abstand-3) 2px;
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.mehr {
		font-weight: 400;
		letter-spacing: 0;
		text-transform: none;
	}
	.option {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 48px;
		padding: 2px var(--abstand-3);
		border-radius: var(--radius-klein);
		cursor: pointer;
	}
	.option :global(svg) {
		flex: none;
		color: var(--akzent);
	}
	.option.aktiv {
		background: var(--akzent-hell);
	}
	.text {
		display: flex;
		flex-direction: column;
		min-width: 0;
		font-size: var(--text-klein);
		line-height: 1.3;
		color: var(--text-leise);
		overflow-wrap: anywhere;
	}
	.text strong {
		font-size: var(--text-lesen);
		font-weight: 500;
		color: var(--text);
	}
	mark {
		background: none;
		color: inherit;
		font-weight: 700;
		text-decoration: underline;
		text-decoration-color: var(--farbe-petrol-500);
		text-decoration-thickness: 2px;
		text-underline-offset: 3px;
	}
</style>
