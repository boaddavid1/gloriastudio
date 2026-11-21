import { describe, it, expect } from 'vitest';
import { validateEnv } from '../src/config/env';

describe('Configuration Validation', () => {
  it('should validate valid environment variables with defaults', () => {
    const rawEnv = {
      NODE_ENV: 'test',
      PORT: '5000',
      DB_HOST: '127.0.0.1',
      DB_PORT: '3306',
      DB_USER: 'test_user',
      DB_PASSWORD: 'test_password',
      DB_NAME: 'test_db',
    };

    const validated = validateEnv(rawEnv);
    expect(validated.NODE_ENV).toBe('test');
    expect(validated.PORT).toBe(5000);
    expect(validated.DB_HOST).toBe('127.0.0.1');
    expect(validated.DB_PORT).toBe(3306);
    expect(validated.DB_USER).toBe('test_user');
    expect(validated.DB_NAME).toBe('test_db');
    expect(validated.DB_CONNECTION_LIMIT).toBe(10);
  });

  it('should throw an error when PORT is invalid', () => {
    const invalidEnv = {
      PORT: 'invalid_port',
      DB_HOST: 'localhost',
      DB_USER: 'root',
      DB_NAME: 'test_db',
    };

    expect(() => validateEnv(invalidEnv)).toThrowError(/PORT must be a valid port number/);
  });

  it('should throw an error when DB_PORT is out of range', () => {
    const invalidEnv = {
      PORT: '4000',
      DB_PORT: '99999',
      DB_HOST: 'localhost',
      DB_USER: 'root',
      DB_NAME: 'test_db',
    };

    expect(() => validateEnv(invalidEnv)).toThrowError(/DB_PORT must be a valid port number/);
  });

  it('should throw an error when required DB fields are empty', () => {
    const invalidEnv = {
      DB_HOST: '',
      DB_USER: '',
      DB_NAME: '',
    };

    expect(() => validateEnv(invalidEnv)).toThrowError(/Environment validation failed/);
  });
});

