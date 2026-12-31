<script lang="ts">
	import { resolve } from '$app/paths';
	import { aktionstag } from '#lib/aktionstag.ts';
	import Icon from '#lib/components/Icon.svelte';
	import type { AktionDetail } from '#lib/demo/aktionen.ts';
	import { darfLagerSehen } from '#lib/demo/lagerplanAktionen.svelte.ts';
	import { jetztLokal } from '#lib/demo/minisAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';

	/*
	 * Karte „Heute“ (0033), nur am Tag der Aktion. Familien sehen Treffpunkt und
	 * was mitkommt, die Leitung kommt zur Anmeldeliste und zu den Notfallkarten.
	 * Notfalldaten stehen hier nie, sie öffnet man wie sonst einzeln.
	 */
	let { aktion, liste }: { aktion: AktionDetail; /** Weg zur Anmeldeliste. */ liste?: string } =
		$props();

	let jetzt = $state(jetztLokal());
	$effect(() => {
		const uhr = setInterval(() => (jetzt = jetztLokal()), 30_000);
		return () => clearInterval(uhr);
	});
	const tag = $derived(aktionstag(aktion, jetzt));
	const programm = $derived(
		aktion.art === 'lager' && darfLagerSehen() && !!demo.lagerplaene[aktion.id]
	);
	const uid = $props.id();
</script>

{#if tag}
	<section
		class={['heute', { mitWegen: liste || tag.lage === 'vorher' }]}
		aria-labelledby="{uid}-t"
	>
		<div class="was">
			<p class="ober"><span class="marke">{tag.marke}</span>{tag.zeile}</p>
			<h2 id="{uid}-t">{tag.gross}</h2>
			{#if tag.danach}<p class="danach">{tag.danach}</p>{/if}
		</div>
		{#if liste}
			<div class="wege">
				{#if programm}
					<a href={resolve('/aktionen/[id]/programm', { id: aktion.id })}
						><Icon name="calendar-clock" groesse={18} />Programm</a
					>
				{/if}
				{#if liste === 'hier'}
					<a href="#anmeldeliste-titel"><Icon name="users" groesse={18} />Anmeldeliste</a>
				{:else}
					<a href={resolve('/leitung/aktionen')}><Icon name="users" groesse={18} />Anmeldeliste</a>
				{/if}
				<a href={resolve('/leitung/gruppe')}
					><Icon name="heart-pulse" groesse={18} />Notfallkarten</a
				>
			</div>
		{:else if tag.lage === 'vorher' && aktion.mitbringen.length}
			<div class="mit">
				<h3>Mitbringen</h3>
				<ul>
					{#each new Set(aktion.mitbringen) as ding (ding)}<li>{ding}</li>{/each}
				</ul>
			</div>
		{/if}
		{#if tag.schritte}
			<div class="stand" aria-hidden="true">
				{#each { length: tag.schritte.alle }, i (i)}<i class:an={i < tag.schritte.bisher}
					></i>{/each}
			</div>
		{/if}
	</section>
{/if}

<style>
	.heute {
		container-type: inline-size;
		display: grid;
		gap: var(--abstand-3);
		margin-bottom: var(--abstand-3);
		padding: var(--abstand-4);
		border-radius: var(--radius-gross);
		background: linear-gradient(
			160deg,
			var(--navigation),
			color-mix(in srgb, var(--navigation) 70%, var(--akzent))
		);
		color: var(--navigation-text);
	}
	.was {
		display: grid;
		gap: 6px;
		min-width: 0;
	}
	p,
	h2,
	h3 {
		margin: 0;
	}
	.ober {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px 10px;
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.marke {
		padding: 3px 12px;
		border-radius: var(--radius-pille);
		background: var(--hinweis);
		color: var(--auf-hinweis);
	}
	h2 {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: clamp(24px, 4vw, 32px);
		line-height: 1.12;
		overflow-wrap: anywhere;
	}
	.danach {
		color: var(--navigation-leise);
		overflow-wrap: anywhere;
	}
	h3 {
		font-size: var(--text-klein);
	}
	.mit,
	.mit ul,
	.wege {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.mit h3 {
		width: 100%;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li {
		padding: 5px 12px;
		border-radius: var(--radius-knopf);
		background: rgb(255 255 255 / 0.12);
		font-size: var(--text-klein);
		overflow-wrap: anywhere;
	}
	.wege a {
		flex: 1 1 auto;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid rgb(255 255 255 / 0.32);
		border-radius: var(--radius-knopf);
		background: rgb(255 255 255 / 0.12);
		color: inherit;
		font-weight: 700;
		text-decoration: none;
	}
	.wege a:hover {
		background: rgb(255 255 255 / 0.22);
	}
	.wege a:focus-visible {
		outline: 3px solid currentColor;
		outline-offset: 2px;
	}
	.stand {
		display: flex;
		gap: 5px;
	}
	.stand i {
		flex: 1;
		height: 5px;
		border-radius: var(--radius-pille);
		background: rgb(255 255 255 / 0.24);
	}
	.stand i.an {
		background: var(--hinweis);
	}
	@media (min-width: 960px) {
		.heute {
			padding: var(--abstand-5);
			align-items: center;
		}
		.mitWegen {
			grid-template-columns: minmax(0, 1fr) auto;
			gap: var(--abstand-3) var(--abstand-5);
		}
		.mit {
			max-width: 420px;
		}
		.stand {
			grid-column: 1 / -1;
		}
	}
	@media print {
		.heute {
			display: none;
		}
	}
</style>
