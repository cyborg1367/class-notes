// Auth and grading never enter this worker. It executes only learner Python.
const engineURL = new URL('./coding-lab-pyodide-engine.mjs', import.meta.url);
// Reuse the site's existing asset fingerprint to avoid mixing runtime revisions.
engineURL.search = new URL(import.meta.url).search;
const {createPyodideEngine, PYODIDE_VERSION} = await import(engineURL.href);

// A build-time vendored, pinned distribution. Never fetch runtime code from a CDN
// in the student's browser. Preparation instructions: docs/pyodide-runtime.fa.md.
const indexURL = new URL(`./pyodide/v${PYODIDE_VERSION}/`, import.meta.url).href;
const engine = createPyodideEngine({
  emit: message => self.postMessage(message),
  load: async () => {
    const {loadPyodide} = await import(new URL('pyodide.mjs', indexURL).href);
    return loadPyodide({indexURL, packageBaseUrl: indexURL});
  },
});
self.onmessage = event => { void engine.handle(event.data); };
