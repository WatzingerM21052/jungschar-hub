<script lang="ts" generics="T extends object">
	import type { Snippet } from 'svelte';
	import {
		angefangenMerken,
		angefangenVergessen,
		angefangenes,
		type Angefangen,
		type Formular
	} from '#lib/angefangen.ts';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import type { IconName } from '#lib/icons.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { schluesselFreihalten } from '#lib/schluessel.ts';
	import type { SchrittLauf } from '#lib/schritte.svelte.ts';
	import WahlKnopf from './WahlKnopf.svelte';

	/*
	 * Dialog für ein langes Formular in Teilen (30.12.): füllt es beim Öffnen,
	 * merkt sich Angefangenes am Gerät, fragt beim Anlegen, womit es losgeht,
	 * und fragt nach, bevor Eingaben verloren gehen. Die Felder stehen als
	 * `Teil` im Inhalt.
	 */
	let {
		offen = $bindable(false),
		form = $bindable(),
		lauf,
		formular,
		anfang,
		leer,
		name,
		merken,
		icon,
		titel,
		bestaetigenText,
		still = false,
		onanfang,
		onspeichern,
		onschliessen,
		vorlagen,
		children
	}: {
		offen?: boolean;
		form: T;
		lauf: SchrittLauf<T>;
		formular: Formular;
		/** Werte beim Öffnen: die des Eintrags oder leer. */
		anfang: () => T;
		leer: () => T;
		/** So heißt das Angefangene in der Startwahl. */
		name: (werte: T) => string;
		/** Angefangenes merken, nur beim Anlegen (nie beim Bearbeiten). */
		merken: boolean;
		icon: IconName;
		titel: string;
		bestaetigenText: string;
		/** Ohne „Gespeichert“ am Knopf (Import: Es ist noch nichts gespeichert). */
		still?: boolean;
		/** Nach jedem Füllen, auch nach „Weitermachen“. */
		onanfang?: (werte: T) => void;
		/** `false`: Es hat nicht geklappt, das Angefangene bleibt. */
		onspeichern: () => boolean;
		onschliessen?: () => void;
		/** Weitere Anfänge in der Startwahl. */
		vorlagen?: Snippet<[(werte: T) => void]>;
		children: Snippet;
	} = $props();

	/** Startwahl vor dem ersten Teil. */
	let start = $state(false);
	let vorhanden = $state.raw<Angefangen<T> | null>(null);
	/** So sah das Formular am Anfang aus: Ohne Änderung gibt es nichts zu merken. */
	let ausgang = '';
	let gemerkt = false;
	let verwerfenOffen = $state(false);
	const wann = new Intl.DateTimeFormat('de-AT', {
		weekday: 'short',
		day: 'numeric',
		month: 'long',
		hour: '2-digit',
		minute: '2-digit'
	});

	function beginnen(werte: T, teil?: string) {
		form = werte;
		ausgang = JSON.stringify(werte);
		gemerkt = false;
		start = false;
		onanfang?.(werte);
		lauf.beginne(teil);
	}
	function weitermachen() {
		if (!vorhanden) return;
		schluesselFreihalten(vorhanden.werte);
		beginnen(vorhanden.werte, vorhanden.schritt);
		// Schon gemerkt: Auch ohne neue Eingabe bleibt es beim Schließen erhalten.
		ausgang = '';
	}

	let warOffen = false;
	$effect.pre(() => {
		if (offen && !warOffen) {
			beginnen(anfang());
			vorhanden = merken ? angefangenes(formular, demo.ichId, leer()) : null;
			start = merken && (!!vorhanden || !!vorlagen);
		}
		warOffen = offen;
	});

	const geaendert = () => JSON.stringify(form) !== ausgang;
	// Beim Anlegen jede Eingabe gleich am Gerät merken.
	$effect(() => {
		if (!offen || !merken || start) return;
		const teil = lauf.aktiv.id;
		if (geaendert()) gemerkt = angefangenMerken(formular, demo.ichId, teil, form);
	});
	function vorSchliessen(): boolean {
		if (start || !geaendert() || (merken && gemerkt)) return true;
		verwerfenOffen = true;
		return false;
	}
</script>

<Bestaetigung
	bind:offen
	groesse={start ? 'mittel' : 'gross'}
	{icon}
	{titel}
	erklaerung={start ? 'Womit möchtest du beginnen?' : undefined}
	{bestaetigenText}
	rueckmeldung={start || still ? undefined : 'speichern'}
	schritte={start ? undefined : lauf}
	knoepfe={!start}
	pruefen={() => lauf.allesDa()}
	{vorSchliessen}
	onschliessen={() => {
		if (merken && !start && gemerkt)
			melden('Deine Eingaben bleiben auf diesem Gerät. Du kannst später weitermachen.');
		onschliessen?.();
	}}
	onbestaetigen={() => {
		if (onspeichern() && merken) angefangenVergessen(formular, demo.ichId);
	}}
>
	{#if start}
		<div class="start">
			{#if vorhanden}
				{@const n = name(vorhanden.werte).trim()}
				<WahlKnopf
					icon="pen-line"
					titel="Weitermachen"
					text="{n ? `„${n}“` : 'Noch ohne Namen'}, zuletzt {wann.format(vorhanden.zeit)}"
					onclick={weitermachen}
				/>
			{/if}
			<WahlKnopf
				icon="plus"
				titel="Leer beginnen"
				text="Alles selbst eintragen"
				onclick={() => beginnen(leer())}
			/>
			{@render vorlagen?.(beginnen)}
		</div>
	{:else}
		{@render children()}
	{/if}
</Bestaetigung>

<Bestaetigung
	bind:offen={verwerfenOffen}
	titel={merken ? 'Eingaben verwerfen?' : 'Änderungen verwerfen?'}
	abbrechenText="Weiter bearbeiten"
	bestaetigenText="Verwerfen"
	gefaehrlich
	onbestaetigen={() => (offen = false)}
>
	{merken
		? 'Dieses Gerät kann sich angefangene Eingaben gerade nicht merken.'
		: 'Du hast etwas geändert und noch nicht gespeichert.'}
</Bestaetigung>

<style>
	.start {
		display: grid;
		gap: var(--abstand-2);
		min-width: 0;
		color: var(--text);
	}
</style>
