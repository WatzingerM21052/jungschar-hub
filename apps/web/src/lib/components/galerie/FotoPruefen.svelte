<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		fotoAdresse,
		fotoBearbeiten,
		fotoKinderHolen,
		fotosFreigeben,
		type FotoKind,
		type ServerFoto
	} from '#lib/testraum/fotos.ts';
	import { fehlerText, type Antwort } from '#lib/testraum/konto.ts';

	/*
	 * Ein Foto nach dem anderen durchsehen (Entscheidung 0029): Unterschrift,
	 * wer einzeln zu erkennen ist, dann freigeben. Dasselbe Fenster dient zum
	 * Bearbeiten eines einzelnen Fotos.
	 */
	let {
		offen = $bindable(false),
		fotos,
		start,
		freigeben,
		ongespeichert,
		onloeschen
	}: {
		offen?: boolean;
		/** Alle Fotos des Albums, immer mit dem Stand vom Server. */
		fotos: readonly ServerFoto[];
		/** Welche durchgesehen werden, in dieser Reihenfolge. */
		start: readonly string[];
		/** Durchsehen zum Freigeben statt nur Bearbeiten. */
		freigeben: boolean;
		ongespeichert: () => Promise<unknown>;
		onloeschen: (id: string) => Promise<unknown>;
	} = $props();

	const uid = $props.id();
	const HOECHSTENS = 8;
	let buehne = $state<HTMLElement>();
	let stelle = $state(0);
	let text = $state('');
	let markiert = $state<string[]>([]);
	let suche = $state('');
	let kinder = $state.raw<FotoKind[]>();
	let kinderFehlen = $state(false);

	const id = $derived(start[stelle]);
	const foto = $derived(fotos.find((f) => f.id === id));
	const einzeln = $derived(start.length < 2);

	async function kinderLaden() {
		const e = await fotoKinderHolen();
		kinderFehlen = !e;
		if (e) kinder = e.kinder;
	}
	function zeigen(nr: number) {
		stelle = nr;
		const f = fotos.find((x) => x.id === start[nr]);
		text = f?.text ?? '';
		markiert = f?.kinder?.map((k) => k.id) ?? [];
		suche = '';
		// Am Handy steht man nach „weiter“ sonst unten beim Knopf.
		buehne?.scrollIntoView({ block: 'nearest' });
	}
	let warOffen = false;
	$effect.pre(() => {
		if (offen && !warOffen) {
			zeigen(0);
			void kinderLaden();
		}
		warOffen = offen;
	});

	/** Auch wer inzwischen nicht mehr aktiv ist, bleibt als Markierung sichtbar. */
	const alle = $derived.by(() => {
		const da = kinder ?? [];
		const dazu = (foto?.kinder ?? [])
			.filter((k) => !da.some((x) => x.id === k.id))
			.map((k) => ({ ...k, anmerkung: null }));
		return [...da, ...dazu];
	});
	const gewaehlt = $derived(alle.filter((k) => markiert.includes(k.id)));
	const treffer = $derived.by(() => {
		const s = suche.trim().toLocaleLowerCase('de');
		return s
			? alle.filter((k) => !markiert.includes(k.id) && k.name.toLocaleLowerCase('de').includes(s))
			: [];
	});
	const ohne = $derived(gewaehlt.filter((k) => !k.erlaubt));

	const grund = (e: Exclude<Antwort<unknown>, { art: 'ok' }>) =>
		e.art === 'nicht-gefunden' ? 'Dieses Foto gibt es nicht mehr.' : fehlerText(e);

	/** `false`: gespeichert, das nächste Foto ist dran. */
	async function absenden(): Promise<string | false | undefined> {
		if (!foto) return 'Dieses Foto gibt es nicht mehr.';
		const e = await fotoBearbeiten(foto.id, text.trim(), $state.snapshot(markiert));
		if (e.art !== 'ok') return grund(e);
		if (freigeben) {
			const f = await fotosFreigeben([foto.id], true);
			if (f.art !== 'ok') {
				await ongespeichert();
				return grund(f);
			}
		}
		await ongespeichert();
		if (stelle < start.length - 1) {
			zeigen(stelle + 1);
			return false;
		}
		melden(freigeben ? 'Alles durchgesehen.' : 'Gespeichert.');
	}
	async function weg() {
		if (!foto) return;
		await onloeschen(foto.id);
		if (stelle < start.length - 1) zeigen(stelle + 1);
		else offen = false;
	}
</script>

<Bestaetigung
	bind:offen
	groesse="gross"
	titel={freigeben
		? einzeln
			? 'Foto freigeben'
			: `Foto ${stelle + 1} von ${start.length}`
		: 'Foto bearbeiten'}
	bestaetigenText={freigeben
		? stelle < start.length - 1
			? 'Freigeben & weiter'
			: 'Freigeben'
		: 'Speichern'}
	{absenden}
