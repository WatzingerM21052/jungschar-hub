<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from './Icon.svelte';
	import TestdatenHinweis from './TestdatenHinweis.svelte';
	import { ansichtVon, konten } from '#lib/demo/konten.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { leiste, leisteUmschalten } from '#lib/shell/leiste.svelte.ts';
	import { wortschatz } from '../wortschatz';

	/** `pc`: Variante für die Inhaltsspalte ab 960 px, sonst die Handy-Kopfleiste. */
	let { pc = false }: { pc?: boolean } = $props();

	const aus = $derived(leiste.modus === 'aus');
	// Der Testdaten-Hinweis steht in der offenen Leiste; in der Icon-Leiste ist dafür kein Platz.
	const mitHinweis = $derived(!pc || leiste.modus !== 'offen');
</script>

<!--
	Gemeinsame Kopfleiste (Brief §5.3, Rework P2/P3): kein Kontoname. Rechts
	vorerst nur Hilfe & Schutz als Icon-Knopf; P4/P5 setzen Glocke und
	Profilbild hierher. Die Wortmarke führt wie in der Seitenleiste zur
	Startseite des Kontos (Leitung: Leitungsraum).
	Am PC sitzt links der Knopf „Navigation“, der die Seitenleiste aus- und
	einblendet. Die Wortmarke steht dort nur, wenn die Leiste aus ist; der
	Testdaten-Hinweis immer dann, wenn die Leiste nicht offen ist (die
	Icon-Leiste hat keinen Platz dafür, Standard von 960 bis 1199 px). Jede Variante blendet sich bei der jeweils
	anderen Breite selbst aus, damit sie direkt im Fluss steht und wirklich klebt.
-->
<header class="kopfleiste" class:pc class:handy={!pc}>
	{#if pc}
		<button
			type="button"
			class="icon-knopf"
			aria-label={aus ? 'Navigation einblenden' : 'Navigation ausblenden'}
			title={aus ? 'Navigation einblenden' : 'Navigation ausblenden'}
			aria-expanded={!aus}
			aria-controls={aus ? undefined : 'hauptnavigation'}
			onclick={leisteUmschalten}
		>
			<Icon name="panel-left" groesse={22} />
		</button>
	{/if}
	{#if mitHinweis}
		<div class="marke">
			{#if !pc || aus}
				<a
					class="wortmarke"
					href={resolve(konten[ansichtVon(demo.hauptrolle, demo.ichId, demo.kontoId)].start)}
					>Jungschar-Hub</a
				>
			{/if}
			<TestdatenHinweis />
		</div>
	{/if}
	<a
		class="icon-knopf hilfe"
		href={resolve('/hilfe')}
		aria-label={wortschatz.hilfe.name}
		title={wortschatz.hilfe.name}
	>
		<Icon name="hilfe" groesse={22} />
	</a>
</header>

<style>
	.kopfleiste {
		/* Bündig am oberen Rand, volle Breite (Spez. §1.1). */
		position: sticky;
		top: 0;
		z-index: 9;
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 56px;
		padding: calc(6px + env(safe-area-inset-top, 0px)) 16px 6px;
		background: var(--navigation);
	}
	.kopfleiste.pc {
		display: none;
		padding: 6px var(--abstand-4);
	}
	@media (min-width: 960px) {
		.kopfleiste.handy {
			display: none;
		}
		.kopfleiste.pc {
			display: flex;
		}
	}
	/*
	 * Wortmarke und Testdaten-Badge nebeneinander (Review P2, I2). Der Abstand von
	 * 12 px ist größer als die Trefferfläche des Badges nach links (4 px), so
	 * überlappen sich die beiden Klickziele nicht.
	 */
	.marke {
		display: flex;
		flex-direction: row;
		align-items: center;
		gap: var(--abstand-3);
		min-width: 0;
	}
	.wortmarke {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		white-space: nowrap;
		font-family: var(--schrift-anzeige);
		font-size: 20px;
		line-height: 1.2;
		color: var(--navigation-text);
		text-decoration: none;
		border-radius: var(--radius-knopf);
	}
	.wortmarke:focus-visible {
		outline: 2px solid var(--akzent-text);
		outline-offset: 2px;
	}
	.icon-knopf {
		width: 44px;
		height: 44px;
		flex-shrink: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0;
		border: 0;
		border-radius: var(--radius-knopf);
		background: none;
		color: var(--navigation-text);
		cursor: pointer;
	}
	.icon-knopf:hover,
	.icon-knopf:focus-visible {
		background: color-mix(in srgb, var(--navigation-text) 15%, transparent);
	}
	.icon-knopf:focus-visible {
		outline: 2px solid var(--akzent-text);
		outline-offset: 2px;
	}
	.hilfe {
		margin-left: auto;
	}
</style>
