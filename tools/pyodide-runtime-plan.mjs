import {createHash} from 'node:crypto';

export const PYODIDE_VERSION = '314.0.7';
export const REQUIRED_ROOTS = Object.freeze(['numpy', 'pandas', 'scikit-learn', 'matplotlib']);
export const CORE_FILES = Object.freeze(['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']);
export const MAX_CLOUDFLARE_ASSET_BYTES = 25 * 1024 * 1024;

export function sha256(bytes) { return createHash('sha256').update(bytes).digest('hex'); }
export function safeFilename(name) {
  if (typeof name !== 'string' || name.length > 255 || !/^[a-zA-Z0-9._+\-]+$/.test(name) || name.startsWith('.') || name.includes('..')) {
    throw Error('UNSAFE_PYODIDE_FILENAME: ' + String(name));
  }
  return name;
}
export function createPlan(lock, roots = REQUIRED_ROOTS) {
  if (!lock || typeof lock !== 'object' || typeof lock.packages !== 'object' || !lock.packages) throw Error('INVALID_PYODIDE_LOCKFILE');
  if (lock.info?.version && lock.info.version !== PYODIDE_VERSION) throw Error('PYODIDE_VERSION_MISMATCH: '+lock.info.version);
  const packages = lock.packages;
  const visiting = new Set(), selected = new Set();
  function visit(name) {
    if (selected.has(name)) return;
    if (visiting.has(name)) throw Error('CYCLIC_PYODIDE_DEPENDENCY: '+name);
    const entry = packages[name];
    if (!entry || !Array.isArray(entry.depends)) throw Error('MISSING_PYODIDE_PACKAGE_OR_DEPENDENCIES: '+name);
    visiting.add(name);
    for (const dep of entry.depends) visit(dep);
    visiting.delete(name);
    selected.add(name);
  }
  for (const root of roots) visit(root);
  const assets = [...selected].sort().map(name => {
    const pkg = packages[name];
    const file = safeFilename(pkg.file_name);
    if (!/\.(?:whl|zip)$/.test(file)) throw Error('UNEXPECTED_PYODIDE_PACKAGE_FILE: '+file);
    if (!/^[a-f0-9]{64}$/.test(pkg.sha256 || '')) throw Error('MISSING_PYODIDE_SHA256: '+name);
    return {package: name, file, sha256: pkg.sha256};
  });
  if (new Set(assets.map(asset => asset.file)).size !== assets.length) throw Error('DUPLICATE_WHEEL_FILENAME');
  return {version: PYODIDE_VERSION, roots: [...roots], packages: [...selected].sort(), assets};
}
