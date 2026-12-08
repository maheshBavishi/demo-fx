import zlib from 'node:zlib';

const COMPRESSIBLE = /^(text\/|application\/(javascript|json|manifest\+json|wasm)|image\/svg\+xml|font\/(otf|ttf)|model\/gltf-binary)/;

export function isCompressible(contentType) {
  return COMPRESSIBLE.test(contentType);
}

function preferredEncoding(request) {
  const accepted = request.headers['accept-encoding'] || '';
  if (/\bbr\b/.test(accepted)) return 'br';
  return /\bgzip\b/.test(accepted) ? 'gzip' : null;
}

export function createBufferSender({ compressionEnabled }) {
  const cache = new Map();

  function compressed(file, mtime, buffer, encoding) {
    const key = file + '|' + encoding;
    const cached = cache.get(key);
    if (cached && cached.mtime === mtime) return cached.buffer;

    // Large assets use a lower Brotli setting to reduce time spent on the first request.
    const bufferSize = buffer.length;
    const encoded = encoding === 'br'
      ? zlib.brotliCompressSync(buffer, {
        params: { [zlib.constants.BROTLI_PARAM_QUALITY]: bufferSize > 400000 ? 4 : 5 },
      })
      : zlib.gzipSync(buffer, { level: 7 });

    cache.set(key, { mtime, buffer: encoded });
    return encoded;
  }

  return function sendBuffer(request, response, status, headers, key, mtime, buffer) {
    const needsCompression = compressionEnabled && buffer.length > 1024 && isCompressible(headers['Content-Type'] || '');
    const encoding = needsCompression ? preferredEncoding(request) : null;
    const body = encoding ? compressed(key, mtime, buffer, encoding) : buffer;

    if (encoding) headers['Content-Encoding'] = encoding;
    headers.Vary = (headers.Vary ? headers.Vary + ', ' : '') + 'Accept-Encoding';
    headers['Content-Length'] = String(body.length);

    response.writeHead(status, headers);
    response.end(request.method === 'HEAD' ? undefined : body);
  };
}
