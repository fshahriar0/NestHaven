import { describe, it, expect, vi, beforeEach } from 'vitest';
import api from '../api/axios';
import { fetchAIAvailability, resetAIAvailabilityCache } from '../api/aiSearch';

describe('fetchAIAvailability', () => {
  beforeEach(() => { resetAIAvailabilityCache(); vi.restoreAllMocks(); });

  it('returns true only when the backend says available', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: { available: true } });
    expect(await fetchAIAvailability()).toBe(true);
  });

  it('treats a network or server error as switched off', async () => {
    vi.spyOn(api, 'get').mockImplementation(async () => { throw new Error('Network Error'); });
    expect(await fetchAIAvailability()).toBe(false);
  });

  it('asks the backend only once per page load', async () => {
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: { available: false } });
    await fetchAIAvailability();
    await fetchAIAvailability();
    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith('/listings/ai-search/status');
  });
});
