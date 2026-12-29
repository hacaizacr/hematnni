import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distIndexPath = path.join(rootDir, 'dist', 'index.html');
const distShellPath = path.join(rootDir, 'dist', '_shell.html');
const generatedModulePath = path.join(rootDir, 'api', '_generatedShell.js');

function readDotEnvLocal() {
  const result = {};
  for (const fileName of ['.env.local', '.env']) {
    const filePath = path.join(rootDir, fileName);
    if (!fs.existsSync(filePath)) continue;
    const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim();
      if (!(key in result)) {
        result[key] = val;
      }
    }
  }
  return result;
}

if (!fs.existsSync(distIndexPath)) {
  throw new Error(`No se encontró ${distIndexPath}. Ejecuta vite build primero.`);
}

const html = fs.readFileSync(distIndexPath, 'utf8');
const localEnv = readDotEnvLocal();

const buildEnv = {
  supabaseUrl:
    process.env.VITE_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    localEnv.VITE_SUPABASE_URL ||
    '',
  supabaseKey:
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    localEnv.VITE_SUPABASE_PUBLISHABLE_KEY ||
    '',
};

const moduleSource = `// Generado automáticamente por scripts/prepare-ssr.mjs durante npm run build
export const SHELL_HTML = ${JSON.stringify(html)};
export const BUILD_ENV = ${JSON.stringify(buildEnv)};
`;

fs.writeFileSync(generatedModulePath, moduleSource, 'utf8');
fs.renameSync(distIndexPath, distShellPath);

// Asegurar que ningún archivo estático sombree los endpoints dinámicos /sitemap.xml y /llms.txt
for (const staticName of ['sitemap.xml', 'llms.txt']) {
  const candidate = path.join(rootDir, 'dist', staticName);
  if (fs.existsSync(candidate)) {
    fs.unlinkSync(candidate);
  }
}

console.log('✓ Plantilla SSR preparada en api/_generatedShell.js y dist/_shell.html');
