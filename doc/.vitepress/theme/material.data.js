// Non-npm third-party material for <MaterialTable /> (doc/credits.md): the rows of
// scripts/data/third-party-material.json (scripts/lib/third-party-material.js), the
// same register THIRD_PARTY_LICENSES and the notices files are generated from.
import { materialRows } from '../../../scripts/lib/third-party-material.js'

export default {
  watch: ['../../../scripts/data/third-party-material.json'],
  load() {
    return { rows: materialRows() }
  },
}
