const fs = require('node:fs');
const path = require('node:path');
const rollupNative = path.join(__dirname, '..', 'node_modules', 'rollup', 'dist', 'native.js');
if (!fs.existsSync(rollupNative)) {
  console.warn('Rollup native entry not found; skipping WebAssembly fallback.');
  process.exit(0);
}
const shim = "module.exports = require('@rollup/wasm-node/dist/native.js');\n";
if (fs.readFileSync(rollupNative, 'utf8') !== shim) fs.writeFileSync(rollupNative, shim);
console.log('Configured Rollup to use its WebAssembly build.');
