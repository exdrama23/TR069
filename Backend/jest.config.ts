export default {
  preset: 'ts-jest/presets/default-esm',
  testEnvironment: 'node',
  extensionsToTreatAsEsm: ['.ts'],
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
  transform: {
    '^.+\\.tsx?$': [
      'ts-jest',
      {
        useESM: true,
      },
    ],
  },
  testPathIgnorePatterns: ['/node_modules/', 'dist'],
  setupFiles: ['<rootDir>/src/tests/setup-env.ts'],
  collectCoverage: true,
  collectCoverageFrom: [
    'src/modules/**/*.ts',
    'src/shared/**/*.ts',
    'src/config/**/*.ts',
    'src/core/**/*.ts',
    'src/integrations/**/*.ts',
    '!src/**/*.d.ts',
    '!src/**/__tests__/**',
    '!src/tests/**',
    '!src/seed.ts',
    '!src/index.ts',
  ],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov', 'html'],
  coverageThreshold: {
    global: {
      branches: 5,
      functions: 2,
      lines: 5,
      statements: 5,
    },
    './src/shared/schemas/': {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80,
    },
  },
};
