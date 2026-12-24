// Adds a content hash to CSS and JS links in index.html so browsers pick up changes.
const fs = require('fs'), crypto = require('crypto'), path = require('path');
const root = path.join(__dirname, '..');
const file = path.join(root, 'index.html');
const html = fs.readFileSync(file, 'utf8').replace(/(href|src)="((?:css|js)\/[^"?]+)(\?v=\w+)?"/g, (m, attr, p) =>
  `${attr}="${p}?v=${crypto.createHash('md5').update(fs.readFileSync(path.join(root, p))).digest('hex').slice(0, 8)}"`);
fs.writeFileSync(file, html);
