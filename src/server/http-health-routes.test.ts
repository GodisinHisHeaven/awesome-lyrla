import Fastify from 'fastify';
import { describe, expect, it, vi } from 'vitest';
import { registerHealthRoutes } from './http-health-routes.js';

describe('health routes', () => {
  it('serves a bodyless liveness probe and collects diagnostics on GET', async () => {
    const app = Fastify();
    const observability = vi.fn(() => ({ enabled: true }));
    registerHealthRoutes(app, {
      revision: 'test-revision',
      mode: 'live',
      processGroup: null,
      appleLyricsRunnerMode: 'external',
      lyricsCache: () => ({ entries: 2 }),
      playbackClock: () => ({ enabled: true }),
      observability,
      runtimePerformance: () => ({ monitoring: true }),
      paletteSync: () => ({ pending: 0 }),
      artworkLookup: () => ({ active: 0 }),
    });

    const probe = await app.inject({ method: 'HEAD', url: '/healthz' });
    expect(probe.statusCode).toBe(200);
    expect(probe.body).toBe('');
    expect(observability).not.toHaveBeenCalled();

    const response = await app.inject({ method: 'GET', url: '/healthz' });
    expect(observability).toHaveBeenCalledOnce();
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      status: 'ok',
      revision: 'test-revision',
      processRole: 'web',
      appleLyricsBackfill: { enabled: false },
      appleLyricsReprojection: { enabled: false },
      appleLyricsTimelineRepair: { enabled: false },
      appleLyricsQueues: { enabled: false },
    });

    await app.close();
  });
});
