/**
 * Browser-only Python execution engine. No auth, grading or XP state is accepted.
 * Dependency injection keeps the exact worker protocol testable without downloading WASM.
 */
export const PYODIDE_VERSION = '314.0.7';
export const ALLOWED_PACKAGES = Object.freeze(['numpy', 'pandas', 'scikit-learn', 'matplotlib']);
const ALLOWED = new Set(ALLOWED_PACKAGES);

export function validatedPackages(value, fallback = ['numpy']) {
  if (!Array.isArray(value) || value.length > ALLOWED.size || value.some(p => typeof p !== 'string' || !ALLOWED.has(p))) {
    throw new Error('INVALID_PYTHON_PACKAGES');
  }
  return [...new Set(value)];
}

export function shortError(error) {
  const message = String(error?.message || error || 'Unknown Python runtime error');
  return message.slice(0, 900);
}

export function createPyodideEngine({ load, emit }) {
  if (typeof load !== 'function' || typeof emit !== 'function') throw Error('INVALID_RUNTIME_ADAPTER');
  let py = null, namespace = null, busy = false, currentRequest = 0, remaining = 12000;
  const loaded = new Set();
  let bootPromise = null;
  const send = (type, extra = {}) => emit({ type, request: currentRequest, ...extra });
  function output(message) {
    if (!remaining) return;
    const line = (String(message) + '\n').slice(0, remaining);
    remaining -= line.length;
    send('output', {text: line});
    if (!remaining) send('output', {text: '\n[Output shortened]\n'});
  }
  async function ensure(packages) {
    for (const pkg of validatedPackages(packages)) {
      if (loaded.has(pkg)) continue;
      send('package-start', {name: pkg});
      try {
        await py.loadPackage(pkg);
        if (pkg === 'matplotlib') {
          // Force an image backend in a worker (no browser DOM or pop-up windows).
          await py.runPythonAsync("import matplotlib; matplotlib.use('Agg', force=True)");
        }
      } catch (error) {
        const failure = new Error(shortError(error));
        failure.code = 'PYTHON_PACKAGE_FAILED';
        failure.packageName = pkg;
        throw failure;
      }
      loaded.add(pkg);
      send('package-done', {name: pkg});
    }
  }
  async function init(packages) {
    if (py) {
      await ensure(packages);
      send('ready');
      return;
    }
    send('runtime-start', {version: PYODIDE_VERSION});
    try {
      bootPromise ??= load();
      py = await bootPromise;
    } catch (error) {
      const failure = new Error(shortError(error));
      failure.code = 'PYTHON_CORE_FAILED';
      throw failure;
    }
    send('stage'); // Maintains the published Lab worker protocol.
    await ensure(packages);
    py.setStdin({error: true});
    py.setStdout({batched: output});
    py.setStderr({batched: output});
    send('ready');
  }
  async function execute(d) {
    if (!py || typeof d.code !== 'string' || d.code.length > 20000 || !['run', 'console'].includes(d.type)) {
      throw new Error('INVALID_PYTHON_RUN');
    }
    if (d.type === 'run') {
      if (typeof d.bootstrap !== 'string' || d.bootstrap.length > 20000) throw Error('INVALID_PYTHON_BOOTSTRAP');
      namespace?.destroy?.();
      namespace = py.toPy({__name__: '__main__'});
      const bootResult = await py.runPythonAsync(d.bootstrap, {globals: namespace, filename: 'dataset.py'});
      bootResult?.destroy?.();
    }
    if (!namespace) throw Error('Run your editor code before using the console.');
    if (d.type === 'run' && loaded.has('matplotlib')) {
      // Do not leak figures from a previous run, even if this stage has no chart.
      await py.runPythonAsync('import matplotlib.pyplot as _plt; _plt.close("all")', {globals: namespace});
    }
    const result = await py.runPythonAsync(d.code, {
      globals: namespace,
      filename: d.type === 'console' ? '<console>' : 'exercise.py',
    });
    try {
      if (d.type === 'console' && result !== undefined) {
        const repr = py.runPython('repr');
        try { output(repr(result)); } finally { repr?.destroy?.(); }
      }
    } finally { result?.destroy?.(); }
    if (d.type === 'run' && ['linear-regression-v1','gradient-descent-v1'].includes(d.mission) && loaded.has('matplotlib')) {
      try {
        const image = await py.runPythonAsync(`
import base64 as _b64, io as _io
import matplotlib.pyplot as _plt
_figs = [_plt.figure(n) for n in _plt.get_fignums()]
_plot_png = ''
if _figs:
    _out = _io.BytesIO()
    _figs[-1].savefig(_out, format='png', dpi=105, bbox_inches='tight', facecolor='white')
    if _out.tell() <= 300000:
        _plot_png = _b64.b64encode(_out.getvalue()).decode('ascii')
_plot_png
`, {globals: namespace, filename: 'matplotlib-output.py'});
        if (typeof image === 'string' && image.length >= 64 && image.length < 410000 &&
            image.length % 4 === 0 && /^iVBORw0KGgoAAAANSUhEUg[A-Za-z0-9+/]*={0,2}$/.test(image)) {
          send('plot', {base64: image});
        }
      } catch (error) {
        send('plot-error', {code: 'PLOT_EXPORT_FAILED', detail: shortError(error)});
      }
    }
    if (d.type === 'run' && typeof d.previewCode === 'string' && d.previewCode.length < 6000) {
      try {
        const raw = await py.runPythonAsync(d.previewCode, {globals: namespace, filename: 'practice-preview.py'});
        if (typeof raw === 'string' && raw.length < 50000) send('preview', {value: JSON.parse(raw)});
      } catch { /* Old mission practice visualizations never alter the code result. */ }
    }
    send('done');
  }
  async function handle(d) {
    if (!d || typeof d.type !== 'string' || busy) {
      if (d && busy) emit({type: 'busy-error', request: d.request, code: 'PYTHON_WORKER_BUSY'});
      return;
    }
    busy = true;
    currentRequest = d.request;
    remaining = 12000;
    try {
      if (d.type === 'init') await init(validatedPackages(d.packages || ['numpy']));
      else if (d.type === 'ensure') {
        if (!py) throw Error('PYTHON_NOT_READY');
        await ensure(validatedPackages(d.packages || []));
        send('packages-ready', {packages: [...loaded]});
      } else if (d.type === 'run' || d.type === 'console') await execute(d);
    } catch (error) {
      const isPackage = error?.code === 'PYTHON_PACKAGE_FAILED';
      const isInit = d.type === 'init';
      send(isInit ? 'load-error' : d.type === 'ensure' ? 'packages-error' : 'error', {
        code: error?.code || (isInit ? 'PYTHON_INIT_FAILED' : 'PYTHON_EXECUTION_FAILED'),
        name: isPackage ? error.packageName : undefined,
        text: shortError(error),
      });
    } finally { busy = false; }
  }
  return {handle, loaded: () => [...loaded]};
}
