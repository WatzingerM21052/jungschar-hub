<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import DateienDialog from '#lib/components/bild/DateienDialog.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { fotoSenden } from '#lib/dateien.ts';
	import { mehrzahl } from '#lib/format.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { fotosFreigeben, fotosWeg, type ServerFoto } from '#lib/testraum/fotos.ts';
	import { fehlerText, type Antwort } from '#lib/testraum/konto.ts';
	import FotoPruefen from './FotoPruefen.svelte';

	/*
	 * Was nur die Leitung an den Fotos eines Albums sieht (Entscheidung 0029):
	 * was noch auf die Freigabe wartet, und die Fenster zum Hochladen,
	 * Durchsehen, Bearbeiten und Löschen.
	 */
	let {
		album,
		fotos,
		an,
		laden
	}: {
		album: string;
		fotos: readonly ServerFoto[];
		/** Steht der Schalter „Fotos in Alben“ auf ein? */
		an: boolean;
		laden: () => Promise<unknown>;
	} = $props();

	const JE_ALBUM = 500;
	/** So viele nimmt der Server auf einmal. */
	const JE_ANFRAGE = 100;
	const wort = (n: number) => mehrzahl(n, 'Foto', 'Fotos');
	const warten = $derived(fotos.filter((f) => !f.frei));
	const meine = $derived(warten.filter((f) => f.darfFreigeben));
	const fremde = $derived(warten.length - meine.length);

	let ladenOffen = $state(false);
	export const hinzufuegen = () => (ladenOffen = true);

	let pruefenOffen = $state(false);
	let auswahl = $state.raw<string[]>([]);
	let zumFreigeben = $state(false);
	function durchsehen() {
		auswahl = meine.map((f) => f.id);
		zumFreigeben = true;
		pruefenOffen = true;
	}
	export function bearbeiten(id: string) {
		auswahl = [id];
		zumFreigeben = false;
		pruefenOffen = true;
	}

	let alleOffen = $state(false);
	/** Auch wenn ein Teil nicht klappt, gilt danach der Stand vom Server. */
	async function inTeilen(
		ids: string[],
		senden: (teil: string[]) => Promise<Antwort<unknown>>
	): Promise<string | undefined> {
		let fehler: string | undefined;
		for (let i = 0; i < ids.length && !fehler; i += JE_ANFRAGE) {
			const e = await senden(ids.slice(i, i + JE_ANFRAGE));
			if (e.art !== 'ok')
				fehler =
					e.art === 'nicht-gefunden'
						? 'Das hat nicht geklappt. Vielleicht wurde inzwischen etwas geändert.'
						: fehlerText(e);
		}
		await laden();
		return fehler;
	}
	async function alleFreigeben() {
		const ids = meine.map((f) => f.id);
		const fehler = await inTeilen(ids, (t) => fotosFreigeben(t, true));
		if (fehler) return fehler;
		melden(`${wort(ids.length)} freigegeben.`, {
			rueckgaengig: async () => {
				const nein = await inTeilen(ids, (t) => fotosFreigeben(t, false));
				if (nein) melden(nein);
			}
		});
	}
	export async function freigabe(id: string, frei: boolean) {
		const fehler = await inTeilen([id], (t) => fotosFreigeben(t, frei));
		melden(fehler ?? (frei ? 'Foto freigegeben.' : 'Freigabe zurückgenommen.'));
	}
	export async function loeschen(id: string) {
		const fehler = await inTeilen([id], (t) => fotosWeg(t, true));
		if (fehler) return void melden(fehler);
		melden('Foto gelöscht.', {
			rueckgaengig: async () => {
				const nein = await inTeilen([id], (t) => fotosWeg(t, false));
				if (nein) melden(nein);
			}
		});
	}
</script>

{#if !an}
	<p class="zeile">
		<Icon name="eye-off" groesse={18} />
		<span
			>Fotos in Alben sind ausgeschaltet. Ein Admin schaltet sie unter „Verwaltung“ rechts oben im
			Menü ein.</span
		>
	</p>
{/if}
{#if warten.length}
	<section class="warten" aria-label="Freigabe">
		<Icon name="clock" groesse={22} />
		<div class="worte">
			{#if meine.length}
				<strong
					>{wort(meine.length)}
					{meine.length === 1 ? 'wartet' : 'warten'} auf die Freigabe</strong
				>
				<span>Erst danach sehen Familien {meine.length === 1 ? 'es' : 'sie'}.</span>
			{/if}
			{#if fremde}
				<span
					>{meine.length ? 'Dazu ' : ''}{wort(fremde)} von dir: Das gibt jemand anderer aus der Leitung
					frei.</span
				>
			{/if}
		</div>
		{#if meine.length}
			<div class="knoepfe">
				<Knopf variante="haupt" onclick={durchsehen}>Durchsehen</Knopf>
				{#if meine.length > 1}
					<Knopf onclick={() => (alleOffen = true)}>Alle freigeben</Knopf>
				{/if}
			</div>
		{/if}
	</section>
{/if}

<DateienDialog
	bind:offen={ladenOffen}
	art="foto"
	titel="Fotos hinzufügen"
	erklaerung="Familien sehen sie erst nach der Freigabe."
	hoechstens={Math.min(JE_ANFRAGE, Math.max(0, JE_ALBUM - fotos.length))}
	senden={(p) => fotoSenden(album, p)}
	onfertig={(n) => {
		melden(`${mehrzahl(n, 'Aufnahme', 'Aufnahmen')} hochgeladen.`);
		void laden();
	}}
/>
<FotoPruefen
	bind:offen={pruefenOffen}
	{fotos}
	start={auswahl}
	freigeben={zumFreigeben}
	ongespeichert={laden}
	onloeschen={loeschen}
/>
<Bestaetigung
	bind:offen={alleOffen}
	titel="{wort(meine.length)} freigeben?"
	bestaetigenText="Alle freigeben"
	absenden={alleFreigeben}
>
	Nur, wenn kein Kind ohne Foto-Zustimmung einzeln zu erkennen ist. Bist du unsicher, sieh sie
	einzeln durch und markiere die Kinder.
</Bestaetigung>

<style>
	.zeile,
	.warten {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		margin: 0 0 var(--abstand-4);
	}
	.zeile {
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	.warten {
		flex-wrap: wrap;
		padding: var(--abstand-3) var(--abstand-4);
		border-radius: var(--radius-mittel);
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
	}
	.zeile > :global(svg),
	.warten > :global(svg) {
		flex: none;
	}
	.worte {
		flex: 1 1 220px;
		display: flex;
		flex-direction: column;
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
</style>
