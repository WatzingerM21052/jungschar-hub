<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		titel,
		untertitel,
		ueber,
		aktionen,
		info
	}: {
		titel: string;
		untertitel?: string;
		ueber?: string;
		aktionen?: Snippet;
		/** ⓘ direkt hinter dem Titel (Design-Runde B2), außerhalb der Überschrift. */
		info?: Snippet;
	} = $props();
</script>

<header class="seitenkopf">
	<div class="text">
		{#if ueber}<span class="ueber">{ueber}</span>{/if}
		{#if info}
			<div class="titelzeile">
				<h1>{titel}</h1>
				{@render info()}
			</div>
		{:else}
			<h1>{titel}</h1>
		{/if}
		{#if untertitel}<p>{untertitel}</p>{/if}
	</div>
	{#if aktionen}<div class="aktionen">{@render aktionen()}</div>{/if}
</header>

<style>
	.seitenkopf {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-3) var(--abstand-5);
		justify-content: space-between;
		align-items: flex-end;
		padding-bottom: var(--abstand-5);
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		min-width: 0;
	}
	.ueber {
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--akzent);
	}
	.titelzeile {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
	}
	h1 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: clamp(30px, 4.5vw, 42px);
		line-height: 1.05;
	}
	p {
		margin: 0;
		color: var(--text-leise);
		max-width: 60ch;
	}
	.aktionen {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
</style>
