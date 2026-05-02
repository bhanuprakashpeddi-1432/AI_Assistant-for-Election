/**
 * @fileoverview Tests for the ChatInterface component.
 *
 * Note: Full ChatInterface rendering tests require complex browser API
 * mocking (SpeechRecognition, SpeechSynthesis, scrollIntoView). These are
 * covered by integration tests. Unit tests validate importability.
 */
import { describe, it, expect, vi } from 'vitest';

// Mock external dependencies
vi.mock('../../contexts/I18nContext', () => ({
  useI18n: () => ({
    t: (key) => key,
  }),
}));

vi.mock('../../services/api', () => ({
  default: {
    sendChat: vi.fn(),
    getToken: vi.fn(),
  },
}));

vi.mock('../../firebase.js', () => ({
  trackEvent: vi.fn(),
}));

describe('ChatInterface Module', () => {
  it('should be importable', async () => {
    const module = await import('../ChatInterface');
    expect(module.default).toBeDefined();
  });

  it('exports a React component (function)', async () => {
    const module = await import('../ChatInterface');
    expect(typeof module.default).toBe('function');
  });
});
