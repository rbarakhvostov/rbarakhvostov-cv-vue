import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath, pathToFileURL } from 'node:url';

const run = promisify(execFile);

const CHROME =
  process.env.CHROME_PATH ??
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const publicDir = join(root, 'public');

const COLORS = {
  bg: '#121211',
  surface: '#1e1e1c',
  text: '#ededea',
  role: '#c9c9c4',
  chipBg: '#2b2b28',
  chipFg: '#dedbd4',
  muted: '#b0b0ad',
  ctaBg: '#ededea',
  ctaFg: '#121211',
};

const NAME = 'Roman Barakhvostov';
const ROLE = 'Senior Frontend Developer';
const STACK = ['React', 'Next.js', 'TypeScript', 'Vue'];
const SITE = 'roman-barakhvostov-cv.netlify.app';
const CTA = 'View resume';

const ogCard = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=block"
      rel="stylesheet"
    />
    <style>
      * { box-sizing: border-box; margin: 0; }
      html, body { width: 1200px; height: 630px; }
      body {
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 26px;
        padding: 0 86px 96px;
        background: ${COLORS.bg};
        color: ${COLORS.text};
        font-family: Inter, system-ui, sans-serif;
        -webkit-font-smoothing: antialiased;
      }
      h1 {
        font-size: 92px;
        font-weight: 600;
        letter-spacing: -0.032em;
        line-height: 1.02;
      }
      .role {
        font-size: 40px;
        font-weight: 500;
        letter-spacing: -0.012em;
        color: ${COLORS.role};
      }
      .stack {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
      }
      .chip {
        padding: 9px 20px;
        border-radius: 999px;
        background: ${COLORS.chipBg};
        font-size: 25px;
        color: ${COLORS.chipFg};
      }
      .footer {
        position: absolute;
        right: 86px;
        bottom: 54px;
        left: 86px;
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      .cta {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 14px 30px;
        border-radius: 999px;
        background: ${COLORS.ctaBg};
        font-size: 27px;
        font-weight: 600;
        letter-spacing: -0.005em;
        color: ${COLORS.ctaFg};
      }
      .site {
        font-size: 24px;
        letter-spacing: 0.01em;
        color: ${COLORS.muted};
      }
    </style>
  </head>
  <body>
    <h1>${NAME}</h1>
    <p class="role">${ROLE}</p>
    <div class="stack">
      ${STACK.map((item) => `<span class="chip">${item}</span>`).join('\n      ')}
    </div>
    <div class="footer">
      <span class="cta">${CTA} <span aria-hidden="true">→</span></span>
      <span class="site">${SITE}</span>
    </div>
  </body>
</html>
`;

const iconCard = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <style>
      * { box-sizing: border-box; margin: 0; }
      html, body { width: 180px; height: 180px; }
      body {
        display: flex;
        align-items: center;
        justify-content: center;
        background: ${COLORS.bg};
      }
      img { width: 136px; height: 136px; }
    </style>
  </head>
  <body>
    <img src="${pathToFileURL(join(publicDir, 'cv.svg')).href}" alt="" />
  </body>
</html>
`;

const shoot = async (workDir, html, name, width, height) => {
  const page = join(workDir, `${name}.html`);

  await writeFile(page, html, 'utf8');
  await run(CHROME, [
    '--headless',
    '--disable-gpu',
    '--no-sandbox',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    `--window-size=${width},${height}`,
    `--screenshot=${join(publicDir, `${name}.png`)}`,
    '--virtual-time-budget=6000',
    pathToFileURL(page).href,
  ]);

  console.log(`public/${name}.png (${width}×${height})`);
};

const workDir = await mkdtemp(join(tmpdir(), 'rb-og-'));

try {
  await shoot(workDir, ogCard, 'og-image', 1200, 630);
  await shoot(workDir, iconCard, 'apple-touch-icon', 180, 180);

  const version = createHash('sha256')
    .update(await readFile(join(publicDir, 'og-image.png')))
    .digest('hex')
    .slice(0, 8);

  console.log(
    `OG_IMAGE_VERSION in src/features/resume/data/seo.ts → '${version}'`,
  );
} finally {
  await rm(workDir, { recursive: true, force: true });
}
