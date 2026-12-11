import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import AISearchBar from '../components/AISearchBar';

let aiAvailable = true;
vi.mock('../api/aiSearch', async (importOriginal) => ({
  ...(await importOriginal()),
  fetchAIAvailability: () => Promise.resolve(aiAvailable),
}));

describe('AISearchBar', () => {
  beforeEach(() => { aiAvailable = true; });

  it('shows the search box when AI search is switched on', async () => {
    render(<AISearchBar onApply={() => {}} onClear={() => {}} />);
    expect(await screen.findByRole('button', { name: 'AI Search' })).toBeTruthy();
  });

  it('renders nothing when AI search is switched off', async () => {
    aiAvailable = false;
    const { container } = render(<AISearchBar onApply={() => {}} onClear={() => {}} />);
    await new Promise((r) => setTimeout(r, 50));
    expect(container.innerHTML).toBe('');
  });
});
