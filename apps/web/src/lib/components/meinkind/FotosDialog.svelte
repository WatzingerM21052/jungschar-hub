<script lang="ts">
	import { untrack } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import FotoPunkteWahl, {
		type FotoVergleich
	} from '#lib/components/meinkind/FotoPunkteWahl.svelte';
	import FotoSeitenZeichen from '#lib/components/meinkind/FotoSeitenZeichen.svelte';
	import { fotosSetzen } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		fotoRegel,
		fotosBereinigt,
		fotoSeitePunkte,
		type FotoPunkt,
		type FotoSeite
	} from '#lib/verwaltung/fotos.ts';
	import type { Kind } from '#lib/verwaltung/modell.ts';

	/*
	 * Foto-Zustimmung ändern (Design-Runde D2, Spez. §3): die sieben Punkte für
	 * die eigene Seite (`seite`), gespeichert mit „Übernehmen“, danach eine
	 * Meldung mit Rückgängig. Bei 14–17 mit eigenem Konto zeigt jeder Punkt,
	 * was die andere Seite gewählt hat und was damit gilt.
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
	let entwurf = $state<FotoPunkt[]>([]);

	// Bei jedem Öffnen mit dem gespeicherten Stand dieser Seite anfangen.
	$effect.pre(() => {
		if (!offen) return;
		untrack(() => {
			entwurf = [...fotoSeitePunkte(kind.einwilligung.fotoSeiten?.[seite])];
		});
	});

	// 14–17: Die andere Seite und was gilt, wenn beide gewählt haben.
	const beide = $derived(fotoRegel(kind, stichtag) === 'beide');
	const andereStand = $derived(kind.einwilligung.fotoSeiten?.[selbst ? 'eltern' : 'selbst']);
	const andere = $derived(fotoSeitePunkte(andereStand));
	const eigen = $derived(fotosBereinigt(entwurf));
	const gilt = $derived(fotosBereinigt([...eigen].filter((p) => andere.has(p))));
	const fehltText = $derived(
		selbst ? 'Eltern haben noch nicht gewählt' : `${kind.vorname} hat noch nicht gewählt`
	);

	// Design-Runde D2b: je Punkt beide Seiten als Zeichen (Kind = Jugendliche,
	// zwei Erwachsene = Eltern); der Satz bleibt nur für Screenreader.
	const ja = (wert: boolean) => (wert ? 'ja' : 'nein');
	function vergleich(p: FotoPunkt): FotoVergleich | undefined {
		if (!beide || !andereStand) return undefined;
		const teile = selbst
			? `Eltern: ${ja(andere.has(p))}, du: ${ja(eigen.has(p))}`
			: `${kind.vorname}: ${ja(andere.has(p))}, ihr: ${ja(eigen.has(p))}`;
		return {
			kind: selbst ? eigen.has(p) : andere.has(p),
			eltern: selbst ? andere.has(p) : eigen.has(p),
			gilt: gilt.has(p),
			text: `${teile}, gilt: ${ja(gilt.has(p))}`
		};
	}

	function uebernehmen() {
		const umkehr = fotosSetzen(kind.id, seite, entwurf, stichtag);
		if (umkehr) melden('Fotos übernommen.', { rueckgaengig: umkehr });
		else melden('Nichts geändert.');
	}
</script>

<Bestaetigung
	bind:offen
	rueckmeldung="speichern"
	titel={selbst ? 'Fotos von dir' : `Fotos von ${kind.vorname}`}
	bestaetigenText="Übernehmen"
	onbestaetigen={uebernehmen}
>
	<div class="dialog">
		<p class="leise">
			Jeder Punkt ist freiwillig und jederzeit widerrufbar. {selbst
				? 'Ohne Zustimmung kannst du trotzdem überall mitmachen.'
				: `Ohne Zustimmung kann ${kind.vorname} trotzdem überall mitmachen.`}
		</p>
		{#if beide}
			<p class="leise">
				{selbst
					? 'Es gilt nur, was du und deine Eltern beide ankreuzt.'
					: `Es gilt nur, was ${kind.vorname} und ihr beide ankreuzt.`}
				{#if !andereStand}
					<strong class="fehlt">
						<FotoSeitenZeichen wer={selbst ? 'eltern' : 'kind'} stand="offen" />
						{fehltText}.
					</strong>
				{/if}
			</p>
		{/if}
		<FotoPunkteWahl bind:punkte={entwurf} {vergleich} />
		<p class="leise klein">
			{selbst
				? 'Abwählen gilt ab sofort für neue Fotos. Alte Fotos werden nicht durchsucht. Nenn uns ein konkretes Foto, dann entfernen wir es. Gedrucktes bleibt.'
				: 'Abwählen gilt ab sofort für neue Fotos. Alte Fotos werden nicht durchsucht. Nennt uns ein konkretes Foto, dann entfernen wir es. Gedrucktes bleibt.'}
		</p>
	</div>
</Bestaetigung>

<style>
	.dialog {
		display: grid;
		gap: var(--abstand-2);
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
	}
	.klein {
		font-size: var(--text-klein);
	}
	.fehlt {
		display: flex;
		align-items: center;
		gap: var(--abstand-1);
		margin-top: var(--abstand-1);
		color: var(--text-leise);
	}
</style>
