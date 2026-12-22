import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';

export default defineConfig([
  ...nextVitals, ...nextTypescript,
  globalIgnores(['.next/**', '.data/**', '.audit*/**', '.npm-cache/**',
    'stitch_corexgym_digital_experience_platform/**', 'next-env.d.ts', '.audit.cjs']),
]);

