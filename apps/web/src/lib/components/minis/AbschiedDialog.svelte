<script lang="ts">
	import { familieErfaehrt } from '#lib/echt/minis.svelte.ts';
	import { untrack } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import { ABSCHIED_GRUND_MAX, abschiedFehler } from '#lib/minis/abschied.ts';

	/*
	 * Abschied eines Minis (Rework P9f2b, Spez. §3.1/§3.2), Dialog „mittel“:
	 * - Familie („Hört auf“): „Ab wann?“ und ein freiwilliger Grund, den nur
	 *   die Minis-Verantwortlichen sehen. „Melden“.
	 * - Leitung („Verabschieden“): nur der Tag; darunter steht live, was sich
	 *   im Plan ändert. Den Grund trägt nur die Familie ein.
	 * Ein Tag in der Vergangenheit bleibt im Dialog mit Fehlermeldung.
	 * `onmelden` gibt false zurück, wenn die Aktion nicht möglich war.
	 */
	let {
		offen = $bindable(false),
		name,
		fuer,
		heute,
		eigenesKonto = false,
		folgen,
		absenden,
		onmelden,
		onabbrechen
	}: {
		offen?: boolean;
		name: string;
		fuer: 'familie' | 'leitung';
		heute: string;
		/** Familie: das eigene Konto meldet für sich („Ich höre auf“). */
		eigenesKonto?: boolean;
		/** Leitung: der Folgen-Text zum gewählten Tag. */
		folgen?: (ab: string) => string | null;
		/** Im echten Konto wartet der Dialog damit auf den Server. */
		absenden?: (e: { ab: string; grund?: string }) => Promise<string | undefined>;
		onmelden: (e: { ab: string; grund?: string }) => boolean;
		onabbrechen?: () => void;
	} = $props();

	const uid = $props.id();
	// Startwert; der Dialog wird je Öffnen neu erzeugt ({#key}).
	let ab = $state(untrack(() => heute));
	let grund = $state('');
	let fehler = $state('');
	let abgelehnt = $state(false);
	let gemeldet = false;

	const familie = $derived(fuer === 'familie');
	const titel = $derived(
		familie ? (eigenesKonto ? 'Ich höre auf' : `${name} hört auf`) : `${name} verabschieden`
	);
	const erklaerung = $derived(
		familie
			? 'Die Minis-Verantwortlichen bestätigen den Abschied. Bis dahin bleibt alles, wie es ist.'
			: `${name} wird ab dem Tag aus dem Plan genommen. ${familieErfaehrt()}`
	);
	const folgenText = $derived(
		!familie && folgen && !abschiedFehler({ ab }, heute) ? folgen(ab) : null
	);
	const laenge = $derived(grund.trim().length);
	const grundFehler = $derived(fehler.startsWith('Höchstens'));

	function pruefen(): boolean {
		abgelehnt = false;
		fehler = abschiedFehler({ ab, grund }, heute) ?? '';
		if (fehler) return false;
		return absenden ? true : melden();
	}
	const eingabe = () => (familie && grund.trim() ? { ab, grund: grund.trim() } : { ab });
	function melden(): boolean {
		if (!onmelden(eingabe())) {
			abgelehnt = true;
			return false;
		}
		gemeldet = true;
		return true;
	}
</script>

<Bestaetigung
	bind:offen
	rueckmeldung={familie ? 'senden' : 'verlassen'}
	{titel}
	groesse="mittel"
	icon="user"
	{erklaerung}
	bestaetigenText={familie ? 'Melden' : 'Verabschieden'}
	{pruefen}
	absenden={absenden && (() => absenden(eingabe()))}
	onbestaetigen={() => absenden && melden()}
	onschliessen={() => {
		if (!gemeldet) onabbrechen?.();
	}}
>
	<div class="felder">
		<Feld id="ab-{uid}" label="Ab wann?" pflicht>
			{#snippet children(a)}
				<input
					{...a}
					aria-invalid={fehler && !grundFehler ? 'true' : undefined}
					aria-describedby={fehler && !grundFehler ? `fehler-${uid}` : undefined}
					type="date"
					min={heute}
					bind:value={ab}
					oninput={() => {
						fehler = '';
						abgelehnt = false;
					}}
				/>
			{/snippet}
		</Feld>
		{#if familie}
			<Feld id="grund-{uid}" label="Grund" hilfe="Nur die Minis-Verantwortlichen sehen das.">
				{#snippet children(a)}
					<textarea
						{...a}
						aria-invalid={grundFehler ? 'true' : undefined}
						rows="3"
						maxlength={ABSCHIED_GRUND_MAX}
						bind:value={grund}></textarea>
				{/snippet}
			</Feld>
			<p class="zaehler" aria-hidden="true">{laenge}/{ABSCHIED_GRUND_MAX}</p>
		{:else}
			<p class="folgen" aria-live="polite">{folgenText ?? ''}</p>
		{/if}
		{#if fehler}<p class="fehler" id="fehler-{uid}" role="alert">{fehler}</p>{/if}
		{#if abgelehnt}<p class="fehler" role="alert">Das war nicht möglich.</p>{/if}
	</div>
</Bestaetigung>

<style>
	.felder {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		color: var(--text);
		min-width: 0;
	}
	.felder :global(textarea) {
		min-height: 88px;
	}
	.zaehler {
		margin: calc(-1 * var(--abstand-2)) 0 0;
		align-self: flex-end;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.folgen {
		margin: 0;
		min-height: 1.5em;
		color: var(--text);
	}
	.fehler {
		margin: 0;
		color: var(--warnung);
		font-size: 14px;
		font-weight: 700;
	}
</style>
