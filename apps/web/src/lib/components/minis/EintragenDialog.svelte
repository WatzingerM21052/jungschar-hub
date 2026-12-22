<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import type { PlanGottesdienst } from '#lib/demo/minis.ts';
	import {
		eintragenHinderung,
		vertretungEintragen,
		type alleMinis
	} from '#lib/demo/minisAktionen.svelte.ts';
	import { vorschlaegeFuer } from '#lib/demo/minisAnwesenheit.svelte.ts';
	import { formatTag, formatUhrzeit } from '#lib/format.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import type { Vertretung } from '#lib/minis/dienstwochen.ts';
	import { vorschlagGrund } from '#lib/minis/gerechtigkeit.ts';

	/*
	 * „Wer übernimmt für …?“ im Leitungsraum (P9b Spez. §4): eine Vertretung
	 * von Hand eintragen, gleich bestätigt. Oben die Vorschläge (P9f1 Spez.
	 * §3), darunter alle anderen; wer nicht einspringen kann, ist ausgegraut.
	 * Geöffnet wird über `oeffnen(v)` (bind:this).
	 */
	let {
		minis,
		gottesdienste,
		name
	}: {
		/** Die aktiven Minis. */
		minis: ReturnType<typeof alleMinis>;
		gottesdienste: PlanGottesdienst[];
		name: (id: string | undefined) => string;
	} = $props();

	const gd = (id: string) => gottesdienste.find((g) => g.id === id);
	const wann = (g: PlanGottesdienst) => `${formatTag(g.start)} · ${formatUhrzeit(g.start)}`;
	// Svelte kürzt Leerraum am Rand von Elementen: der Trenner als Ausdruck.
	const TRENNER = ' · ';

	let eintragenFuer = $state<Vertretung | null>(null);
	let eintragenOffen = $state(false);
	let eintragenWer = $state('');
	let eintragenFehlt = $state(false);
	export function oeffnen(v: Vertretung) {
		eintragenFuer = v;
		eintragenWer = '';
		eintragenFehlt = false;
		eintragenOffen = true;
	}
	function eintragenPruefen(): boolean {
		eintragenFehlt = !eintragenWer;
		return !eintragenFehlt;
	}
	function eintragen() {
		const v = eintragenFuer;
		if (!v) return;
		const wer = eintragenWer;
		const umkehr = vertretungEintragen(v.id, wer);
		if (umkehr)
			melden(`Eingetragen und bestätigt: ${name(wer)} übernimmt für ${name(v.von)}.`, {
				rueckgaengig: umkehr
			});
	}
</script>

{#if eintragenFuer}
	{@const v = eintragenFuer}
	{@const g = gd(v.gottesdienstId)}
	<Bestaetigung
		bind:offen={eintragenOffen}
		rueckmeldung="tauschen"
		titel="Wer übernimmt für {name(v.von)}?"
		groesse="mittel"
		icon="user-check"
		erklaerung="Wen du einträgst, ist gleich bestätigt."
		bestaetigenText="Eintragen und bestätigen"
		pruefen={eintragenPruefen}
		onbestaetigen={eintragen}
	>
		<p class="dialog-text">
			{g ? `${wann(g)} · ${g.titel}. ` : ''}Für Absprachen am Telefon oder persönlich: Die
			Vertretung gilt damit sofort.
		</p>
		{@const vorschlaege = vorschlaegeFuer(v.id).filter((x) => !eintragenHinderung(v.id, x.miniId))}
		{#if vorschlaege.length}
			<fieldset class="wahl-liste vorschlaege">
				<legend class="wahl-titel">Vorschläge</legend>
				{#each vorschlaege as x (x.miniId)}
					<label class="wahl">
						<input type="radio" name="eintragen" value={x.miniId} bind:group={eintragenWer} />
						<span>{name(x.miniId)}<span class="grund">{TRENNER}{vorschlagGrund(x)}</span></span>
					</label>
				{/each}
			</fieldset>
		{/if}
		<fieldset class="wahl-liste">
			<legend class={vorschlaege.length ? 'wahl-titel' : 'vorlesen'}
				>{vorschlaege.length ? 'Alle anderen' : 'Mini auswählen'}</legend
			>
			{#each [...minis]
				.filter((m) => !vorschlaege.some((x) => x.miniId === m.id))
				.sort((a, b) => a.name.localeCompare(b.name, 'de')) as m (m.id)}
				{@const grund = eintragenHinderung(v.id, m.id)}
				<label class="wahl" class:aus={!!grund}>
					<input
						type="radio"
						name="eintragen"
						value={m.id}
						disabled={!!grund}
						bind:group={eintragenWer}
					/>
					<span
						>{m.name}{#if grund}<span class="grund">{TRENNER}{grund}</span>{/if}</span
					>
				</label>
			{/each}
		</fieldset>
		{#if eintragenFehlt}<p class="fehler" role="alert">Bitte einen Mini auswählen.</p>{/if}
	</Bestaetigung>
{/if}

<style>
	.dialog-text {
		margin: 0 0 var(--abstand-2);
	}
	.wahl-liste {
		border: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	/* P9f1 (Spez. §3): Vorschläge oben, abgesetzt von allen anderen. */
	.vorschlaege {
		padding-bottom: var(--abstand-2);
		border-bottom: 1px solid var(--farbe-linie);
	}
	.wahl-titel {
		padding: 0;
		margin-bottom: var(--abstand-1);
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--akzent-dunkel);
	}
	.wahl {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		color: var(--text);
		cursor: pointer;
	}
	.wahl input {
		width: 20px;
		height: 20px;
		flex: none;
		accent-color: var(--akzent);
	}
	.wahl.aus {
		color: var(--text-leise);
		cursor: default;
	}
	.grund {
		font-size: var(--text-mittel);
		color: var(--text);
		overflow-wrap: anywhere;
	}
	.fehler {
		margin: 0;
		color: var(--warnung);
		font-weight: 700;
	}
	.vorlesen {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
