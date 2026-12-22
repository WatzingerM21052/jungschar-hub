<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	/*
	 * Rücklink über dem Seitenkopf (B1 §6): „← Leitungsraum“, „← Verwaltung“,
	 * im Stammblatt „← Gruppe {Name}“. Er ersetzt die Überzeile mit demselben
	 * Wort. Das `aria-label` sagt, wohin es geht;
	 * ohne `bezeichnung` genügt der Text („Alle Kinder“). Einzige Form für „Zurück“ (H-FAD-02).
	 * Der Pfeil ist ein Icon
	 * (`arrow-left`, Rework P1).
	 */
	let { href, text, bezeichnung }: { href: string; text: string; bezeichnung?: string } = $props();
</script>

<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- href kommt fertig aufgelöst -->
<a class="zurueck" {href} aria-label={bezeichnung}
	><Icon name="arrow-left" groesse="1em" /> {text}</a
>

<style>
	.zurueck {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		min-height: 44px;
		margin-bottom: var(--abstand-1);
		color: var(--akzent);
		font-weight: 700;
		text-decoration: none;
	}
	.zurueck:hover {
		text-decoration: underline;
	}
</style>
