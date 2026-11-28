// @nestjs/* v12 is pure ESM, so Jest runs in ESM mode (see NODE_OPTIONS in package.json).
module.exports = {
  preset: 'ts-jest/presets/default-esm',
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testRegex: '.*\\.spec\\.ts$',
  extensionsToTreatAsEsm: ['.ts'],
  transform: {
    '^.+\\.tsx?$': ['ts-jest', { useESM: true, isolatedModules: true,
      tsconfig: { module: 'ESNext', moduleResolution: 'Bundler' } }],
  },
};
