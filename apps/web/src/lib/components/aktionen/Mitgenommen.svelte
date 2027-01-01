<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { formatTagJahr } from '#lib/format.ts';
	import { mitgenommen } from '#lib/mitnehmen.svelte.ts';

	/* Mitgenommene Aktionen, wenn der Server nicht erreichbar ist (Entscheidung 0051). */
	const liste = $derived(mitgenommen());
</script>

{#if liste.length}
	<section aria-labelledby="mitgenommen">
		<h2 id="mitgenommen">Offline dabei</h2>
		{#each liste as m (m.id)}
			<details open={liste.length === 1}>
				<summary>
					<span><strong>{m.titel}</strong><span class="leise">{m.wann}</span></span>
					<Icon name="chevron-down" groesse={20} />
				</summary>
				<p>{m.wo}, {m.uhrzeit}</p>
				{#if m.ablauf.length}
					<h3>Ablauf</h3>
					<ol>
						{#each m.ablauf as s, i (i)}<li><b>{s.wann}</b><span>{s.was}</span></li>{/each}
					</ol>
				{/if}
				{#each m.tage as t (t.tag)}
					<h3>{t.tag}</h3>
					<ol>
						{#each t.punkte as p, i (i)}
							<li>
								<b>{p.zeit}</b>
								<span
									>{p.was}{#if p.titel}: <strong>{p.titel}</strong>{/if}
									{#if p.text}<span class="leise">{p.text}</span>{/if}
									{#if p.material}<span class="leise">Material: {p.material}</span>{/if}
									{#if p.regen}<span class="leise">Bei Regen: {p.regen}</span>{/if}
								</span>
							</li>
						{/each}
					</ol>
				{/each}
				{#if m.mitbringen.length}
					<h3>Mitbringen</h3>
					<ul>
						{#each m.mitbringen as d (d)}<li>{d}</li>{/each}
					</ul>
				{/if}
				<p class="leise">Stand vom {formatTagJahr(m.am)}</p>
			</details>
		{/each}
	</section>
{/if}

<style>
	section {
		display: grid;
		gap: var(--abstand-3);
		margin-top: var(--abstand-5, 24px);
	}
	h2,
	h3,
	p,
	ol,
	ul {
		margin: 0;
	}
	h2 {
		font-size: var(--text-h3);
	}
	h3 {
		margin: var(--abstand-4) 0 var(--abstand-2);
		font-size: var(--text-normal, 1rem);
	}
	details {
		padding: var(--abstand-4);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
	}
	summary {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-3);
		min-height: 44px;
		list-style: none;
		cursor: pointer;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	summary span {
		display: grid;
	}
	details[open] summary :global(.icon) {
		transform: rotate(180deg);
	}
	.leise {
		display: block;
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	p.leise {
		margin-top: var(--abstand-4);
	}
	ol {
		padding: 0;
		list-style: none;
	}
	ol li {
		display: grid;
		grid-template-columns: 72px minmax(0, 1fr);
		gap: var(--abstand-2);
		padding: var(--abstand-2) 0;
		border-top: 1px solid var(--farbe-linie);
	}
	ol li:first-child {
		border-top: 0;
	}
	ul {
		padding-left: 1.2em;
	}
</style>
