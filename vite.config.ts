import { movieMedia } from './scripts/movies/media-plugin.mjs';
import { offlineGeometry } from './scripts/pwa/offline-plugin.mjs';
import { defineConfig, configDefaults } from 'vitest/config';

export default defineConfig({
  base: './',
  plugins: [movieMedia(), offlineGeometry()],
  test: { exclude: [...configDefaults.exclude, 'work/**'] },
  build: { target: 'es2022' },
});
