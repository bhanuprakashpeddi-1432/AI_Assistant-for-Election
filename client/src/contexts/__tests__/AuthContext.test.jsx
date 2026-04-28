import React from 'react';
import { render, screen, waitFor, act } from '@testing-library/react';
import { AuthProvider, useAuth } from '../AuthContext';
import api from '../../services/api';

jest.mock('../../services/api', () => ({
  getToken: jest.fn(),
  setToken: jest.fn(),
  setTokens: jest.fn(),
  getProfile: jest.fn(),
  login: jest.fn(),
  register: jest.fn(),
  logout: jest.fn(),
}));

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
    jest.clearAllMocks();
  });

  it('loads unauthenticated state initially when no token', async () => {
    api.getToken.mockReturnValue(null);
    
    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    expect(screen.getByText('Loading Auth...')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByTestId('auth-status')).toHaveTextContent('Not Authenticated');
    });
  });

  it('restores session when token exists', async () => {
    api.getToken.mockReturnValue('mock-token');
    api.getProfile.mockResolvedValueOnce({ user: { name: 'John Doe', email: 'john@example.com' } });
    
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
      user: { name: 'Alice' } 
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
    api.getProfile.mockResolvedValueOnce({ user: { name: 'John Doe' } });
    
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
