<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';

	/* Was eine Gruppenleitung gerade nicht darf: je Recht eine Marke mit Schloss. */
	let { titel }: { titel: readonly string[] } = $props();
</script>

{#if titel.length}
	<ul class="gesperrt" aria-label="Darf gerade nicht">
		{#each titel as t (t)}
			<li><Icon name="lock" groesse={12} />{t}</li>
		{/each}
	</ul>
{/if}

<style>
	.gesperrt {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-1);
		width: 100%;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 1px var(--abstand-2);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		color: var(--text-leise);
		font-size: var(--text-etikett);
		font-weight: 700;
	}
</style>
