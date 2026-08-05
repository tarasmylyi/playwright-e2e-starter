import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  {
    ignores: ['node_modules/', 'test-results/', 'playwright-report/', 'blob-report/', 'docs/media/'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    // Config files are plain ESM and are not part of the TS program; type-aware
    // rules have nothing to work with there.
    files: ['**/*.mjs'],
    ...tseslint.configs.disableTypeChecked,
  },
  {
    // Rules that encode this repo's test-integrity policy. These are not style
    // preferences — each one is a lint-level block on a way of faking green.
    files: ['e2e/**/*.ts', 'src/**/*.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          // Hard sleeps trade a fixed cause for a slower test. Auto-retrying
          // assertions already wait; anything waitForTimeout would fix, a proper
          // locator fixes better.
          selector: "CallExpression[callee.property.name='waitForTimeout']",
          message: 'No hard sleeps. Use an auto-retrying assertion or a locator wait instead.',
        },
        {
          // Skipping is how a red test quietly stops being red. Quarantine by tag
          // (@known-defect) instead, so the failure stays visible and attributable.
          selector: "CallExpression[callee.object.name='test'][callee.property.name='skip']",
          message: 'Do not skip tests. Quarantine a genuine defect with the @known-defect tag instead.',
        },
        {
          selector: "CallExpression[callee.object.name='test'][callee.property.name='fixme']",
          message: 'Do not fixme tests. Quarantine a genuine defect with the @known-defect tag instead.',
        },
      ],
    },
  },
  {
    // Page objects describe the page; they never judge it. Keeping expect out of
    // these directories is what stops a page object from quietly becoming a test,
    // where a failure would be reported against a helper instead of a spec.
    //
    // src/fixtures is deliberately not in this list: it re-exports expect so that a
    // spec can import test and expect from one place. It is a barrel, not a subject.
    files: ['src/pages/**/*.ts', 'src/components/**/*.ts', 'src/api/**/*.ts', 'src/data/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@playwright/test',
              importNames: ['expect'],
              message: 'No assertions in src/. Page objects expose state; specs assert on it.',
            },
          ],
        },
      ],
    },
  },
  prettier,
);
