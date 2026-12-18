/* Light lint rules: catch real mistakes, not style. Run with: npx eslint@9 . */
'use strict';
const browser = { window: 'readonly', document: 'readonly', navigator: 'readonly', location: 'readonly', history: 'readonly', localStorage: 'readonly',
  matchMedia: 'readonly', requestAnimationFrame: 'readonly', cancelAnimationFrame: 'readonly', setTimeout: 'readonly', clearTimeout: 'readonly',
  performance: 'readonly', URL: 'readonly', Blob: 'readonly', Intl: 'readonly', crypto: 'readonly', atob: 'readonly', confirm: 'readonly',
  globalThis: 'readonly', self: 'readonly', caches: 'readonly', fetch: 'readonly', Request: 'readonly', AudioContext: 'readonly', MutationObserver: 'readonly', EventSource: 'readonly', setInterval: 'readonly', clearInterval: 'readonly' };
const node = { URLSearchParams: 'readonly', require: 'readonly', module: 'writable', __dirname: 'readonly', process: 'readonly', console: 'readonly', Buffer: 'readonly' };
module.exports = [
  { ignores: ['charts.js', 'recordings.js', 'vendor/**'] },
  { files: ['worker.js', 'functions/**/*.js'], languageOptions: { sourceType: 'module', globals: { Response: 'readonly', Request: 'readonly', TextEncoder: 'readonly', crypto: 'readonly', URL: 'readonly' } } },
  {
    files: ['**/*.js', '**/*.cjs'],
    ignores: ['worker.js', 'functions/**'],
    languageOptions: { ecmaVersion: 2023, sourceType: 'script', globals: { ...browser, ...node } },
    rules: {
      'no-undef': 'error', 'no-unused-vars': ['warn', { args: 'none' }], 'no-redeclare': 'error', 'no-dupe-keys': 'error',
      'no-unreachable': 'error', 'no-self-assign': 'error', 'eqeqeq': ['warn', 'smart'], 'no-empty': ['error', { allowEmptyCatch: true }]
    }
  },
  {
    files: ['worker.js', 'functions/**/*.js'],
    languageOptions: { sourceType: 'module', globals: { TextEncoder: 'readonly', Response: 'readonly' } }
  },
  {
    /* The Node server: its own crypto module, not the browser global. */
    files: ['server.js'],
    languageOptions: { globals: { crypto: 'off', URLSearchParams: 'readonly' } }
  }
];

