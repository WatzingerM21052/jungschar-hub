<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import RezeptBild from '#lib/components/rezepte/RezeptBild.svelte';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		REZEPT_MAX,
		sammlungSpeichern,
		sammlungUmschalten
	} from '#lib/demo/rezepteAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { rezeptBild, type Rezept } from '#lib/demo/rezepte.ts';

	/*
	 * „Zu Sammlung“ (E2c): je Sammlung ein Haken, wirkt sofort (leicht
	 * umkehrbar, darum ohne Bestätigen). Unten eine neue Sammlung anlegen, in
	 * die das Rezept gleich hineinkommt.
	 */
	let { offen = $bindable(false), rezept }: { offen?: boolean; rezept: Rezept | null } = $props();
	const uid = $props.id();
	let neuName = $state('');
	// Vorschaubild je Sammlung: ein Rezept daraus, möglichst mit einem Bild, das noch keine andere zeigt.
	const titel = $derived.by(() => {
		const vergeben: string[] = [];
		const aus: Record<string, Rezept | null> = {};
		for (const s of demo.rezeptSammlungen) {
			const da = s.rezepte
				.map((id) => demo.rezepte.find((x) => x.id === id))
				.filter((r): r is Rezept => !!r);
			const r = da.find((x) => !vergeben.includes(rezeptBild(x))) ?? da[0] ?? null;
			if (r) vergeben.push(rezeptBild(r));
			aus[s.id] = r;
		}
		return aus;
	});

	function umschalten(id: string, an: boolean) {
		if (!rezept) return;
		const u = sammlungUmschalten(id, rezept.id, an);
		const name = demo.rezeptSammlungen.find((s) => s.id === id)?.name ?? '';
		if (u) melden(an ? `In „${name}“ gelegt.` : `Aus „${name}“ genommen.`, { rueckgaengig: u });
	}
	function neu(e: SubmitEvent) {
		e.preventDefault();
		if (!rezept || !neuName.trim()) return;
		const s = sammlungSpeichern({ name: neuName });
		if (!s) return;
		const u = sammlungUmschalten(s.id, rezept.id, true);
		neuName = '';
		melden('Sammlung angelegt.', {
			rueckgaengig: () => {
				u?.();
				s.umkehr();
			}
		});
	}
</script>

<Bestaetigung
	bind:offen
	groesse="klein"
	icon="bookmark"
	titel="Zu Sammlung"
	erklaerung={rezept ? `„${rezept.name}“ in Sammlungen legen.` : undefined}
	abbrechen={false}
	bestaetigenText="Fertig"
	onbestaetigen={() => {}}
>
	{#if rezept}
		{#if demo.rezeptSammlungen.length}
			<ul class="liste">
				{#each demo.rezeptSammlungen as s (s.id)}
					{@const drin = s.rezepte.includes(rezept.id)}
					<li>
						<label class={['zeile', { drin }]}>
							<span class="vorschau" aria-hidden="true">
								{#if titel[s.id]}<RezeptBild rezept={titel[s.id]!} form="mini" />{:else}<Icon
										name="bookmark"
										groesse={18}
									/>{/if}
							</span>
							<span class="text">
								<span class="name">{s.name}</span>
								<span class="zahl"
									>{s.rezepte.length} {s.rezepte.length === 1 ? 'Rezept' : 'Rezepte'}</span
								>
							</span>
							<input
								type="checkbox"
								checked={drin}
								onchange={(e) => umschalten(s.id, e.currentTarget.checked)}
							/>
							<span class="haken" aria-hidden="true"><Icon name="check" groesse={16} /></span>
						</label>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="leise">Noch keine Sammlung.</p>
		{/if}
		<form class="neu" onsubmit={neu}>
			<label class="unsichtbar" for="{uid}-neu">Neue Sammlung</label>
			<input
				id="{uid}-neu"
				type="text"
				maxlength={REZEPT_MAX.sammlungName}
				placeholder="Neue Sammlung anlegen"
				autocomplete="off"
				bind:value={neuName}
			/>
			<button type="submit" class="knopf-klein" disabled={!neuName.trim()}
				><Icon name="plus" groesse={16} /> Anlegen</button
			>
		</form>
	{/if}
</Bestaetigung>

<style>
	.liste {
		list-style: none;
		margin: 0;
		padding: 2px;
		display: grid;
		gap: 8px;
		max-height: 50vh;
		overflow: auto;
	}
	.zeile {
		position: relative;
		display: grid;
		grid-template-columns: 56px minmax(0, 1fr) 28px;
		align-items: center;
		gap: 12px;
		min-height: 60px;
		padding: 8px 12px 8px 8px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		cursor: pointer;
		transition:
			border-color 0.18s ease,
			background-color 0.18s ease;
	}
	.zeile:hover {
		border-color: color-mix(in srgb, var(--akzent) 55%, var(--farbe-linie));
	}
	.zeile.drin {
		border-color: var(--akzent);
		background: color-mix(in srgb, var(--akzent) 7%, var(--flaeche));
	}
	.zeile:has(input:focus-visible) {
		outline: 2px solid var(--akzent);
		outline-offset: 2px;
	}
	.vorschau {
		display: grid;
		place-items: center;
		width: 56px;
		height: 42px;
		border-radius: 8px;
		overflow: hidden;
		background: color-mix(in srgb, var(--akzent) 10%, var(--flaeche));
		color: var(--akzent);
	}
	.vorschau :global(img) {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.text {
		display: grid;
		min-width: 0;
	}
	.name {
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	.zahl,
	.leise {
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	/* Unsichtbar über der ganzen Zeile: Klick, Tastatur und Vorleser wie gewohnt. */
	.zeile input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}
	.haken {
		display: grid;
		place-items: center;
		width: 26px;
		height: 26px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: 50%;
		color: transparent;
		transition:
			background-color 0.18s ease,
			border-color 0.18s ease,
			color 0.18s ease;
	}
	.drin .haken {
		border-color: var(--akzent);
		background: var(--akzent);
		color: var(--akzent-text);
	}
	.neu {
		display: flex;
		gap: var(--abstand-2);
		margin-top: var(--abstand-3);
	}
	.neu input {
		flex: 1;
		min-width: 0;
		min-height: 44px;
		padding: 0 12px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-klein);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}
	.knopf-klein {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 44px;
		padding: 0 14px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: var(--text-mittel);
		font-weight: 700;
		cursor: pointer;
	}
	.knopf-klein:disabled {
		opacity: 0.5;
		cursor: default;
	}
</style>
