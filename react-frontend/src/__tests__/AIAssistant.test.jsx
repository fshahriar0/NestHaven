import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AIAssistant from '../components/AIAssistant';

// Keep the real reply/formatting helpers; replace only the network call.
// A plain function (not vi.fn) so a rejected request isn't reported as an
// unhandled rejection by Vitest's mock result tracking.
const calls = [];
let searchImpl = async () => ({});
let aiAvailable = true;
vi.mock('../api/aiSearch', async (importOriginal) => ({
  ...(await importOriginal()),
  aiSearch: (query) => { calls.push(query); return searchImpl(query); },
  fetchAIAvailability: () => Promise.resolve(aiAvailable),
}));

const openChat = async () => {
  render(<MemoryRouter><AIAssistant /></MemoryRouter>);
  fireEvent.click(await screen.findByLabelText('Open AI assistant'));
};

// jsdom has no layout engine, so scrollIntoView is missing
Element.prototype.scrollIntoView = vi.fn();

describe('AIAssistant', () => {
  it('is not shown when AI search is switched off', async () => {
    aiAvailable = false;
    const { container } = render(<MemoryRouter><AIAssistant /></MemoryRouter>);
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.queryByLabelText('Open AI assistant')).toBeNull();
    expect(container.innerHTML).toBe('');
  });

  beforeEach(() => { calls.length = 0; aiAvailable = true; });

  it('runs a real AI search for a quick prompt and links to the results', async () => {
    searchImpl = async () => ({ filters: { amenities: ['sauna'] }, totalElements: 4 });
    await openChat();
    fireEvent.click(screen.getByText('Homes with a sauna'));

    expect(calls).toEqual(['Homes with a sauna']);
    const link = await screen.findByRole('link', { name: /View listings/ }, { timeout: 4000 });
    expect(link.getAttribute('href')).toBe('/properties?amenities=sauna');
    expect(screen.getByText(/4 listings match/)).toBeTruthy();
  });

  it('sends typed text and shows the server error message on failure', async () => {
    // Shaped like an axios error for a 503 response
    const err = Object.assign(new Error('Request failed with status code 503'), {
      response: { status: 503, data: { message: 'AI search is not available right now. Please use the filters.' } },
    });
    searchImpl = async () => { throw err; };
    await openChat();
    const input = screen.getByPlaceholderText(/3-bedroom house in Espoo/);
    fireEvent.change(input, { target: { value: 'flat in Turku' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(await screen.findByText(/not available right now/, {}, { timeout: 4000 })).toBeTruthy();
    expect(calls).toEqual(['flat in Turku']);
  });
});
