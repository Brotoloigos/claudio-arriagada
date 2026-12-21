// Crea un enlace de invitación de un solo uso (7 días). Uso: node invitar.mjs "Teléfono de Claudio"   (agrega --local para el servidor de prueba)
import crypto from 'node:crypto'; import { execFileSync } from 'node:child_process';
const local = process.argv.includes('--local'), nombre = (process.argv.slice(2).find(a => !a.startsWith('--')) || 'Equipo nuevo').replace(/[^\p{L}\p{N} ._-]/gu, '').slice(0, 40);
const k = crypto.randomBytes(24).toString('hex'), h = crypto.createHash('sha256').update(k).digest('hex'), v = new Date(Date.now() + 7 * 864e5).toISOString();
execFileSync('npx', ['wrangler', 'd1', 'execute', 'claudio-arriagada', local ? '--local' : '--remote', '--yes', '--command', `"INSERT INTO invitaciones VALUES ('${h}','${nombre}','${v}')"`], { cwd: import.meta.dirname, shell: true, stdio: ['ignore', 'ignore', 'inherit'] });
console.log(`${local ? 'http://127.0.0.1:8787' : 'https://claudioarriagadaconsultor.cl'}/editar#clave=${k}`);
