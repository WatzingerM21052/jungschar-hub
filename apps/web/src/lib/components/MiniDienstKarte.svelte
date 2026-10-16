<script lang="ts">
	import Bestaetigung from './Bestaetigung.svelte';
	import type { MiniDienst } from '#lib/demo/daten.ts';
	import {
		demo,
		dienstSchluessel,
		dienstZusagen,
		tauschAnfragen,
		tauschZurueckziehen,
		zusageZuruecknehmen
	} from '#lib/demo/zustand.svelte.ts';
	import { formatTag, formatUhrzeit } from '#lib/format.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	let { dienst }: { dienst: MiniDienst } = $props();

	const schluessel = $derived(dienstSchluessel(dienst.gottesdienstId, dienst.dienst, dienst.mini));
	const status = $derived(
		demo.tausch.some(
			(t) =>
				t.gottesdienstId === dienst.gottesdienstId &&
				t.rolle === dienst.dienst &&
				t.von === dienst.mini
		)
			? 'tausch'
			: demo.zugesagt.includes(schluessel)
				? 'bestaetigt'
				: 'offen'
	);

	let frageZusage = $state(false);
	let frageTausch = $state(false);

	function zusagen() {
		dienstZusagen(schluessel);
		melden(`${dienst.mini} ist für ${formatTag(dienst.datum)} eingetragen.`);
	}
	function tausch() {
		tauschAnfragen(dienst.gottesdienstId, dienst.dienst, dienst.mini);
		melden('Tauschanfrage an die Minis der Gruppe geschickt.');
	}
	function rueckgaengig() {
		if (status === 'tausch') {
			tauschZurueckziehen(dienst.gottesdienstId, dienst.dienst, dienst.mini);
			melden('Tauschanfrage zurückgezogen.');
		} else {
			zusageZuruecknehmen(schluessel);
			melden('Zusage zurückgenommen.');
		}
	}
</script>

<article class="dienst" aria-labelledby="dienst-{dienst.id}">
	<div class="kopf">
		<h2 id="dienst-{dienst.id}">Mini-Dienst · {dienst.mini}</h2>
		<span class="wann">{formatTag(dienst.datum)} · {formatUhrzeit(dienst.datum)}</span>
	</div>
	<p>{dienst.dienst} beim {dienst.gottesdienst} · {dienst.treffpunkt}</p>

	{#if status === 'offen'}
		<div class="knoepfe">
			<button type="button" class="zweit" onclick={() => (frageTausch = true)}
				>Tausch anfragen</button
			>
			<button type="button" class="haupt" onclick={() => (frageZusage = true)}>Bin da</button>
		</div>
	{:else}
		<p class="rueckmeldung">
			{status === 'bestaetigt'
				? 'Danke! Der Dienst ist bestätigt.'
				: 'Tauschanfrage an die Minis der Gruppe geschickt. Die Mini-Verantwortlichen bestätigen den Tausch.'}
			<button type="button" class="link" onclick={rueckgaengig}>Rückgängig</button>
		</p>
	{/if}
</article>

<Bestaetigung
	bind:offen={frageZusage}
	titel="Dienst zusagen?"
	bestaetigenText="Ja, {dienst.mini} ist da"
	onbestaetigen={zusagen}
>
	{dienst.mini} übernimmt <strong>{dienst.dienst}</strong> am {formatTag(dienst.datum)} um {formatUhrzeit(
		dienst.datum
	)} Uhr ({dienst.treffpunkt}).
</Bestaetigung>

<Bestaetigung
	bind:offen={frageTausch}
	titel="Tausch anfragen?"
	bestaetigenText="Anfrage schicken"
	onbestaetigen={tausch}
>
	Die Anfrage geht an alle Minis der Gruppe. Bis jemand übernimmt und die Mini-Verantwortlichen den
	Tausch bestätigen, bleibt
	{dienst.mini} eingeteilt.
</Bestaetigung>

<style>
	.dienst {
		background: var(--flaeche);
		border-radius: var(--radius-blatt-b);
		padding: 18px;
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.kopf {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 8px;
		flex-wrap: wrap;
	}
	h2 {
		margin: 0;
		font-size: 16px;
		font-weight: 700;
	}
	.wann {
		font-size: 13px;
		color: var(--text-leise);
	}
	p {
		margin: 0;
		font-size: 14px;
		color: var(--text-leise);
	}
	.knoepfe {
		display: flex;
		gap: 8px;
	}
	button {
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.knoepfe button {
		flex: 1 1 0;
		min-height: 44px;
		border-radius: var(--radius-pille);
	}
	.zweit {
		border: 1.5px solid var(--akzent);
		background: var(--flaeche);
		color: var(--akzent);
	}
	.haupt {
		border: none;
		background: var(--akzent);
		color: var(--akzent-text);
	}
	.rueckmeldung {
		background: var(--akzent-hell);
		color: var(--navigation);
		border-radius: 14px;
		padding: 10px 12px;
	}
	.link {
		border: none;
		background: none;
		color: var(--akzent);
		text-decoration: underline;
		padding: 0 0 0 6px;
		min-height: 0;
	}
</style>
