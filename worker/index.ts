// Worker Survey Floor: API di /api/*. Permintaan lain dilayani langsung sebagai static assets (React).
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { requireSession } from './lib/access';
import { purgeExpired } from './lib/retention';
import type { AppEnv, Bindings } from './lib/types';
import audit from './routes/audit';
import auth from './routes/auth';
import facilitator from './routes/facilitator';
import home from './routes/home';
import panel from './routes/panel';
import decisions from './routes/decisions';
import interviews from './routes/interviews';
import observations from './routes/observations';
import pipeline from './routes/pipeline';
import plan from './routes/plan';
import team from './routes/team';

const app = new Hono<AppEnv>().basePath('/api');

// Every endpoint needs a session except these. Checked once here so each request costs one lookup.
const PUBLIC = new Set(['/api/health', '/api/join/lookup', '/api/join', '/api/staff/login']);
app.use('*', (c, next) => (PUBLIC.has(c.req.path) ? next() : requireSession(c, next)));

app.get('/health', (c) => c.json({ ok: true }));
app.route('/', auth);
app.route('/', team);
app.route('/', home);
app.route('/', plan);
app.route('/', interviews);
app.route('/', observations);
app.route('/', pipeline);
app.route('/', decisions);
app.route('/', audit);
app.route('/facilitator', facilitator);
app.route('/facilitator', panel);

app.notFound((c) => c.json({ error: 'Tidak ditemukan.' }, 404));
app.onError((err, c) => {
  if (err instanceof HTTPException) return c.json({ error: err.message }, err.status);
  console.error(err);
  return c.json({ error: 'Terjadi kesalahan di server.' }, 500);
});

export { app };

export default {
  fetch: app.fetch,
  // Daily (wrangler.jsonc "triggers"): delete event data 30 days after the event (SPEC 9).
  async scheduled(_controller: ScheduledController, env: Bindings): Promise<void> {
    await purgeExpired(env.DB);
  },
} satisfies ExportedHandler<Bindings>;
