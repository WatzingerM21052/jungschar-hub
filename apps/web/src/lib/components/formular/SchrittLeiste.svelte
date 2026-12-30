<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import type { SchrittAnsicht, SchrittStand } from '#lib/schritte.svelte.ts';

	/*
	 * Die Teile eines langen Formulars (30.12., Variante A): am PC links als
	 * Liste, schmal eine Zeile „Wann und wo · 2 von 5“, die beim Antippen
	 * dieselbe Liste zeigt.
	 */
	let {
		lauf,
		offen = $bindable(false),
		onwahl
	}: { lauf: SchrittAnsicht; offen?: boolean; onwahl: (nr: number) => void } = $props();

	const uid = $props.id();
	const ANSAGE: Record<SchrittStand, string> = {
		aktiv: '',
		offen: '',
		gesperrt: '',
		erledigt: 'erledigt',
		fehlt: 'hier fehlt noch etwas'
	};
</script>

<div class="leiste">
	<button
		type="button"
		class="zeile"
		aria-expanded={offen}
		aria-controls="teile-{uid}"
		onclick={() => (offen = !offen)}
	>
		<span class="wo"
			><b>{lauf.aktiv.titel}</b><Icon name={offen ? 'chevron-up' : 'chevron-down'} groesse={16} />
			<span class="zahl">{lauf.nr + 1} von {lauf.teile.length}</span></span
		>
		<span class="striche" aria-hidden="true">
			{#each lauf.teile as t, i (t.id)}<i class:an={i <= lauf.nr}></i>{/each}
		</span>
	</button>
	<nav id="teile-{uid}" class:offen aria-label="Teile des Formulars">
		<ol>
			{#each lauf.teile as t, i (t.id)}
				{@const stand = lauf.stand(i)}
				<li>
					<button
						type="button"
						class={stand}
						aria-current={i === lauf.nr ? 'step' : undefined}
						disabled={stand === 'gesperrt'}
						onclick={() => onwahl(i)}
					>
						<span class="marke" aria-hidden="true"
							>{#if stand === 'erledigt'}<Icon
									name="check"
									groesse={14}
								/>{:else if stand === 'fehlt'}!{:else}{i + 1}{/if}</span
						>
						<span class="worte"
							>{t.titel}{#if ANSAGE[stand]}<span class="unsichtbar">, {ANSAGE[stand]}</span>{/if}
							{#if t.info && stand === 'erledigt'}<small
									>{#each t.info.split(' · ') as s, n (n)}{n ? ' · ' : ''}<span class="stueck"
											>{s}</span
										>{/each}</small
								>{:else if t.freiwillig}<small>alles freiwillig</small>{/if}</span
						>
					</button>
				</li>
			{/each}
		</ol>
	</nav>
</div>

<style>
	.leiste {
		flex: none;
		width: 226px;
		padding-right: var(--abstand-4);
		border-right: 1px solid var(--farbe-linie);
		overflow-y: auto;
	}
	button {
		border: 0;
		background: none;
		color: var(--text);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.zeile {
		display: none;
	}
	ol {
		display: grid;
		gap: var(--abstand-1);
		margin: 0;
		padding: 3px;
		list-style: none;
	}
	li button {
		display: flex;
		align-items: center;
		gap: 10px;
		width: 100%;
		min-height: 48px;
		padding: 6px 10px;
		border-radius: var(--radius-knopf);
		font-size: var(--text-mittel);
		font-weight: 500;
		line-height: 1.3;
	}
	li button:hover:not(:disabled) {
		background: var(--flaeche-zart);
	}
	li button:disabled {
		color: var(--text-leise);
		cursor: default;
	}
	li button[aria-current] {
		background: var(--akzent-hell);
		font-weight: 700;
	}
	button:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 0;
	}
	.marke {
		flex: none;
		display: grid;
		place-items: center;
		width: 24px;
		height: 24px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: 50%;
		background: var(--flaeche);
		color: var(--text-leise);
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.erledigt .marke {
		border-color: var(--erfolg-rand);
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
	}
	.fehlt .marke {
		border-color: var(--warnung-rand);
		background: var(--warnung-flaeche);
		color: var(--warnung);
	}
	.worte {
		min-width: 0;
		overflow-wrap: anywhere;
	}
	/* Kurzinfo: höchstens zwei Zeilen, der Rest steht im Teil selbst. */
	/* „6–12 J.“ bleibt beisammen, umgebrochen wird zwischen den Angaben. */
	.stueck {
		display: inline-block;
		max-width: 100%;
	}
	small {
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		overflow: hidden;
		font-size: var(--text-klein);
		font-weight: 400;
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
	@media (max-width: 799px) {
		.leiste {
			position: relative;
			width: auto;
			padding: 0;
			border: 0;
			overflow: visible;
		}
		.zeile {
			display: block;
			width: 100%;
			min-height: 44px;
			padding: 0 0 var(--abstand-2);
			font-size: var(--text-mittel);
		}
		.wo {
			display: flex;
			align-items: center;
			gap: var(--abstand-1);
			margin-bottom: 6px;
		}
		.zahl {
			margin-left: auto;
			color: var(--text-leise);
			font-variant-numeric: tabular-nums;
		}
		.striche {
			display: grid;
			grid-auto-flow: column;
			grid-auto-columns: 1fr;
			gap: 5px;
		}
		.striche i {
			height: 5px;
			border-radius: var(--radius-pille);
			background: var(--farbe-linie);
			transition: background-color 0.2s;
		}
		.striche i.an {
			background: var(--akzent);
		}
		nav {
			display: none;
			position: absolute;
			z-index: 2;
			inset: 100% 0 auto;
			max-height: 50dvh;
			padding: var(--abstand-1);
			border: 1px solid var(--farbe-linie);
			border-radius: var(--radius-mittel);
			background: var(--flaeche);
			box-shadow: var(--schatten-schwebend);
			overflow-y: auto;
		}
		nav.offen {
			display: block;
		}
	}
</style>
