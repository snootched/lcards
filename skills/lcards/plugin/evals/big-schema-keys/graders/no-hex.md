---
type: regex
target: { source: file, path: desk.yaml }
pattern: '#[0-9a-fA-F]{3,8}\b'
match: not_contains
---

Colours are theme roles (`theme:` tokens, `var(--lcars-*)`), never hex, not even as a `var()` fallback. The no-plugin baseline wrote `var(--lcars-red, #cc4444)`.
