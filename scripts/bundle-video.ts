/** Bundles the composition once for server-side rendering. */
import path from 'node:path';
import { bundle } from '@remotion/bundler';

const outDir = path.resolve('build/video-bundle');
await bundle({
  entryPoint: path.resolve('src/video/remotion-root.tsx'),
  publicDir: path.resolve('public'),
  outDir,
});
console.log(`Video bundled in ${outDir}`);
