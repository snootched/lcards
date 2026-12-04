<script setup lang="ts">
// The Credits page's font table (doc/credits.md): every font LCARdS ships, with
// its author and licence, from src/assets/fonts/fonts.json, so nothing here is
// typed by hand. Bring-your-own fonts are on the Fonts page.
import { withBase } from 'vitepress'
import manifest from '../../../src/assets/fonts/fonts.json'

type Font = { displayName: string; status: string; author?: string | null; credit?: string; licence?: string; source?: string | null }
const LICENCE: Record<string, string> = {
  'OFL-1.1': 'SIL Open Font License 1.1',
  charityware: 'Charityware (notice in the font)',
}
const rows = Object.entries(manifest.fonts as Record<string, Font>)
  .filter(([, f]) => f.status === 'shipped')
  .map(([key, f]) => ({ key, ...f }))
  // Antonio (the default) first, then A to Z
  .sort((a, b) => Number(b.key === 'Antonio') - Number(a.key === 'Antonio') || a.displayName.localeCompare(b.displayName))
const fontsPage = withBase('/configuration/fonts')
</script>

<template>
  <table class="font-table">
    <thead>
      <tr>
        <th>Font</th>
        <th>Key</th>
        <th>Author</th>
        <th>License</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="r in rows" :key="r.key">
        <td>
          <a v-if="r.source && r.source.startsWith('https://')" :href="r.source" target="_blank" rel="noopener">{{ r.displayName }}</a>
          <span v-else>{{ r.displayName }}</span>
        </td>
        <td><code>{{ r.key }}</code></td>
        <td>{{ r.author || 'not named in the file' }}<template v-if="r.credit"><br><small>{{ r.credit }}</small></template></td>
        <td>{{ LICENCE[r.licence ?? ''] ?? r.licence }}</td>
      </tr>
    </tbody>
  </table>
  <p class="font-footnote">
    The license texts and the notices copied from the font files ship with the integration in
    <code>fonts/LICENSES/</code>. Fonts LCARdS doesn't include are on the <a :href="fontsPage">Fonts</a> page.
  </p>
</template>

<style scoped>
.font-footnote {
  font-size: 0.9em;
  color: var(--vp-c-text-2);
}
</style>