>
	{#if foto}
		<div class="spalten">
			<div class="buehne" bind:this={buehne}>
				{#if foto.sekunden}
					<!-- svelte-ignore a11y_media_has_caption -->
					<video
						src={fotoAdresse(foto.id, 'film')}
						poster={fotoAdresse(foto.id, 'gross')}
						aria-label={foto.text || 'Video aus dem Album'}
						controls
						playsinline
						preload="metadata"
					></video>
				{:else}
					<img
						src={fotoAdresse(foto.id, 'gross')}
						alt={foto.text || 'Foto aus dem Album'}
						width={foto.breite}
						height={foto.hoehe}
					/>
				{/if}
			</div>
			<div class="angaben">
				<div class="feld">
					<label for="{uid}-text">Bildunterschrift <small>freiwillig</small></label>
					<input id="{uid}-text" type="text" maxlength="120" autocomplete="off" bind:value={text} />
				</div>

				<div class="feld">
					<label for="{uid}-wer">Wer ist einzeln zu erkennen?</label>
					{#if gewaehlt.length}
						<ul class="marken">
							{#each gewaehlt as k (k.id)}
								<li class:ohne={!k.erlaubt}>
									<Icon name={k.erlaubt ? 'check' : 'eye-off'} groesse={16} />
									<span
										>{k.name}{#if k.anmerkung}<small>„{k.anmerkung}“</small>{/if}</span
									>
									<button
										type="button"
										aria-label="{k.name} entfernen"
										onclick={() => (markiert = markiert.filter((x) => x !== k.id))}
										><Icon name="x" groesse={16} /></button
									>
								</li>
							{/each}
						</ul>
					{/if}
					<input
						id="{uid}-wer"
						type="search"
						placeholder="Name suchen"
						autocomplete="off"
						disabled={!kinder}
						bind:value={suche}
					/>
					{#if treffer.length}
						<ul class="treffer" aria-label="Gefundene Kinder">
							{#each treffer.slice(0, HOECHSTENS) as k (k.id)}
								<li>
									<button
										type="button"
										onclick={() => {
											markiert = [...markiert, k.id];
											suche = '';
										}}
									>
										<span>{k.name}</span>
										<small class:nein={!k.erlaubt}
											>{k.erlaubt ? 'Fotos erlaubt' : 'keine Zustimmung'}</small
										>
									</button>
								</li>
							{/each}
						</ul>
						{#if treffer.length > HOECHSTENS}<p class="leise">
								{treffer.length - HOECHSTENS} weitere, tippe mehr vom Namen.
							</p>{/if}
					{:else if suche.trim() && kinder}
						<p class="leise">Niemand gefunden.</p>
					{/if}
					{#if kinderFehlen}
						<p class="warnung" role="alert">Die Namen sind gerade nicht erreichbar.</p>
						<Knopf variante="leise" onclick={() => void kinderLaden()}>Noch einmal versuchen</Knopf>
					{/if}
					<p class="leise">Bei Gruppenfotos ist das nicht nötig.</p>
				</div>

				{#if ohne.length}
					<p class="warnung" role="status">
						Familien sehen dieses Foto nicht, solange für {ohne.map((k) => k.name).join(', ')} keine Zustimmung
						da ist.
					</p>
				{/if}

				<div class="nebenbei">
					{#if freigeben && stelle < start.length - 1}
						<Knopf variante="leise" onclick={() => zeigen(stelle + 1)}>Überspringen</Knopf>
					{/if}
					<Knopf variante="gefahr" onclick={() => void weg()}
						><Icon name="trash" groesse={18} /> Löschen</Knopf
					>
				</div>
			</div>
		</div>
	{:else}
		<p>Dieses Foto gibt es nicht mehr.</p>
	{/if}
</Bestaetigung>

<style>
	.spalten {
		display: grid;
		gap: var(--abstand-4);
	}
	.buehne {
		display: grid;
		place-items: center;
		height: 32vh;
		border-radius: var(--radius-mittel);
		overflow: hidden;
		background: #0d1718;
	}
	.buehne img,
	.buehne video {
		display: block;
		width: 100%;
		height: 100%;
		min-height: 0;
		object-fit: contain;
	}
	.angaben,
	.feld {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		min-width: 0;
	}
	.angaben {
		gap: var(--abstand-4);
	}
	label {
		font-weight: 700;
	}
	label small,
	.leise {
		color: var(--text-leise);
		font-size: var(--text-klein);
		font-weight: 400;
	}
	p {
		margin: 0;
	}
	input {
		width: 100%;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-klein);
		background: var(--flaeche);
		color: inherit;
		font: inherit;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.marken {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.marken li {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		padding-left: var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: var(--erfolg-flaeche);
	}
	.marken li.ohne {
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
	}
	.marken span {
		display: flex;
		flex-direction: column;
		padding-block: var(--abstand-1);
	}
	.marken button {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border: 0;
		background: none;
		color: inherit;
		cursor: pointer;
	}
	.treffer {
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-klein);
		overflow: hidden;
	}
	.treffer button {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-3);
		width: 100%;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 0;
		background: var(--flaeche);
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.treffer li + li {
		border-top: 1px solid var(--farbe-linie);
	}
	.treffer button:hover {
		background: var(--akzent-hell);
	}
	.treffer small {
		color: var(--text-leise);
		white-space: nowrap;
	}
	.treffer small.nein,
	.warnung {
		color: var(--warnung);
		font-weight: 700;
	}
	.nebenbei {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	@media (min-width: 760px) {
		.spalten {
			grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
		}
		.buehne {
			height: min(48vh, 460px);
		}
	}
</style>
