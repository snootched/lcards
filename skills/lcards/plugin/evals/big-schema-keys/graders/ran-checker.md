---
type: regex
pattern: '[Cc]hecker[^\n]{0,120}(passed|no errors)'
---

The plugin's hook runs the checker on every save, so a Bash call isn't needed: the answer must say the final file passed.
