import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const revalidateTag = vi.fn();

vi.mock('next/cache', () => ({ revalidateTag }));
vi.mock('@/lib/data', () => ({ NEWS_TAG: 'news' }));

const SECRET = 'x'.repeat(40);

function post(secret?: string): NextRequest {
  return new NextRequest('https://example.test/api/revalidate', {
    method: 'POST',
    headers: secret ? { 'x-revalidate-secret': secret } : undefined,
  });
}

describe('POST /api/revalidate', () => {
  beforeEach(() => {
    vi.stubEnv('REVALIDATE_SECRET', SECRET);
    revalidateTag.mockClear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('rejects a wrong or missing secret without revalidating', async () => {
    const { POST } = await import('@/app/api/revalidate/route');
    expect((await POST(post())).status).toBe(401);
    expect((await POST(post('y'.repeat(40)))).status).toBe(401);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it('expires the news tag at once, so the next visitor never gets an old render', async () => {
    const { POST } = await import('@/app/api/revalidate/route');
    const response = await POST(post(SECRET));
    expect(response.status).toBe(200);
    expect(revalidateTag).toHaveBeenCalledWith('news', { expire: 0 });
  });
});
