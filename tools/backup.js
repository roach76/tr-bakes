// Saves a dated zip of the whole project (history included) to OneDrive, only when something has changed.
// Run by the "TR Bakes backup" scheduled task; by hand: node tools/backup.js [folder]
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process');
const KEEP = 60, root = path.resolve(__dirname, '..');
const to = process.argv[2] || (process.env.OneDrive && path.join(process.env.OneDrive, 'Backups', 'TR Bakes'));
if (!to) { console.error('OneDrive folder not found; give a folder to back up to.'); process.exit(1); }
fs.mkdirSync(to, { recursive: true });

// fingerprint of the files and the latest commit
const hash = crypto.createHash('sha256');
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (e.name === '.git' || e.name === 'node_modules') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p); else hash.update(path.relative(root, p)).update(fs.readFileSync(p));
  }
})(root);
const head = path.join(root, '.git', 'refs', 'heads', 'main');
if (fs.existsSync(head)) hash.update(fs.readFileSync(head));
const id = hash.digest('hex').slice(0, 8);

const copies = () => fs.readdirSync(to).filter(f => /^tr-bakes-\d{8}-\d{6}-\w{8}\.zip$/.test(f)).sort().reverse();
const last = copies()[0];
if (last && last.endsWith(id + '.zip')) { console.log('No change since ' + last); process.exit(0); }

const d = new Date(), two = n => String(n).padStart(2, '0');
const stamp = '' + d.getFullYear() + two(d.getMonth() + 1) + two(d.getDate()) + '-' + two(d.getHours()) + two(d.getMinutes()) + two(d.getSeconds());
const zip = path.join(to, `tr-bakes-${stamp}-${id}.zip`);
// Windows' own tar writes zip files; write to a temporary name so a half-made copy is never kept
execFileSync(path.join(process.env.SystemRoot, 'System32', 'tar.exe'), ['-a', '-cf', zip + '.part.zip', '-C', root, '.']);
fs.renameSync(zip + '.part.zip', zip);
console.log('Saved ' + zip);
for (const old of copies().slice(KEEP)) fs.unlinkSync(path.join(to, old));
