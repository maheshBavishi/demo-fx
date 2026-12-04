// Local stand-in for the business's delivery endpoint, used only by the end-to-end tests.
// POST /contact, POST /newsletter -> 200 and remembers the body; GET /received -> what was received;
// POST /newsletter with an address containing "dupe" -> 409; DELETE /received -> clear.
import http from 'node:http';

const port = Number(process.argv[2] || 4999);
let received = [];
http.createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/health') return res.end('ok');
  if (req.method === 'GET' && req.url === '/received') { res.setHeader('content-type', 'application/json'); return res.end(JSON.stringify(received)); }
  if (req.method === 'DELETE' && req.url === '/received') { received = []; return res.end('ok'); }
  if (req.method === 'POST' && (req.url === '/contact' || req.url === '/newsletter')) {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => {
      let data = {}; try { data = JSON.parse(body); } catch { /* keep empty */ }
      received.push({ path: req.url, signature: req.headers['x-fxlyf-signature'] || null, data });
      if (req.url === '/newsletter' && String(data.email || '').includes('dupe')) { res.statusCode = 409; return res.end('{}'); }
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify(req.url === '/newsletter' ? { pendingConfirmation: true } : {}));
    });
    return;
  }
  res.statusCode = 404; res.end();
}).listen(port, '127.0.0.1');
