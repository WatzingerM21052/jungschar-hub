<script module lang="ts">
	/** Zuletzt gezeigte Zahl, über Seitenwechsel hinweg (nur in dieser Sitzung). */
	let zuletzt: number | null = null;
</script>

<script lang="ts">
	import { resolve } from '$app/paths';
	import { untrack } from 'svelte';
	import { imTest, ruhig } from '#lib/rueckmeldung.ts';
	import Icon from '#lib/components/Icon.svelte';
	import { sachen, type Aufgabe } from '#lib/leitung.ts';

	/*
	 * „Bitte erledigen“ im Leitungsraum (Rework P7, Spez. §2.1): links groß die
	 * Zahl, rechts die Aufgaben als kurze Pillen statt einer breiten Liste.
	 * Dringende zuerst (stabil) mit Punkt und dem Wort „dringend“ im Namen,
	 * höchstens 6 sichtbar, der Rest klappt in der Karte auf. Der volle Satz
	 * (`text`) steht unsichtbar im Link, damit Vorlesen und Suche ihn finden.
	 */
	let { aufgaben }: { aufgaben: Aufgabe[] } = $props();

	const SICHTBAR = 6;
	// Als Ausdruck statt Vorlagentext, sonst entfernt Svelte das Leerzeichen am Blockanfang.
	const TRENNER = ' · ';
	const uid = $props.id();
	let offen = $state(false);

	const sortiert = $derived(
		aufgaben.filter((a) => a.dringend).concat(aufgaben.filter((a) => !a.dringend))
	);
	// Entscheidung 28.11.: Die Zahl zählt Sachen, nicht Zeilen („Wer war da? · 2“ = 2).
	const dringend = $derived(sachen(sortiert.filter((a) => a.dringend)));
	const weitere = $derived(Math.max(0, sortiert.length - SICHTBAR));
	const gezeigt = $derived(offen ? sortiert : sortiert.slice(0, SICHTBAR));

	/*
	 * Fortschritt sichtbar machen (User 28.11.): Kommt man zurück und es ist
	 * weniger offen als beim letzten Besuch, steht kurz die alte Zahl da und
	 * rollt dann auf die neue. Ist alles erledigt, springt der Haken auf.
	 * Nur beim Weniger-Werden, nicht beim ersten Besuch, nicht ohne Bewegung.
	 */
	const zahl = $derived(sachen(sortiert));
	const vorher = zuletzt;
	// Absichtlich nur der Stand beim Erscheinen.
	const start = untrack(() => zahl);
	const weniger = vorher !== null && vorher > start && !imTest() && !ruhig();
	let alteZahl = $state<number | null>(weniger && start > 0 ? vorher : null);
	const geschafft = weniger && start === 0;
	let gerollt = $state(false);
	$effect(() => {
		zuletzt = zahl;
	});
	$effect(() => {
		if (alteZahl === null) return;
		const t = setTimeout(() => {
			alteZahl = null;
			gerollt = true;
		}, 450);
		return () => clearTimeout(t);
	});
</script>

