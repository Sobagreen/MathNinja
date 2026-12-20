// Собирает веб-версию игры в папку www/ — её использует Capacitor для APK.
// Копируем только то, что нужно игре: никаких android/, node_modules и служебных файлов.
import { cpSync, existsSync, rmSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'www');

const FILES = ['index.html', 'styles.css'];
const DIRS = ['src'];

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

for (const f of FILES) {
  const from = join(root, f);
  if (!existsSync(from)) throw new Error(`Не найден файл: ${f}`);
  cpSync(from, join(out, f));
}
for (const d of DIRS) {
  const from = join(root, d);
  if (!existsSync(from)) throw new Error(`Не найдена папка: ${d}`);
  cpSync(from, join(out, d), { recursive: true });
}

console.log(`www/ собран: ${[...FILES, ...DIRS].join(', ')}`);
