<script lang="ts">
	import { untrack } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import FotoZustimmungWahl, {
		type FotoVergleich
	} from '#lib/components/meinkind/FotoZustimmungWahl.svelte';
	import FotoSeitenZeichen from '#lib/components/meinkind/FotoSeitenZeichen.svelte';
	import { fotosSetzen } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { fotoRegel, type FotoSeite } from '#lib/verwaltung/fotos.ts';
	import type { Kind } from '#lib/verwaltung/modell.ts';

	/*
	 * Foto-Zustimmung ändern (seit 20.12.2026 eine Zustimmung mit Anmerkung):
	 * für die eigene Seite (`seite`), gespeichert mit „Übernehmen“, danach eine
	 * Meldung mit Rückgängig. Bei 14–17 mit eigenem Konto zeigt der Schalter,
	 * was die andere Seite gewählt hat und ob die Zustimmung damit gilt.
	 */
	let {
		kind,
		stichtag,
		seite,
		offen = $bindable(false)
	}: {
		kind: Kind;
		stichtag: string;
		/** Die Seite des angemeldeten Kontos: `selbst` = das Kind selbst. */
		seite: FotoSeite;
		offen?: boolean;
	} = $props();

	const selbst = $derived(seite === 'selbst');
	let zugestimmt = $state(false);
	let anmerkung = $state('');

	// Bei jedem Öffnen mit dem gespeicherten Stand dieser Seite anfangen.
	$effect.pre(() => {
		if (!offen) return;
		untrack(() => {
			const stand = kind.einwilligung.fotoSeiten?.[seite];
			zugestimmt = !!stand?.zugestimmt;
			anmerkung = stand?.anmerkung ?? '';
		});
	});

	// 14–17: die andere Seite und ob die Zustimmung damit gilt.
	const beide = $derived(fotoRegel(kind, stichtag) === 'beide');
	const andereStand = $derived(kind.einwilligung.fotoSeiten?.[selbst ? 'eltern' : 'selbst']);
	const andere = $derived<'ja' | 'nein' | 'offen'>(
		andereStand ? (andereStand.zugestimmt ? 'ja' : 'nein') : 'offen'
	);
	const fehltText = $derived(
		selbst ? 'Deine Eltern haben noch nicht gewählt' : `${kind.vorname} hat noch nicht gewählt`
	);
	const vergleich = $derived.by((): FotoVergleich | undefined => {
		if (!beide) return undefined;
		const eigen = zugestimmt ? 'ja' : 'nein';
		const gilt = zugestimmt && andere === 'ja';
		const wort = { ja: 'ja', nein: 'nein', offen: 'noch nicht gewählt' };
		const teile = selbst
			? `Eltern: ${wort[andere]}, du: ${wort[eigen]}`
			: `${kind.vorname}: ${wort[andere]}, ihr: ${wort[eigen]}`;
		return {
			kind: selbst ? eigen : andere,
			eltern: selbst ? andere : eigen,
			gilt,
			text: `${teile}, gilt: ${gilt ? 'ja' : 'nein'}`
		};
	});

	function uebernehmen() {
		const umkehr = fotosSetzen(kind.id, seite, { zugestimmt, anmerkung }, stichtag);
		if (umkehr) melden('Foto-Zustimmung gespeichert.', { rueckgaengig: umkehr });
		else melden('Nichts geändert.');
	}
</script>

<Bestaetigung
	bind:offen
	rueckmeldung="foto"
	titel={selbst ? 'Fotos von dir' : `Fotos von ${kind.vorname}`}
	bestaetigenText="Übernehmen"
	onbestaetigen={uebernehmen}
>
	<div class="dialog">
		<p class="leise">
			Freiwillig und jederzeit widerrufbar. {selbst
				? 'Ohne Zustimmung kannst du trotzdem überall mitmachen.'
				: `Ohne Zustimmung kann ${kind.vorname} trotzdem überall mitmachen.`}
		</p>
		{#if beide}
			<p class="leise">
				{selbst
					? 'Es gilt, wenn du und deine Eltern beide zustimmen.'
					: `Es gilt, wenn ${kind.vorname} und ihr beide zustimmt.`}
				{#if !andereStand}
					<strong class="fehlt">
						<FotoSeitenZeichen wer={selbst ? 'eltern' : 'kind'} stand="offen" />
						{fehltText}.
					</strong>
				{/if}
			</p>
		{/if}
		<FotoZustimmungWahl
			bind:zugestimmt
			bind:anmerkung
			wer={selbst ? 'selbst' : 'eltern'}
			vorname={kind.vorname}
			{vergleich}
		/>
	</div>
</Bestaetigung>

<style>
	.dialog {
		display: grid;
		gap: var(--abstand-3);
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
	}
	.fehlt {
		display: flex;
		align-items: center;
		gap: var(--abstand-1);
		margin-top: var(--abstand-1);
		color: var(--text-leise);
	}
</style>
