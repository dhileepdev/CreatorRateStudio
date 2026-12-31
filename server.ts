import 'dotenv/config';
import cookieParser from 'cookie-parser';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  handleDisconnectProvider,
  handleGetAuthProviders,
  handleGetAuthStatus,
  handleGetAuthUrl,
  handleLogout,
  handleOAuthCallback,
} from './server/socialAuth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Baseline iframe-safe security headers (omits X-Frame-Options)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    next();
  });

  app.use(express.json({ limit: '256kb' }));
  app.use(cookieParser());

  // Multi-platform creator social OAuth routes
  app.get('/api/auth/providers', handleGetAuthProviders);
  app.get('/api/auth/url', handleGetAuthUrl);
  app.get('/api/auth/status', handleGetAuthStatus);
  app.post('/api/auth/disconnect', handleDisconnectProvider);
  app.post('/api/auth/logout', handleLogout);
  app.get(['/auth/callback', '/auth/callback/'], handleOAuthCallback);

  const httpServer = http.createServer(app);
  let closeVite: (() => Promise<void>) | null = null;

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: false,
        ws: {
          server: httpServer,
        },
      },
      appType: 'spa',
    });
    closeVite = () => vite.close();
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/.*/, (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  const args = process.argv.slice(2);
  const readFlag = (name: string): string | undefined => {
    const idx = args.indexOf(name);
    if (idx !== -1 && args[idx + 1]) return args[idx + 1];
    const eq = args.find((a) => a.startsWith(`${name}=`));
    return eq ? eq.slice(name.length + 1) : undefined;
  };

  const parsedPort = Number(readFlag('--port') ?? process.env.PORT ?? 3000);
  const port = Number.isInteger(parsedPort) && parsedPort > 0 && parsedPort <= 65535 ? parsedPort : 3000;
  const host = readFlag('--host') ?? process.env.HOST ?? '0.0.0.0';

  httpServer.listen(port, host, () => {
    console.log(`Creator Rate Studio server listening on http://${host}:${port} (Local: http://localhost:${port}/)`);
  });

  httpServer.on('error', (err) => {
    console.error('HTTP server failed to bind:', err);
    process.exit(1);
  });

  const shutdown = () => {
    void (async () => {
      try {
        await closeVite?.();
      } catch {
        // Ignore close errors during shutdown
      }
      httpServer.close(() => process.exit(0));
      setTimeout(() => process.exit(0), 2000).unref();
    })();
  };

  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
