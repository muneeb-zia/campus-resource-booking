import { render, screen } from '@testing-library/react';
import type { Resource } from '@/lib/types';
import ResourceCard from './ResourceCard';

const scope: Resource = {
  id: 7,
  name: 'Digital Oscilloscope',
  description: 'Four-channel bench oscilloscope.',
  labLocation: 'Electronics Lab 1',
  totalQuantity: 5,
  available: 3,
};

describe('ResourceCard', () => {
  test('shows how many units are available and links to the detail page', () => {
    render(<ResourceCard resource={scope} />);
    expect(screen.getByText('3 of 5 available')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Digital Oscilloscope' })).toHaveAttribute('href', '/resources/7');
  });

  test('says so when no unit is left', () => {
    render(<ResourceCard resource={{ ...scope, available: 0 }} />);
    expect(screen.getByText('None of 5 available')).toBeInTheDocument();
  });
});
