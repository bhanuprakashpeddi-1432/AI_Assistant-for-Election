import { describe, it, expect } from 'vitest';
import translations from '../i18n/translations.js';

describe('Translations', () => {
  const languages = ['en', 'hi', 'te'];

  it('should have all required languages', () => {
    languages.forEach(lang => {
      expect(translations[lang]).toBeDefined();
    });
  });

  it('should have all keys in every language', () => {
    const enKeys = Object.keys(translations.en);

    languages.forEach(lang => {
      const langKeys = Object.keys(translations[lang]);
      enKeys.forEach(key => {
        expect(langKeys).toContain(key);
      });
    });
  });

  it('should not have empty values', () => {
    languages.forEach(lang => {
      Object.entries(translations[lang]).forEach(([key, value]) => {
        expect(value, `${lang}.${key} should not be empty`).not.toBe('');
      });
    });
  });
});

describe('API Client', () => {
  it('should be importable', async () => {
    // Verify the module structure
    const apiModule = await import('../services/api.js');
    expect(apiModule.default).toBeDefined();
  });
});
