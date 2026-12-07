<script setup lang="ts">
// The About page's table of third-party material that does not come from npm
// (doc/credits.md): ported code, documentation in the skill, pictures, sounds, SVGs and
// data. Rows come from material.data.js (scripts/data/third-party-material.json).
import { data } from './material.data.js'

const SHIPS = { bundle: 'Integration', skill: 'Skill and plugin', docs: 'Docs site' }
const rows = data.rows
const where = (ships: string[]) => ships.map(s => SHIPS[s] ?? s).join(', ')
</script>

<template>
  <table class="material-table">
    <thead>
      <tr>
        <th>Material</th>
        <th>By</th>
        <th>License</th>
        <th>In</th>
        <th>Used for</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="r in rows" :key="r.id">
        <td><a :href="r.url" target="_blank" rel="noopener">{{ r.name }}</a></td>
        <td>{{ r.authors }}</td>
        <td><a :href="r.license_url" target="_blank" rel="noopener">{{ r.license }}</a></td>
        <td>{{ where(r.ships) }}</td>
        <td>{{ r.summary }}</td>
      </tr>
    </tbody>
  </table>
</template>
