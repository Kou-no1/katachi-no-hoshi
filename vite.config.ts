import { movieMedia } from './scripts/movies/media-plugin.mjs';
import { defineConfig, configDefaults } from 'vitest/config';

export default defineConfig({
  base: './',
  plugins: [movieMedia()],
  test: { exclude: [...configDefaults.exclude, 'work/**'] },
  build: { target: 'es2022' },
});
