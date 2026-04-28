import { describe, it, expect } from 'vitest';
import { sanitizeString, sanitizeObject } from '../../src/middleware/inputSanitizer.js';
import { isValidEmail, isValidPhone, isValidObjectId, validatePassword, validatePagination } from '../../src/utils/validators.js';

describe('Input Sanitizer', () => {
  describe('sanitizeString', () => {
    it('should strip HTML tags', () => {
      expect(sanitizeString('<script>alert("xss")</script>Hello')).toBe('alert("xss")Hello');
    });

    it('should strip javascript: protocol', () => {
      expect(sanitizeString('javascript:alert(1)')).toBe('alert(1)');
    });

    it('should strip inline event handlers', () => {
      expect(sanitizeString('onload=alert(1)')).toBe('alert(1)');
    });

    it('should trim whitespace', () => {
      expect(sanitizeString('  hello  ')).toBe('hello');
    });

    it('should return non-strings unchanged', () => {
      expect(sanitizeString(42)).toBe(42);
      expect(sanitizeString(null)).toBe(null);
    });
  });

  describe('sanitizeObject', () => {
    it('should recursively sanitize nested objects', () => {
      const input = {
        name: '<b>Bold</b>',
        nested: {
          value: '<script>hack</script>safe',
        },
      };
      const result = sanitizeObject(input);
      expect(result.name).toBe('Bold');
      expect(result.nested.value).toBe('hacksafe');
    });

    it('should sanitize arrays', () => {
      const input = ['<b>test</b>', 'clean'];
      const result = sanitizeObject(input);
      expect(result[0]).toBe('test');
      expect(result[1]).toBe('clean');
    });
  });
});

describe('Validators', () => {
  describe('isValidEmail', () => {
    it('should accept valid emails', () => {
      expect(isValidEmail('test@example.com')).toBe(true);
      expect(isValidEmail('user.name@domain.co.in')).toBe(true);
    });

    it('should reject invalid emails', () => {
      expect(isValidEmail('not-an-email')).toBe(false);
      expect(isValidEmail('@no-user.com')).toBe(false);
      expect(isValidEmail('user@')).toBe(false);
      expect(isValidEmail(42)).toBe(false);
    });
  });

  describe('isValidPhone', () => {
    it('should accept valid phone numbers', () => {
      expect(isValidPhone('+919876543210')).toBe(true);
      expect(isValidPhone('9876543210')).toBe(true);
    });

    it('should reject invalid phone numbers', () => {
      expect(isValidPhone('123')).toBe(false);
      expect(isValidPhone('abc')).toBe(false);
    });
  });

  describe('isValidObjectId', () => {
    it('should accept valid ObjectIds', () => {
      expect(isValidObjectId('507f1f77bcf86cd799439011')).toBe(true);
    });

    it('should reject invalid ObjectIds', () => {
      expect(isValidObjectId('not-an-id')).toBe(false);
      expect(isValidObjectId('507f1f77bcf86cd79943901')).toBe(false); // too short
    });
  });

  describe('validatePassword', () => {
    it('should validate strong passwords', () => {
      expect(validatePassword('StrongPass1!')).toHaveLength(0);
    });

    it('should return errors for weak passwords', () => {
      const errors = validatePassword('weak');
      expect(errors.length).toBeGreaterThan(0);
    });
  });

  describe('validatePagination', () => {
    it('should parse valid pagination', () => {
      const result = validatePagination({ page: '2', limit: '50' });
      expect(result.page).toBe(2);
      expect(result.limit).toBe(50);
    });

    it('should enforce minimums and maximums', () => {
      const result = validatePagination({ page: '0', limit: '999' });
      expect(result.page).toBe(1);
      expect(result.limit).toBe(100);
    });

    it('should handle missing values', () => {
      const result = validatePagination({});
      expect(result.page).toBe(1);
      expect(result.limit).toBe(20);
    });
  });
});
