import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Login from './pages/Login';
import { login, signup } from './services/auth';

// Jest 27 cannot resolve the react-router/dom subpath. The router itself
// exports the same Link, MemoryRouter and hooks used by these screens.
jest.mock('react-router-dom', () => jest.requireActual('react-router'));
jest.mock('./services/auth', () => ({ login: jest.fn(), signup: jest.fn() }));

function renderPortal() {
  render(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route path="/login" element={<Login key="founder" />} />
        <Route path="/investor/login" element={<Login key="investor" />} />
        <Route path="/founder" element={<p>Founder dashboard</p>} />
        <Route path="/investor/projects" element={<p>Projects</p>} />
      </Routes>
    </MemoryRouter>
  );
}

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

test('founder sign-in keeps the password hidden until requested', async () => {
  (login as jest.Mock).mockResolvedValue({ token: 'test' });
  renderPortal();
  fill('Email address', 'founder@example.com');
  fill('Password', 'test-password');
  expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password');
  fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
  expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'text');
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
  expect(await screen.findByText('Founder dashboard')).toBeInTheDocument();
  expect(login).toHaveBeenCalledWith('founder@example.com', 'test-password', 'user');
});

test('switching portals preserves signup and checks confirmation before creating an investor account', async () => {
  (signup as jest.Mock).mockResolvedValue({ token: 'test' });
  renderPortal();
  fireEvent.click(screen.getByRole('link', { name: 'Sign up' }));
  fireEvent.click(screen.getByRole('link', { name: 'Investor' }));
  fill('Full name', 'Sam Lee');
  fill('Email address', 'investor@example.com');
  fill('Password', 'test-password');
  fill('Confirm password', 'mismatch');
  const submit = screen.getByRole('button', { name: 'Create account' });
  fireEvent.click(submit);
  expect(screen.getByRole('alert')).toHaveTextContent('Passwords do not match');
  expect(signup).not.toHaveBeenCalled();
  fill('Confirm password', 'test-password');
  fireEvent.click(submit);
  expect(await screen.findByText('Projects')).toBeInTheDocument();
  expect(signup).toHaveBeenCalledWith('investor@example.com', 'test-password', 'Sam Lee', 'investor');
});
