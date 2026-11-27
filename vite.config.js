import { defineConfig } from 'vite';
import { handleExplain } from './server/explain-handler.js';
import { adapterFromEnv } from './server/llm-adapter.js';

// Server-side endpoint for the Practice #11 explanation feature.
// Runs inside the Vite dev/preview server (Node); keys come from server env vars only.
function explainApi() {
  const adapter = adapterFromEnv();
  const middleware = (req, res, next) => {
    if (req.url !== '/api/explain') return next();
    if (req.method !== 'POST') { res.statusCode = 405; return res.end(); }
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', async () => {
      const { status, body: out } = await handleExplain(body, { adapter });
      res.statusCode = status;
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify(out));
    });
  };
  return {
    name: 'explain-api',
    configureServer(server) { server.middlewares.use(middleware); },
    configurePreviewServer(server) { server.middlewares.use(middleware); },
  };
}

// Two pages: the Practice #11 checker (index.html) and the Practice #12 contract checker (p12.html)
export default defineConfig({
  plugins: [explainApi()],
  build: { rollupOptions: { input: { main: 'index.html', p12: 'p12.html' } } },
});
