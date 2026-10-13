<script lang="ts">
	import type { MiniDienst } from '#lib/demo/daten.ts';
	import { formatTag, formatUhrzeit } from '#lib/format.ts';

	let { dienst }: { dienst: MiniDienst } = $props();

	let status = $state<'offen' | 'bestaetigt' | 'tausch'>('offen');
</script>

<article class="dienst" aria-labelledby="dienst-{dienst.id}">
	<div class="kopf">
		<h2 id="dienst-{dienst.id}">Mini-Dienst · {dienst.mini}</h2>
		<span class="wann">{formatTag(dienst.datum)} · {formatUhrzeit(dienst.datum)}</span>
	</div>
	<p>{dienst.dienst} beim {dienst.gottesdienst} · {dienst.treffpunkt}</p>

	{#if status === 'offen'}
		<div class="knoepfe">
			<button type="button" class="zweit" onclick={() => (status = 'tausch')}
				>Tausch anfragen</button
			>
			<button type="button" class="haupt" onclick={() => (status = 'bestaetigt')}>Bin da</button>
		</div>
	{:else}
		<p class="rueckmeldung" role="status">
			{status === 'bestaetigt'
				? 'Danke! Der Dienst ist bestätigt.'
				: 'Tauschanfrage an die Minis der Gruppe geschickt. Die Mini-Verantwortlichen bestätigen den Tausch.'}
			<button type="button" class="link" onclick={() => (status = 'offen')}>Rückgängig</button>
		</p>
	{/if}
</article>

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
