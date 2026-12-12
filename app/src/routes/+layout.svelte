<script>
  import '../app.css';
  import { onMount } from 'svelte';
  import { dev } from '$app/environment';
  import { config } from '$lib/config.js';
  import { startKiosk } from '$lib/kiosk.js';
  import DebugOverlay from '$lib/components/DebugOverlay.svelte';
  let { children } = $props();

  const SIGNATURE = `
          _''''_
          # @  '_
#_________#   %%%%
#              %%%%%
#                %%
'_                 #
 '_               _'
   '__          __'
      '%%''''%%'
       %%%%  %%%%

Designed and coded with love by Giacomo Nanni.
https://giacomo.website
`;

  onMount(() => {
    console.log('%c%s', 'font-family: monospace; line-height: 1.2', SIGNATURE);
    startKiosk();
    if (!dev && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/service-worker.js').catch(() => {});
    }
  });
</script>

{@render children()}

{#if config.debug}
  <DebugOverlay />
{/if}
