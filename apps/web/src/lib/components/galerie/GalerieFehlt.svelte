<script lang="ts">
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { galerieLaden } from '#lib/echt/galerie.svelte.ts';
	import { alben } from '#lib/galerie.svelte.ts';
</script>

<InfoBox art="fehlt" titel="Der Server antwortet gerade nicht">
	{alben() ? 'Vielleicht fehlt hier das Neueste.' : 'Darum fehlen hier die Alben.'}
	<Knopf onclick={() => void galerieLaden()}>Noch einmal versuchen</Knopf>
</InfoBox>
