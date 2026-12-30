import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BookingForm from './BookingForm';
import BookingList from './BookingList';

const arduino = { id: 2, name: 'Arduino Kit', description: '', labLocation: 'Embedded Lab', totalQuantity: 20, available: 4 };
const saved = {
  id: 11, resourceId: 5, resourceName: 'Logic Analyzer', labLocation: 'Embedded Lab', units: 1, status: 'confirmed',
  createdAt: '2026-12-01T08:00:00Z', updatedAt: '2026-12-01T08:00:00Z', student: { id: 1, name: 'Student One', username: 'student1' },
};

// jsdom has no Response, so this is the part of it that the hooks use.
const reply = (status: number, body: unknown) => ({ ok: status < 400, status, json: async () => body }) as Response;

/** Fakes the site's own endpoints. `post` decides how POST /api/bookings answers. */
function mockApi(post: () => Promise<Response>) {
  const mock = jest.fn((url: string, init?: RequestInit) => {
    if (init?.method === 'POST') return post();
    if (url === '/api/resources') return Promise.resolve(reply(200, { data: [arduino], meta: {} }));
    return Promise.resolve(reply(200, { data: [saved] }));
  });
  global.fetch = mock as unknown as typeof fetch;
  return mock;
}

function renderDashboard() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <BookingForm />
      <BookingList />
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

const originalFetch = global.fetch;
afterEach(() => {
  global.fetch = originalFetch;
});

describe('BookingForm', () => {
  test('shows validation messages for empty input and sends nothing', async () => {
    const api = mockApi(() => Promise.reject(new Error('must not be called')));
    const user = renderDashboard();
    await screen.findByRole('option', { name: /arduino/i });

    await user.click(screen.getByRole('button', { name: 'Request loan' }));

    expect(screen.getByText('Choose the equipment you need')).toBeInTheDocument();
    expect(screen.getByText('Enter how many units you need')).toBeInTheDocument();
    expect(screen.getByLabelText('Units')).toBeInvalid();
    expect(api.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(false);
  });

  test('adds the loan at once, then rolls it back and shows the API message on a 409', async () => {
    let answer!: (res: Response) => void;
    mockApi(() => new Promise((resolve) => (answer = resolve)));
    const user = renderDashboard();
    await screen.findByRole('option', { name: /arduino/i });
    const list = await screen.findByRole('list', { name: 'My loans' });

    await user.selectOptions(screen.getByLabelText('Equipment'), '2');
    await user.type(screen.getByLabelText('Units'), '9');
    await user.click(screen.getByRole('button', { name: 'Request loan' }));

    // The API has not answered yet, but the loan is already listed.
    expect(await within(list).findByText('Arduino Kit')).toBeInTheDocument();
    expect(within(list).getByText('Saving…')).toBeInTheDocument();

    const message = 'Not enough units left: you asked for 9, 4 available.';
    answer(reply(409, { error: { status: 409, code: 'NOT_ENOUGH_UNITS', message } }));

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    await waitFor(() => expect(within(list).queryByText('Arduino Kit')).not.toBeInTheDocument());
    expect(within(list).getByText('Logic Analyzer')).toBeInTheDocument();
  });
});
