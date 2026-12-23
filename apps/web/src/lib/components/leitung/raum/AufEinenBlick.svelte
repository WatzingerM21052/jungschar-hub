<script lang="ts">
	import { resolve } from '$app/paths';
	import Karte from './Karte.svelte';
	import { kennzahlen } from '#lib/demo/leitungsraum.svelte.ts';

	/* Bis zu vier Kennzahlen, jede führt zu ihrer Seite. */
	let { heute }: { heute: string } = $props();
	const liste = $derived(kennzahlen(heute));
</script>

<Karte titel="Auf einen Blick" frei>
	<ul>
		{#each liste as k (k.id)}
			<li>
				<a href={resolve(k.pfad as '/')}>
					<span class="titel">{k.titel}</span>
					<span class="reihe">
						<span class="zahl"
							>{k.zahl}{#if k.von}<small>{k.von}</small>{/if}</span
						>
						{#if k.saeulen}
							<span class="saeulen" aria-hidden="true">
								{#each k.saeulen as s, i (i)}
									<i
										class={{ leer: s === null }}
										style:height="{s === null ? 4 : Math.max(4, s * 0.3)}px"
									></i>
								{/each}
							</span>
						{/if}
					</span>
					{#if k.balken !== undefined}
						<span class="balken" aria-hidden="true"><i style:width="{k.balken}%"></i></span>
					{/if}
					<span class="unter">{k.unter}</span>
				</a>
			</li>
		{/each}
	</ul>
</Karte>

<style>
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 10px;
	}
	@container (min-width: 640px) {
		ul {
			grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
		}
	}
	a {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		box-sizing: border-box;
		height: 100%;
		padding: 14px;
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: 20px;
		color: var(--text);
		text-decoration: none;
	}
	a:hover {
		border-color: var(--akzent);
	}
	.titel {
		font-size: var(--text-mittel);
		font-weight: 700;
	}
	.reihe {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: var(--abstand-2);
	}
	.zahl {
		font-family: var(--schrift-anzeige);
		font-size: 32px;
		line-height: 1.05;
		white-space: nowrap;
	}
	.zahl small {
		margin-left: 6px;
		font-size: 18px;
		color: var(--text-leise);
	}
	.unter {
		font-size: var(--text-klein);
		line-height: 1.35;
		color: var(--text-leise);
	}
	.saeulen {
		display: flex;
		align-items: flex-end;
		gap: 4px;
		height: 30px;
	}
	@container (max-width: 310px) {
		.saeulen {
			display: none;
		}
	}
	.saeulen i {
		width: 10px;
		border-radius: 3px;
		background: color-mix(in srgb, var(--akzent) 45%, var(--flaeche));
	}
	.saeulen i:last-child {
		background: var(--akzent);
	}
	.saeulen i.leer {
		background: var(--farbe-linie);
	}
	.balken {
		height: 8px;
		border-radius: 9px;
		background: var(--farbe-linie);
		overflow: hidden;
	}
	.balken i {
		display: block;
		height: 100%;
		border-radius: 9px;
		background: var(--erfolg);
	}
</style>
