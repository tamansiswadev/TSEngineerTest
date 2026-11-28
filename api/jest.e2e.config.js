// Each spec file starts its own Postgres container (Testcontainers), so Docker must be running.
module.exports = {
  preset: 'ts-jest/presets/default-esm',
  testEnvironment: 'node',
  roots: ['<rootDir>/test'],
  testRegex: '.*\\.e2e-spec\\.ts$',
  testTimeout: 120000,
  extensionsToTreatAsEsm: ['.ts'],
  transform: {
    '^.+\\.tsx?$': ['ts-jest', { useESM: true, isolatedModules: true,
      tsconfig: { module: 'ESNext', moduleResolution: 'Bundler' } }],
  },
};
