/* Light lint rules: catch real mistakes, not style. Run with: npx eslint@9 . */
'use strict';
const browser = { window: 'readonly', document: 'readonly', navigator: 'readonly', location: 'readonly', history: 'readonly', localStorage: 'readonly',
  matchMedia: 'readonly', requestAnimationFrame: 'readonly', cancelAnimationFrame: 'readonly', setTimeout: 'readonly', clearTimeout: 'readonly',
  performance: 'readonly', URL: 'readonly', Blob: 'readonly', Intl: 'readonly', crypto: 'readonly', atob: 'readonly', confirm: 'readonly',
  globalThis: 'readonly', self: 'readonly', caches: 'readonly', fetch: 'readonly', Request: 'readonly', AudioContext: 'readonly' };
const node = { require: 'readonly', module: 'writable', __dirname: 'readonly', process: 'readonly', console: 'readonly', Buffer: 'readonly' };
module.exports = [
  { ignores: ['charts.js', 'recordings.js', 'vendor/**'] },
  {
    files: ['**/*.js', '**/*.cjs'],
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
