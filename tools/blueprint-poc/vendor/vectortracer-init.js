// Hand-rolled "web target" loader for the `vectortracer` npm package.
//
// The package as published (vectortracer@0.1.2) ships a wasm-pack "bundler
// target" build: pkg/vectortracer.js does `import * as wasm from
// "./vectortracer_bg.wasm"`, a static-import form only a bundler with WASM
// plugin support understands. Plain browsers and this no-build POC harness
// can't load it as-is. pkg/vectortracer_bg.js (the actual class/glue code)
// is instantiation-agnostic though — it just calls `__wbg_set_wasm(exports)`
// and expects one import module named "./vectortracer_bg.js" (verified via
// `WebAssembly.Module.imports()`: 39 imports, all under that module name,
// satisfied by vectortracer_bg.js's own exports). So we instantiate the raw
// .wasm ourselves and wire it up the same way the generated init() would.
import * as bg from './vectortracer_bg.js';

let ready = null;

export function initVectortracer(wasmUrl = new URL('./vectortracer_bg.wasm', import.meta.url)) {
  if (!ready) {
    ready = fetch(wasmUrl)
      .then((resp) => resp.arrayBuffer())
      .then((bytes) => WebAssembly.instantiate(bytes, { './vectortracer_bg.js': bg }))
      .then(({ instance }) => {
        bg.__wbg_set_wasm(instance.exports);
        instance.exports.__wbindgen_start();
        return bg;
      });
  }
  return ready;
}
