<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import type { Zeit } from '#lib/minis/kirchenjahr.ts';
	import { farbStil } from './farben.ts';
	import type { Kennzahl } from './kennzahl.ts';
	import { ausgabeJahr, ausgabeZeitraum } from './text.ts';

	/*
	 * Kopf C „Kalenderblatt“ (User 5.12., Entwurf NGg1SZgUUqWHuLPANVHuPg,
	 * wählbar seit 6.12.): hell und ruhig, die Farbe der Zeit nur als
	 * Lesebändchen links. Die Pläne als Registerkarten darüber (`register`),
	 * die Werkzeuge rechts neben dem Titel, darunter Suche und kleine Kästchen
	 * (noch zu besetzen, Gruß).
	 */
	let {
		titel,
		beginn,
		ende,
		anzahl,
		zeit,
		gruss,
		entwurf = false,
		titelId,
		kennzahlen,
		register,
		werkzeug,
		suche
	}: {
		titel: string;
		beginn: string;
		ende: string;
		anzahl: number;
		zeit: Zeit;
		gruss?: string;
		entwurf?: boolean;
		titelId: string;
		kennzahlen: Kennzahl[];
		register?: Snippet;
		werkzeug: Snippet;
		suche?: Snippet;
	} = $props();
</script>

<header class="kalenderblatt" style={farbStil(zeit)}>
	{#if register}<div class="register">{@render register()}</div>{/if}
	<div class="blatt" class:entwurf>
		<span class="baendchen" aria-hidden="true"></span>
		<div class="oben">
			<div class="titel-block">
				<span class="ueber"
					>Minis-Plan {ausgabeJahr(beginn, ende)}{#if entwurf}<span class="entwurf-marke"
							>Entwurf</span
						>{/if}</span
				>
				<h2 class="titel" id={titelId}>{titel}</h2>
				<p class="zeitraum">{ausgabeZeitraum(beginn, ende, anzahl)}</p>
			</div>
			<div class="werkzeug">{@render werkzeug()}</div>
		</div>
		<div class="unten">
			{#if suche}<div class="suche">{@render suche()}</div>{/if}
			{#each kennzahlen as k (k.id)}
				<div class="kaestchen ton-{k.ton ?? 'still'}">
					<span class="etikett">{k.etikett}</span>
					{#if k.sprung}
						<button type="button" class="wert sprung" onclick={k.sprung.aktion}
							>{#if k.ton === 'offen'}<Icon name="circle-alert" groesse={15} />{/if}{k.wert}</button
						>
					{:else}
						<span class="wert"
							>{#if k.ton === 'gut'}<Icon name="circle-check" groesse={15} />{/if}{k.wert}</span
						>
					{/if}
				</div>
			{/each}
			{#if gruss}
				<div class="kaestchen">
					<span class="etikett">Gut zu wissen</span>
					<span class="wert">{gruss}</span>
				</div>
			{/if}
		</div>
	</div>
</header>

<style>
	.kalenderblatt {
		display: flex;
		flex-direction: column;
	}
	.register {
		display: flex;
		align-items: flex-end;
		gap: 4px;
		flex-wrap: wrap;
		padding: var(--abstand-2) var(--abstand-4) 0 calc(var(--abstand-5) + 8px);
	}
	.blatt {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-4);
		padding: var(--abstand-5) var(--abstand-5) var(--abstand-4) calc(var(--abstand-5) + 20px);
		border-top: 1px solid var(--farbe-linie);
		border-bottom: 1px solid var(--farbe-linie);
		background: var(--flaeche);
	}
	.blatt.entwurf {
		background: repeating-linear-gradient(
			-45deg,
			var(--flaeche) 0 10px,
			color-mix(in srgb, var(--l-flaeche) 6%, var(--flaeche)) 10px 14px
		);
	}
	.baendchen {
		position: absolute;
		left: 20px;
		top: -6px;
		width: 14px;
		height: 104px;
		background: var(--l-flaeche);
		box-shadow: inset 0 0 0 1px var(--l-rand);
		clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 88%, 0 100%);
	}
	.oben {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		justify-content: space-between;
		gap: var(--abstand-3) var(--abstand-5);
	}
	.titel-block {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
		padding-left: var(--abstand-3);
	}
	.ueber {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--zweit-text);
	}
	.entwurf-marke {
		padding: 1px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--hinweis-flaeche);
		color: var(--text);
		letter-spacing: 0.04em;
	}
	.titel {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: clamp(28px, 4vw, 36px);
		line-height: 1.05;
		overflow-wrap: anywhere;
	}
	.zeitraum {
		margin: 0;
		font-size: var(--text-lesen);
		color: var(--text-leise);
	}
	.werkzeug {
		min-width: 0;
		max-width: 100%;
	}
	.unten {
		display: flex;
		flex-wrap: wrap;
		align-items: stretch;
		gap: var(--abstand-2) var(--abstand-3);
	}
	.suche {
		flex: 3 1 300px;
		min-width: 0;
	}
	.kaestchen {
		flex: 1 1 150px;
		min-width: 150px;
		max-width: 300px;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		justify-content: center;
		gap: 2px;
		padding: 10px 16px;
		border: 1px solid var(--farbe-linie);
		border-radius: 14px;
		background: var(--flaeche);
	}
	.etikett {
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--zweit-text);
	}
	.wert {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-weight: 700;
	}
	.ton-offen {
		border-color: color-mix(in srgb, var(--warnung) 35%, var(--farbe-linie));
		background: var(--hinweis-flaeche);
	}
	.ton-offen .etikett,
	.ton-offen .wert {
		color: var(--hinweis-text);
	}
	.ton-gut .wert {
		color: var(--erfolg);
	}
	.sprung {
		padding: 0;
		border: none;
		background: none;
		font: inherit;
		font-weight: 700;
		text-align: left;
		cursor: pointer;
	}
	.sprung:hover {
		text-decoration: underline;
	}
	.sprung:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
		border-radius: 4px;
	}
	@media (max-width: 599px) {
		.blatt {
			padding: var(--abstand-4) var(--abstand-4) var(--abstand-3) calc(var(--abstand-4) + 22px);
		}
		.baendchen {
			left: 14px;
			height: 84px;
		}
		.kaestchen {
			flex: 1 1 140px;
		}
		.register {
			padding-left: var(--abstand-4);
		}
		.werkzeug {
			flex: 1 1 100%;
		}
	}
</style>
