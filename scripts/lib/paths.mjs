// Well-known locations in this repository.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
/** The PDF Toolbox application (the only app that is built and deployed). */
export const appDir = path.join(repoRoot, 'apps', 'pdf-toolbox');
export const sharedDir = path.join(repoRoot, 'shared');
export const distDir = path.join(repoRoot, 'dist');
