// Link-preview tags (Open Graph / Twitter) from the page's own <title> and description (2026-11-29). Shared by
// server.mjs (per request) and build-release.mjs (written into the release files when --site gives the address).
// Review 2026-11-29: only the tags a page LACKS are added (the blog articles already carried og:title / og:type and a
// small "summary" card, so the old all-or-nothing guard skipped og:image / og:url there); every value is escaped.
const attr = (s) => String(s).replace(/&(?!(?:amp|lt|gt|quot|#\d+|#x[0-9a-f]+);)/gi, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export function withSocialTags(html, url, origin) {
  const head = html.slice(0, html.indexOf('</head>') + 1 || html.length);
  const has = (kind, name) => new RegExp(`<meta[^>]+${kind}="${name.replace(/:/g, ':')}"`, 'i').test(head);
  const title = (/<title>([^<]*)<\/title>/.exec(head) || [])[1] || 'Fxlyf';          // already HTML text
  const desc = (/<meta name="description" content="([^"]*)"/.exec(head) || [])[1] || '';   // already an attribute value
  const img = origin + '/assets/logo/social-card.png';
  const article = /\/blog\/[^/]+$/.test(url);
  const want = [
    ['property', 'og:type', article ? 'article' : 'website', true], ['property', 'og:site_name', 'Fxlyf', true],
    ['property', 'og:title', title, false], ['property', 'og:description', desc, false], ['property', 'og:url', url, true],
    ['property', 'og:image', img, true], ['property', 'og:image:width', '1200', true], ['property', 'og:image:height', '630', true],
    ['name', 'twitter:card', 'summary_large_image', true], ['name', 'twitter:title', title, false],
    ['name', 'twitter:description', desc, false], ['name', 'twitter:image', img, true],
  ];
  let add = '';
  for (const [kind, name, value, raw] of want) if (!has(kind, name)) add += `<meta ${kind}="${name}" content="${raw ? attr(value) : value}"/>`;
  let out = html;
  // a small "summary" card with the big preview image now available -> the large card
  out = out.replace(/(<meta name="twitter:card" content=")summary("\s*\/?>)/i, '$1summary_large_image$2');
  return add ? out.replace('</head>', add + '</head>') : out;
}
