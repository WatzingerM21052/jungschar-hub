<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import { REZEPT_MAX, sammlungSpeichern } from '#lib/demo/rezepteAktionen.svelte.ts';
	import type { RezeptSammlung } from '#lib/demo/rezepte.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	/* Sammlung anlegen oder umbenennen (E2c): Name und ein Satz dazu. */
	let {
		offen = $bindable(false),
		sammlung = null,
		ongespeichert
	}: {
		offen?: boolean;
		sammlung?: RezeptSammlung | null;
		ongespeichert?: (id: string) => void;
	} = $props();
	const uid = $props.id();
	let name = $state('');
	let beschreibung = $state('');
	let fehler = $state('');
	let warOffen = false;
	$effect(() => {
		if (offen && !warOffen) {
			name = sammlung?.name ?? '';
			beschreibung = sammlung?.beschreibung ?? '';
			fehler = '';
		}
		warOffen = offen;
	});

	function pruefen() {
		fehler = name.trim() ? '' : 'Bitte einen Namen eingeben.';
		return !fehler;
	}
	function speichern() {
		const r = sammlungSpeichern({ id: sammlung?.id, name, beschreibung });
		if (!r) {
			melden('Das ging nicht: Es gibt schon sehr viele Sammlungen.');
			return;
		}
		melden(sammlung ? 'Sammlung gespeichert.' : 'Sammlung angelegt.', { rueckgaengig: r.umkehr });
		ongespeichert?.(r.id);
	}
</script>

<Bestaetigung
	bind:offen
	groesse="klein"
	icon="bookmark"
	titel={sammlung ? 'Sammlung umbenennen' : 'Neue Sammlung'}
	bestaetigenText={sammlung ? 'Speichern' : 'Anlegen'}
	{pruefen}
	onbestaetigen={speichern}
>
	<div class="felder">
		<Feld
			id="{uid}-name"
			label="Name"
			pflicht
			fehler={fehler || undefined}
			zaehler={{ laenge: name.length, max: REZEPT_MAX.sammlungName }}
		>
			{#snippet children(a)}
				<input
					{...a}
					type="text"
					maxlength={REZEPT_MAX.sammlungName}
					placeholder="z. B. Schnell am Abend"
					autocomplete="off"
					bind:value={name}
				/>
			{/snippet}
		</Feld>
		<Feld
			id="{uid}-beschreibung"
			label="Worum geht es?"
			zaehler={{ laenge: beschreibung.length, max: REZEPT_MAX.beschreibung }}
		>
			{#snippet children(a)}
				<input
					{...a}
					type="text"
					maxlength={REZEPT_MAX.beschreibung}
					placeholder="z. B. In unter 30 Minuten auf dem Tisch"
					autocomplete="off"
					bind:value={beschreibung}
				/>
			{/snippet}
		</Feld>
	</div>
</Bestaetigung>

<style>
	.felder {
		display: grid;
		gap: var(--abstand-3);
	}
</style>