<section class="karte" aria-labelledby="{uid}-titel">
	<h2 id="{uid}-titel" class="ueberzeile">Bitte erledigen</h2>
	{#if sortiert.length === 0}
		<p class={['erledigt', { geschafft }]} role="status">
			<span class="haken"><Icon name="check" groesse={22} /></span>
			<span><strong>Alles erledigt</strong><span>Gerade wartet nichts auf euch.</span></span>
		</p>
	{:else}
		<div class="inhalt">
			<p class="zahl-block">
				{#key alteZahl ?? zahl}
					<span class={['zahl', { gerollt }]}>{alteZahl ?? zahl}</span>
				{/key}
				<span class="zahl-text"
					>offen{#if dringend > 0}{TRENNER}<strong>{dringend} dringend</strong>{/if}</span
				>
			</p>
			<ul class="pillen" id="{uid}-liste">
				{#each gezeigt as a (a.id)}
					<li>
						<a
							href={resolve(a.pfad as '/')}
							class="pille"
							class:dringend={a.dringend}
							title={a.kurz ? a.text : undefined}
						>
							{#if a.dringend}<span class="punkt" aria-hidden="true"></span>{/if}
							<span class="kurz">{a.kurz ?? a.text}</span>
							{#if a.kurz}<span class="unsichtbar">: {a.text}</span>{/if}
							{#if a.dringend}<span class="unsichtbar">, dringend</span>{/if}
						</a>
					</li>
				{/each}
				{#if weitere > 0}
					<li>
						<button
							type="button"
							class="mehr"
							aria-expanded={offen}
							aria-controls="{uid}-liste"
							onclick={() => (offen = !offen)}
						>
							{offen ? 'Weniger zeigen' : `+ ${weitere} weitere`}
						</button>
					</li>
				{/if}
			</ul>
		</div>
	{/if}
</section>

<style>
	.karte {
		container-type: inline-size;
		padding: var(--abstand-4);
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
	}
	.ueberzeile {
		margin: 0 0 var(--abstand-2);
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.inhalt {
		display: flex;
		align-items: center;
		gap: var(--abstand-4);
	}
	.zahl-block {
		flex: 0 0 auto;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		min-width: 92px;
		margin: 0;
		padding-right: var(--abstand-4);
		border-right: 1px solid var(--farbe-linie);
	}
	.zahl {
		font-family: var(--schrift-anzeige);
		font-size: 48px;
		line-height: 1;
		color: var(--text-stark);
	}
	.zahl-text {
		font-size: var(--text-klein);
		color: var(--text-leise);
		white-space: nowrap;
	}
	.zahl-text strong {
		color: var(--hinweis-text);
	}
	.pillen {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.pillen li {
		display: flex;
		max-width: 100%;
	}
	.pille,
	.mehr {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		max-width: 100%;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border-radius: var(--radius-pille);
		font: inherit;
		font-size: var(--text-mittel);
		font-weight: 700;
	}
	.pille {
		position: relative;
		background: var(--hintergrund);
		border: 1px solid var(--farbe-linie);
		color: var(--text);
		text-decoration: none;
	}
	.pille:hover {
		background: var(--akzent-hell);
	}
	.pille.dringend {
		background: var(--hinweis-flaeche);
		border-color: color-mix(in srgb, var(--hinweis) 55%, var(--flaeche));
		color: var(--hinweis-text);
	}
	.pille.dringend:hover {
		background: color-mix(in srgb, var(--hinweis) 35%, var(--flaeche));
	}
	.kurz {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.punkt {
		width: 9px;
		height: 9px;
		flex-shrink: 0;
		border-radius: 50%;
		background: var(--hinweis);
		color: var(--auf-hinweis);
		box-shadow: 0 0 0 2px var(--hinweis-text);
	}
	.mehr {
		border: 0;
		background: none;
		color: var(--akzent);
		cursor: pointer;
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.mehr:hover {
		background: var(--akzent-hell);
	}
	.erledigt {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		margin: 0;
		min-height: 56px;
	}
	.erledigt > span:last-child {
		display: flex;
		flex-direction: column;
	}
	.erledigt > span:last-child > span {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.haken {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		flex-shrink: 0;
		border-radius: 50%;
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	/* Schmale Karte (Handy, Zwischengrößen): Zahl oben, Pillen darunter. */
	@container (max-width: 420px) {
		.inhalt {
			flex-direction: column;
			align-items: stretch;
			gap: var(--abstand-3);
		}
		.zahl-block {
			flex-direction: row;
			align-items: baseline;
			gap: var(--abstand-2);
			padding-right: 0;
			border-right: 0;
		}
		.zahl {
			font-size: 40px;
		}
	}
	/* Die neue Zahl rollt von unten herein. */
	.zahl.gerollt {
		animation: zahl-rollen 0.4s cubic-bezier(0.3, 0, 0.2, 1.2);
	}
	@keyframes zahl-rollen {
		from {
			opacity: 0;
			translate: 0 45%;
		}
	}
	/* Alles erledigt, seit eben: Der Haken springt auf, ein Ring breitet sich aus. */
	.erledigt.geschafft .haken {
		position: relative;
		animation: haken-auf 0.5s cubic-bezier(0.3, 1.6, 0.5, 1) 0.15s backwards;
	}
	.erledigt.geschafft .haken::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: 50%;
		box-shadow: 0 0 0 2px var(--erfolg);
		opacity: 0;
		animation: ring 0.8s ease-out 0.35s;
	}
	@keyframes haken-auf {
		from {
			opacity: 0;
			scale: 0.3;
		}
	}
	@keyframes ring {
		from {
			opacity: 0.8;
			scale: 1;
		}
		to {
			opacity: 0;
			scale: 1.9;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.zahl.gerollt,
		.erledigt.geschafft .haken,
		.erledigt.geschafft .haken::after {
			animation: none;
		}
	}
</style>
