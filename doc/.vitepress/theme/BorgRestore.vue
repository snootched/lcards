<script setup lang="ts">
// While a live demo has assimilated the page (the Borg pages' buttons), a way back that
// stays readable: the Borg font replaces the LCARS font of the cards, not the site's, and
// this sits over the scene. Esc does the same. The manager announces the state
// (`lcards-borg-changed` on window, BorgAssimilationManager.js).
import { onMounted, onBeforeUnmount, ref } from 'vue'

const assimilated = ref(false)

function manager(): any {
  return (window as any).lcards?.core?.borgAssimilationManager
}

// The manager announces the end as the restore starts, and refuses a second one itself
function restore() {
  const bam = manager()
  if (bam?.isAssimilated) bam.deassimilate()
}

function onChange(e: Event) {
  assimilated.value = !!(e as CustomEvent).detail?.assimilated
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape' && assimilated.value) restore()
}

onMounted(() => {
  window.addEventListener('lcards-borg-changed', onChange)
  window.addEventListener('keydown', onKey)
  assimilated.value = !!manager()?.isAssimilated
})

onBeforeUnmount(() => {
  window.removeEventListener('lcards-borg-changed', onChange)
  window.removeEventListener('keydown', onKey)
})
</script>

<template>
  <div v-if="assimilated" class="borg-restore">
    <button type="button" @click.stop="restore">
      Restore the page
    </button>
    <span class="hint">or press Esc</span>
  </div>
</template>

<style scoped>
.borg-restore {
  position: fixed;
  left: 50%;
  bottom: 24px;
  transform: translateX(-50%);
  /* over the screen effects' portal (9100) */
  z-index: 10000;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 12px 8px 8px;
  border-radius: 999px;
  background: var(--vp-c-bg-elv);
  box-shadow: var(--vp-shadow-3);
  font-family: var(--vp-font-family-base);
}
.borg-restore button {
  padding: 8px 18px;
  border-radius: 999px;
  border: 0;
  background: var(--vp-c-brand-1);
  color: var(--vp-c-white);
  font: 600 15px var(--vp-font-family-base);
  cursor: pointer;
}
.hint {
  color: var(--vp-c-text-2);
  font-size: 13px;
}
</style>
