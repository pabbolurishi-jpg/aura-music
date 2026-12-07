import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';

function isJamendoArtworkHost(hostname: string): boolean {
  return hostname === 'jamendo.com' || hostname.endsWith('.jamendo.com');
}

/**
 * Lightweight Vite dev middleware providing an allowlisted image-only proxy
 * for Jamendo artwork so client-side <canvas> palette extraction avoids CORS tainting.
 */
export function musicApiPlugin(): Plugin {
  return {
    name: 'aura-jamendo-artwork-proxy',
    configureServer(server) {
      const sendJson = (res: ServerResponse, status: number, body: unknown) => {
        res.statusCode = status;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(body));
      };

      server.middlewares.use(async (req: IncomingMessage, res: ServerResponse, next) => {
        if (!req.url?.startsWith('/api/artwork-proxy')) {
          next();
          return;
        }

        const url = new URL(req.url, 'http://localhost');
        const rawTarget = url.searchParams.get('url') || '';

        try {
          const parsed = new URL(rawTarget);
          if (parsed.protocol !== 'https:' || !isJamendoArtworkHost(parsed.hostname)) {
            sendJson(res, 403, { error: 'Artwork host not allowlisted' });
            return;
          }

          const upstream = await fetch(parsed.toString());
          if (!upstream.ok) {
            sendJson(res, upstream.status, { error: 'Artwork unavailable' });
            return;
          }

          const contentType = upstream.headers.get('content-type') || 'image/jpeg';
          if (!contentType.startsWith('image/')) {
            sendJson(res, 400, { error: 'Invalid artwork content type' });
            return;
          }

          const arrayBuf = await upstream.arrayBuffer();
          res.statusCode = 200;
          res.setHeader('Content-Type', contentType);
          res.setHeader('Cache-Control', 'public, max-age=3600');
          res.setHeader('Access-Control-Allow-Origin', '*');
          res.end(Buffer.from(arrayBuf));
        } catch {
          sendJson(res, 400, { error: 'Invalid artwork URL' });
        }
      });
    },
  };
}
