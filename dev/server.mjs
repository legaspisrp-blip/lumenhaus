// Local stand-in for Supabase's RPC endpoint, for development and tests only.
// Runs each call as the `anon` role, exactly as the public site does.
import http from 'node:http';
import pg from 'pg';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL ?? 'postgres://postgres:pg@localhost/lh' });

http.createServer(async (req, res) => {
  const reply = (code, body) => res.writeHead(code, { 'content-type': 'application/json' }).end(JSON.stringify(body));
  const fn = req.url.match(/^\/rest\/v1\/rpc\/(lh_[a-z_]+)$/)?.[1];
  if (!fn || req.method !== 'POST') return reply(404, { message: 'Not found' });
  let raw = '';
  for await (const chunk of req) raw += chunk;
  const args = Object.entries(JSON.parse(raw || '{}'));
  if (args.some(([k]) => !/^p[a-z_]*$/.test(k))) return reply(400, { message: 'Bad argument' });
  const client = await pool.connect();
  try {
    await client.query('begin');
    await client.query('set local role anon');
    const list = args.map(([k], i) => `${k} => $${i + 1}`).join(', ');
    const values = args.map(([, v]) => (v !== null && typeof v === 'object' ? JSON.stringify(v) : v));
    const { rows } = await client.query(`select public.${fn}(${list}) as r`, values);
    await client.query('commit');
    reply(200, rows[0].r === '' ? null : rows[0].r);
  } catch (e) {
    await client.query('rollback');
    reply(400, { message: e.message, code: e.code });
  } finally {
    client.release();
  }
}).listen(5499, () => console.log('RPC stand-in on http://localhost:5499'));
