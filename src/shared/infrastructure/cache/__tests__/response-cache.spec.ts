import { ConfigService } from '@nestjs/config';
import { createClient } from 'redis';
import { ResponseCache } from '../response-cache.js';

vi.mock('redis', () => ({ createClient: vi.fn() }));

const key = 'users:01900000-0000-7000-8000-000000000000';
const redisKey = `kiritsu:cache:v1:${key}`;
const deserialize = (value: string) => JSON.parse(value) as { name: string };

describe('ResponseCache', () => {
  const client = {
    isOpen: true,
    isReady: true,
    on: vi.fn(),
    connect: vi.fn(),
    destroy: vi.fn(),
    get: vi.fn(),
    set: vi.fn(),
    del: vi.fn(),
  };
  const load = vi.fn(async () => ({ name: 'From the database' }));
  let cache: ResponseCache;

  beforeEach(() => {
    vi.resetAllMocks();
    client.isOpen = true;
    client.isReady = true;
    client.connect.mockResolvedValue(client);
    client.get.mockResolvedValue(null);
    load.mockResolvedValue({ name: 'From the database' });
    vi.mocked(createClient).mockReturnValue(
      client as unknown as ReturnType<typeof createClient>,
    );
    cache = new ResponseCache(
      new ConfigService({ CACHE_REDIS_URL: 'redis://localhost:6379' }),
    );
  });

  it('connects in the background and closes the cache connection on shutdown', () => {
    cache.onModuleInit();
    expect(client.connect).toHaveBeenCalledOnce();
    expect(createClient).toHaveBeenCalledWith({
      url: 'redis://localhost:6379',
      disableOfflineQueue: true,
      commandOptions: { timeout: 100, rejectInFlight: true },
    });

    cache.onApplicationShutdown();
    expect(client.destroy).toHaveBeenCalledOnce();
  });

  it('loads from the database when Redis client setup fails', async () => {
    vi.mocked(createClient).mockImplementationOnce(() => {
      throw new TypeError('Invalid URL');
    });

    const cacheWithInvalidUrl = new ResponseCache(
      new ConfigService({ CACHE_REDIS_URL: 'invalid-url' }),
    );
    cacheWithInvalidUrl.onModuleInit();

    await expect(
      cacheWithInvalidUrl.getOrLoad(key, load, deserialize),
    ).resolves.toEqual({ name: 'From the database' });
    await expect(cacheWithInvalidUrl.invalidate(key)).resolves.toBeUndefined();
    expect(client.connect).not.toHaveBeenCalled();
    expect(client.del).not.toHaveBeenCalled();
  });

  it('returns a hit without loading or extending the expiration', async () => {
    client.get.mockResolvedValueOnce('{"name":"Cached"}');

    await expect(cache.getOrLoad(key, load, deserialize)).resolves.toEqual({
      name: 'Cached',
    });

    expect(client.get).toHaveBeenCalledExactlyOnceWith(redisKey);
    expect(load).not.toHaveBeenCalled();
    expect(client.set).not.toHaveBeenCalled();
  });

  it('writes a successful miss with a fixed lifetime and preserves a concurrent fill', async () => {
    vi.useFakeTimers();
    try {
      const slowLoad = () =>
        new Promise<{ name: string }>((resolve) => {
          setTimeout(() => resolve({ name: 'Loaded' }), 500);
        });
      const pending = cache.getOrLoad(key, slowLoad, deserialize);
      await vi.advanceTimersByTimeAsync(500);

      await expect(pending).resolves.toEqual({ name: 'Loaded' });
      expect(client.set).toHaveBeenCalledExactlyOnceWith(
        redisKey,
        '{"name":"Loaded"}',
        { condition: 'NX', expiration: { type: 'PX', value: 59_500 } },
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not write failed loads', async () => {
    const failure = new Error('Read failed');
    load.mockRejectedValueOnce(failure);

    await expect(cache.getOrLoad(key, load, deserialize)).rejects.toBe(failure);
    expect(client.set).not.toHaveBeenCalled();
  });

  it('falls back to the loader when Redis reads and writes fail', async () => {
    client.get.mockRejectedValueOnce(new Error('Redis read failed'));
    client.set.mockRejectedValueOnce(new Error('Redis write failed'));

    await expect(cache.getOrLoad(key, load, deserialize)).resolves.toEqual({
      name: 'From the database',
    });
    expect(load).toHaveBeenCalledOnce();
  });

  it('falls back to the loader when the cached value is malformed', async () => {
    client.get.mockResolvedValueOnce('invalid JSON');

    await expect(cache.getOrLoad(key, load, deserialize)).resolves.toEqual({
      name: 'From the database',
    });
  });

  it('bypasses Redis while the connection is unavailable', async () => {
    client.isReady = false;

    await expect(cache.getOrLoad(key, load, deserialize)).resolves.toEqual({
      name: 'From the database',
    });
    expect(client.get).not.toHaveBeenCalled();
    expect(client.set).not.toHaveBeenCalled();
  });

  it('invalidates only the requested key and tolerates a cache failure', async () => {
    client.del.mockRejectedValueOnce(new Error('Redis unavailable'));

    await expect(cache.invalidate(key)).resolves.toBeUndefined();
    expect(client.del).toHaveBeenCalledExactlyOnceWith(redisKey);
  });
});
