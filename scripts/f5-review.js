var http = require('http');
var fs = require('fs');
var path = require('path');
var root = path.resolve(__dirname, '..'); // repo root

function getContentType(filePath) {
  var ext = path.extname(filePath).toLowerCase();
  if (ext === '.html') return 'text/html';
  if (ext === '.css') return 'text/css';
  if (ext === '.js') return 'application/javascript';
  if (ext === '.png') return 'image/png';
  if (ext === '.json') return 'application/json';
  return 'text/plain';
}

http.createServer(function (req, res) {
  // Remove query strings for file lookup
  var url = req.url.split('?')[0] || '/';
  // Normalize: serve index.html for root
  if (url === '/') url = '/docs/f5-checklist.html';
  var filePath = path.join(root, url);
  // Basic path traversal guard
  if (filePath.indexOf(root) !== 0) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  fs.readFile(filePath, function (err, data) {
    if (err) {
      res.writeHead(404);
      res.end('Not found');
    } else {
      res.writeHead(200, { 'Content-Type': getContentType(filePath), 'Cache-Control': 'no-store', 'Pragma': 'no-cache' });
      res.end(data);
    }
  });
}).listen(4173, '127.0.0.1', function () {
  console.log('F5 review server listening on http://127.0.0.1:4173');
});