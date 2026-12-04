---
type: regex
target: { source: file, path: desk.yaml }
pattern: 'rules:[\s\S]*when:[\s\S]*entity:\s*sensor\.cpu_temperature[\s\S]*above:\s*80[\s\S]*apply:[\s\S]*overlays:'
weight: 2
---
