import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);

const CHROME =
  process.env.CHROME_PATH ??
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const distDir = join(root, 'dist');
const uploadsDir = join(root, 'public', 'uploads');
const careerFile = join(root, 'src', 'features', 'resume', 'data', 'career.ts');
const stampFile = join(root, 'scripts', 'pdf-stamp.json');

// Модули, из которых набран текст внутри PDF. Их хэш и стережёт `pdfStamp.spec.ts`:
// правка буллета или навыка без перепечатки файлов иначе проходит молча —
// `PDF_EXPERIENCE_YEARS` ловит только смену года, а не текста. Вёрстка сюда
// намеренно не входит: тогда guard дёргался бы на любой правке компонента.
const CONTENT_FILES = [
  'src/features/resume/data/contacts.ts',
  'src/features/resume/data/jobs.ts',
  'src/features/resume/data/skills.ts',
  'src/features/resume/locales/en.ts',
  'src/features/resume/locales/ru.ts',
];

// Английскую версию печатаем с `/en/`, а не с корня. Инлайн-скрипт в
// index.html уводит с `/` на `/ru/`, когда storage пуст, а navigator.languages
// начинается с ru — на русской системе английский PDF молча стал бы вторым
// русским. Инвариант «уводим только с корня» делает безопасным любой другой
// путь, а localeFromPath всё равно читает только префикс `/ru`.
const PAGES = [
  {
    route: '/en/',
    source: 'index.html',
    file: 'CV_ROMAN_BARAKHVOSTOV_FRONTEND_REACT_DEVELOPER_EN.pdf',
  },
  {
    route: '/ru/',
    source: 'ru/index.html',
    file: 'CV_ROMAN_BARAKHVOSTOV_FRONTEND_REACT_DEVELOPER_RU.pdf',
  },
];

const MIME = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml; charset=utf-8',
};

const resolveFile = (urlPath) => {
  const page = PAGES.find((candidate) => candidate.route === urlPath);

  if (page) {
    return join(distDir, page.source);
  }

  const clean = normalize(decodeURIComponent(urlPath)).replace(
    /^(\.\.[/])+/,
    '',
  );
  const target = join(
    distDir,
    clean.endsWith('/') ? `${clean}index.html` : clean,
  );

  return target.startsWith(distDir) ? target : null;
};

const serveDist = () =>
  new Promise((ready) => {
    const server = createServer((request, response) => {
      const target = resolveFile(
        new URL(request.url, 'http://localhost').pathname,
      );

      if (target === null) {
        response.writeHead(403).end();

        return;
      }

      stat(target).then(
        () => {
          response.writeHead(200, {
            'content-type': MIME[extname(target)] ?? 'application/octet-stream',
          });
          createReadStream(target).pipe(response);
        },
        () => response.writeHead(404).end(),
      );
    });

    server.listen(0, '127.0.0.1', () =>
      ready({ server, origin: `http://127.0.0.1:${server.address().port}` }),
    );
  });

const print = async (origin, profileDir, page) => {
  const out = join(uploadsDir, page.file);

  // Свежий профиль: в обычном localStorage мог лежать `rb-resume-lang`, и
  // тогда страница ушла бы на другую локаль.
  await run(CHROME, [
    '--headless',
    '--disable-gpu',
    '--no-sandbox',
    '--no-pdf-header-footer',
    `--user-data-dir=${profileDir}`,
    '--virtual-time-budget=10000',
    `--print-to-pdf=${out}`,
    `${origin}${page.route}`,
  ]);

  const { size } = await stat(out);

  console.log(`public/uploads/${page.file} (${Math.round(size / 1024)} KB)`);
};

// Имя файла идёт в хэш вместе с содержимым: иначе переименование или
// перестановка модулей прошли бы незамеченными.
const hashContent = async () => {
  const hash = createHash('sha256');

  for (const file of CONTENT_FILES) {
    hash.update(file);
    hash.update(await readFile(join(root, file)));
  }

  return hash.digest('hex').slice(0, 16);
};

const stampContent = async () => {
  const hash = await hashContent();

  // Формат совпадает с выводом Prettier, чтобы `npm run format` не трогал файл.
  await writeFile(
    stampFile,
    `${JSON.stringify({ files: CONTENT_FILES, hash }, null, 2)}\n`,
    'utf8',
  );

  console.log(`scripts/pdf-stamp.json → ${hash}`);
};

const stampExperienceYears = async () => {
  const source = await readFile(careerFile, 'utf8');
  const startYear = Number(source.match(/CAREER_START_YEAR = (\d+)/)?.[1]);

  if (!Number.isFinite(startYear)) {
    throw new Error(`CAREER_START_YEAR not found in ${careerFile}`);
  }

  const years = new Date().getFullYear() - startYear;

  await writeFile(
    careerFile,
    source.replace(
      /PDF_EXPERIENCE_YEARS = \d+/,
      `PDF_EXPERIENCE_YEARS = ${years}`,
    ),
    'utf8',
  );

  console.log(`PDF_EXPERIENCE_YEARS → ${years}`);
};

await stat(distDir).catch(() => {
  throw new Error('dist/ not found — run `npm run build` first');
});

const { server, origin } = await serveDist();
const profileDir = await mkdtemp(join(tmpdir(), 'rb-pdf-'));

try {
  for (const page of PAGES) {
    await print(origin, profileDir, page);
  }

  await stampExperienceYears();
  await stampContent();
} finally {
  server.close();
  await rm(profileDir, { recursive: true, force: true });
}
