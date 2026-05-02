/**
 * @fileoverview Tests for the AuthContext provider.
 * Validates session restoration, login, and logout flows.
 */
import React from 'react';
import { render, screen, waitFor, act } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { AuthProvider, useAuth } from '../AuthContext';

// Mock the API module
vi.mock('../../services/api', () => ({
  default: {
    getToken: vi.fn(),
    setToken: vi.fn(),
    setTokens: vi.fn(),
    getProfile: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    updateProfile: vi.fn(),
  },
}));

// Mock Firebase module to avoid real Firebase calls in tests
vi.mock('../../firebase.js', () => ({
  trackEvent: vi.fn(),
  setAnalyticsUser: vi.fn(),
  setAnalyticsUserProperties: vi.fn(),
  logAuditEvent: vi.fn(),
}));

import api from '../../services/api';

const TestComponent = () => {
  const { user, isAuthenticated, loading, login, logout } = useAuth();
  
  if (loading) return <div>Loading Auth...</div>;
  
  return (
    <div>
      <div data-testid="auth-status">{isAuthenticated ? 'Authenticated' : 'Not Authenticated'}</div>
      <div data-testid="user-name">{user ? user.name : 'No User'}</div>
      <button onClick={() => login('test@test.com', 'password')}>Login</button>
      <button onClick={logout}>Logout</button>
    </div>
  );
};

describe('AuthContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads unauthenticated state initially when no token', async () => {
    api.getToken.mockReturnValue(null);
    
    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('auth-status')).toHaveTextContent('Not Authenticated');
    });
  });

  it('restores session when token exists', async () => {
    api.getToken.mockReturnValue('mock-token');
    api.getProfile.mockResolvedValueOnce({ user: { _id: '123', name: 'John Doe', email: 'john@example.com', role: 'voter' } });
    
    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('auth-status')).toHaveTextContent('Authenticated');
      expect(screen.getByTestId('user-name')).toHaveTextContent('John Doe');
    });
    
    expect(api.getProfile).toHaveBeenCalled();
  });

  it('handles login properly', async () => {
    api.getToken.mockReturnValue(null);
    api.login.mockResolvedValueOnce({ 
      token: 'new-token', 
      refreshToken: 'new-refresh', 
      user: { _id: '456', name: 'Alice', role: 'voter' } 
    });

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await waitFor(() => expect(screen.getByTestId('auth-status')).toHaveTextContent('Not Authenticated'));

    act(() => {
      screen.getByText('Login').click();
    });

    await waitFor(() => {
      expect(api.login).toHaveBeenCalledWith('test@test.com', 'password');
      expect(api.setTokens).toHaveBeenCalledWith('new-token', 'new-refresh');
      expect(screen.getByTestId('auth-status')).toHaveTextContent('Authenticated');
      expect(screen.getByTestId('user-name')).toHaveTextContent('Alice');
    });
  });

  it('handles logout properly', async () => {
    api.getToken.mockReturnValue('mock-token');
    api.getProfile.mockResolvedValueOnce({ user: { _id: '789', name: 'John Doe', role: 'voter' } });
    
    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await waitFor(() => expect(screen.getByTestId('auth-status')).toHaveTextContent('Authenticated'));

    act(() => {
      screen.getByText('Logout').click();
    });

    await waitFor(() => {
      expect(api.setToken).toHaveBeenCalledWith(null);
      expect(screen.getByTestId('auth-status')).toHaveTextContent('Not Authenticated');
      expect(screen.getByTestId('user-name')).toHaveTextContent('No User');
    });
  });
});
