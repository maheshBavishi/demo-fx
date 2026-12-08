import fs from 'node:fs';
import path from 'node:path';

export const LEGAL_ALIASES = {
  '/kyc': '/kyc-policy',
  '/privacy': '/privacy-policy',
  '/restricted': '/restricted-countries',
};

const ASSET_DIRECTORIES = new Set([
  'fx-scene', 'assets', 'images', 'fonts', 'gl', 'draco', 'basis', 'sounds',
  'textures', 'favicons', '_next', '_nuxt', '_optimized', '__cdn_sanity_io',
]);

export function createPreviewPages({ root, realRoot, release, isPrivate }) {
  const homepage = fs.existsSync(path.join(root, 'fxlyf-home.html')) ? 'fxlyf-home.html' : 'index.html';
  const mappedFiles = new Map([
    ['/', homepage],
    ['/index.html', homepage],
    ['/privacy-policy', 'privacy-policy/index.html'],
    // The local logo scene reads this captured payload. Release previews use their own file.
    ...(release ? [] : [['/_payload.json', 'payload-original.json']]),
  ]);
  const navigationCache = new Map();

  function mappedFile(pathname) {
    return mappedFiles.get(pathname.replace(/\/$/, '') || '/');
  }

  function pageFile(pathname) {
    return mappedFile(pathname) || pathname.replace(/^\/+|\/+$/g, '') + '/index.html';
  }

  function sitePages() {
    const pages = ['/'];
    for (const directory of fs.readdirSync(root, { withFileTypes: true })) {
      const name = directory.name;
      if (!directory.isDirectory() || ASSET_DIRECTORIES.has(name) || isPrivate(path.join(realRoot, name))) continue;

      if (fs.existsSync(path.join(root, name, 'index.html'))) pages.push('/' + name);
      if (name !== 'blog') continue;

      for (const article of fs.readdirSync(path.join(root, name), { withFileTypes: true })) {
        if (article.isDirectory() && fs.existsSync(path.join(root, name, article.name, 'index.html'))) {
          pages.push('/blog/' + article.name);
        }
      }
    }
    return pages;
  }

  function sitemap(origin) {
    const urls = sitePages().filter(page => !LEGAL_ALIASES[page]).map(page => {
      let lastModified = '';
      try {
        lastModified = fs.statSync(path.join(root, pageFile(page))).mtime.toISOString().slice(0, 10);
      } catch {
        // The sitemap can still list a page if its timestamp is unavailable.
      }
      const dateTag = lastModified ? '<lastmod>' + lastModified + '</lastmod>' : '';
      return '  <url><loc>' + origin + page + '</loc>' + dateTag + '</url>';
    });

    return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
      + urls.join('\n') + '\n</urlset>\n';
  }

  function navigationData(pathname) {
    const file = path.resolve(root, pageFile(pathname));
    if (!file.startsWith(root + path.sep)) return null;

    let stat;
    try {
      stat = fs.statSync(file);
      if (!stat.isFile() || isPrivate(fs.realpathSync.native(file))) return null;
    } catch {
      return null;
    }

    const cached = navigationCache.get(file);
    if (cached && cached.mtime === stat.mtimeMs) return cached;

    // Next.js appends page data in type-1 records inside the captured HTML.
    const html = fs.readFileSync(file, 'utf8');
    const records = html.matchAll(/self\.__next_f\.push\((\[[\s\S]*?\])\)<\/script>/g);
    let body = '';
    for (const [, record] of records) {
      try {
        const [type, value] = JSON.parse(record);
        if (type === 1 && typeof value === 'string') body += value;
      } catch {
        // Ignore an invalid record and continue reading the rest of the page.
      }
    }

    const entry = { mtime: stat.mtimeMs, file: file + '#rsc', buf: Buffer.from(body) };
    navigationCache.set(file, entry);
    return body ? entry : null;
  }

  return { mappedFile, navigationData, sitemap };
}
