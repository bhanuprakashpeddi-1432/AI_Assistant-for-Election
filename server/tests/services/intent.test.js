import { describe, it, expect, vi } from 'vitest';
import { detectLanguage } from '../../src/services/intentClassifier.js';

describe('Intent Classifier', () => {
  describe('detectLanguage', () => {
    it('should detect English', () => {
      expect(detectLanguage('How do I register to vote?')).toBe('en');
    });

    it('should detect Hindi', () => {
      expect(detectLanguage('मैं कैसे वोट दे सकता हूं?')).toBe('hi');
    });

    it('should detect Telugu', () => {
      expect(detectLanguage('నేను ఎలా ఓటు వేయగలను?')).toBe('te');
    });

    it('should return en for empty input', () => {
      expect(detectLanguage('')).toBe('en');
      expect(detectLanguage(null)).toBe('en');
    });

    it('should detect language based on majority script', () => {
      // Mixed Hindi and English - more Hindi chars
      expect(detectLanguage('मतदाता registration कैसे करें?')).toBe('hi');
    });
  });
});
