import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ChatInterface from '../ChatInterface';
import api from '../../services/api';

// Mock the i18n hook
jest.mock('../../contexts/I18nContext', () => ({
  useI18n: () => ({
    t: (key) => {
      const keys = {
        greeting: 'Hello, I am your election assistant.',
        chatTitle: 'Chat Title',
        chatSubtitle: 'Chat Subtitle',
        chatPlaceholder: 'Ask a question...',
        send: 'Send',
        disclaimer: 'Answers are informational',
        online: 'Online'
      };
      return keys[key] || key;
    }
  })
}));

// Mock the API
jest.mock('../../services/api', () => ({
  sendChat: jest.fn()
}));

// Mock window.speechSynthesis
Object.defineProperty(window, 'speechSynthesis', {
  value: {
    speak: jest.fn(),
    cancel: jest.fn(),
  },
  writable: true,
});

describe('ChatInterface Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the initial bot greeting', () => {
    render(<ChatInterface />);
    expect(screen.getByText('Hello, I am your election assistant.')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Ask a question...')).toBeInTheDocument();
  });

  it('allows user to type and send a message', async () => {
    api.sendChat.mockResolvedValueOnce({ response: 'This is a mock bot response' });
    
    render(<ChatInterface />);
    
    const input = screen.getByPlaceholderText('Ask a question...');
    const sendButton = screen.getByRole('button', { name: /send message/i });

    // Type message
    fireEvent.change(input, { target: { value: 'How do I register to vote?' } });
    expect(input.value).toBe('How do I register to vote?');
    
    // Send message
    fireEvent.click(sendButton);
    
    // Check if user message is displayed
    expect(screen.getByText('How do I register to vote?')).toBeInTheDocument();
    
    // Check if input is cleared
    expect(input.value).toBe('');

    // Wait for bot response
    await waitFor(() => {
      expect(screen.getByText('This is a mock bot response')).toBeInTheDocument();
    });
    
    expect(api.sendChat).toHaveBeenCalledWith('How do I register to vote?', null);
  });

  it('shows error toast when API call fails', async () => {
    api.sendChat.mockRejectedValueOnce(new Error('Network error'));
    
    render(<ChatInterface />);
    
    const input = screen.getByPlaceholderText('Ask a question...');
    const sendButton = screen.getByRole('button', { name: /send message/i });

    fireEvent.change(input, { target: { value: 'Test message' } });
    fireEvent.click(sendButton);

    await waitFor(() => {
      expect(screen.getByText(/Unable to connect to the election server/i)).toBeInTheDocument();
    });
  });
});
