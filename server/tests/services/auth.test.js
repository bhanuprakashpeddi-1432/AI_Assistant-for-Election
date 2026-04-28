import { describe, it, expect, beforeEach } from 'vitest';
import mongoose from 'mongoose';
import User from '../../src/models/User.js';
import { registerUser, loginUser, updateProfile, validatePasswordStrength } from '../../src/services/authService.js';

describe('Auth Service', () => {
  describe('validatePasswordStrength', () => {
    it('should reject passwords shorter than 8 characters', () => {
      const errors = validatePasswordStrength('Short1!');
      expect(errors.some(e => e.includes('8 characters'))).toBe(true);
    });

    it('should reject passwords without uppercase', () => {
      const errors = validatePasswordStrength('password1!');
      expect(errors.some(e => e.includes('uppercase'))).toBe(true);
    });

    it('should reject passwords without lowercase', () => {
      const errors = validatePasswordStrength('PASSWORD1!');
      expect(errors.some(e => e.includes('lowercase'))).toBe(true);
    });

    it('should reject passwords without numbers', () => {
      const errors = validatePasswordStrength('Password!');
      expect(errors.some(e => e.includes('number'))).toBe(true);
    });

    it('should reject passwords without special characters', () => {
      const errors = validatePasswordStrength('Password1');
      expect(errors.some(e => e.includes('special'))).toBe(true);
    });

    it('should accept strong passwords', () => {
      const errors = validatePasswordStrength('StrongPass1!');
      expect(errors).toHaveLength(0);
    });
  });

  describe('registerUser', () => {
    it('should register a new user successfully', async () => {
      const result = await registerUser({
        name: 'Test User',
        email: 'test@example.com',
        password: 'StrongPass1!',
      });

      expect(result.user).toBeDefined();
      expect(result.accessToken).toBeDefined();
      expect(result.refreshToken).toBeDefined();
      expect(result.user.email).toBe('test@example.com');
      expect(result.user.role).toBe('voter');
    });

    it('should reject duplicate emails', async () => {
      await registerUser({
        name: 'User 1',
        email: 'duplicate@example.com',
        password: 'StrongPass1!',
      });

      await expect(registerUser({
        name: 'User 2',
        email: 'duplicate@example.com',
        password: 'StrongPass1!',
      })).rejects.toThrow('already exists');
    });

    it('should reject weak passwords', async () => {
      await expect(registerUser({
        name: 'Test',
        email: 'weak@example.com',
        password: 'weak',
      })).rejects.toThrow();
    });

    it('should normalize email to lowercase', async () => {
      const result = await registerUser({
        name: 'Test',
        email: 'TEST@EXAMPLE.COM',
        password: 'StrongPass1!',
      });

      expect(result.user.email).toBe('test@example.com');
    });
  });

  describe('loginUser', () => {
    beforeEach(async () => {
      await registerUser({
        name: 'Login User',
        email: 'login@example.com',
        password: 'StrongPass1!',
      });
    });

    it('should login with correct credentials', async () => {
      const result = await loginUser('login@example.com', 'StrongPass1!');
      expect(result.user).toBeDefined();
      expect(result.accessToken).toBeDefined();
      expect(result.refreshToken).toBeDefined();
    });

    it('should reject wrong password', async () => {
      await expect(loginUser('login@example.com', 'WrongPass1!'))
        .rejects.toThrow('Invalid email or password');
    });

    it('should reject non-existent email', async () => {
      await expect(loginUser('nonexistent@example.com', 'StrongPass1!'))
        .rejects.toThrow('Invalid email or password');
    });

    it('should update lastLogin on successful login', async () => {
      await loginUser('login@example.com', 'StrongPass1!');
      const user = await User.findOne({ email: 'login@example.com' });
      expect(user.lastLogin).toBeDefined();
    });
  });

  describe('updateProfile', () => {
    let userId;

    beforeEach(async () => {
      const result = await registerUser({
        name: 'Profile User',
        email: 'profile@example.com',
        password: 'StrongPass1!',
      });
      userId = result.user._id;
    });

    it('should update allowed fields', async () => {
      const updated = await updateProfile(userId, {
        name: 'Updated Name',
        state: 'Delhi',
        constituency: 'New Delhi',
      });

      expect(updated.name).toBe('Updated Name');
      expect(updated.state).toBe('Delhi');
    });

    it('should not update disallowed fields', async () => {
      const updated = await updateProfile(userId, {
        email: 'hacked@example.com',
        role: 'admin',
        name: 'Updated',
      });

      expect(updated.email).toBe('profile@example.com');
      expect(updated.role).toBe('voter');
    });

    it('should throw for non-existent user', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      await expect(updateProfile(fakeId, { name: 'Test' }))
        .rejects.toThrow('User not found');
    });
  });
});
