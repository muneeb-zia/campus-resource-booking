import nextJest from 'next/jest.js';

process.env.LOG_LEVEL = 'silent'; // keeps the test output readable

export default nextJest({ dir: './' })({
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
  testMatch: ['<rootDir>/src/**/*.test.{ts,tsx}'],
  modulePathIgnorePatterns: ['<rootDir>/booking-api', '<rootDir>/.next'],
  restoreMocks: true,
  verbose: true,
});
