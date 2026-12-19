import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AccessDenied from './pages/AccessDenied';

test('renders access denied guidance', () => {
  render(
    <MemoryRouter>
      <AccessDenied />
    </MemoryRouter>
  );

  expect(screen.getByRole('heading', { name: /access denied/i })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /return to login/i })).toBeInTheDocument();
});
