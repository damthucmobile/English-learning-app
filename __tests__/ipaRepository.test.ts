const mockStorageState = new Map<string, string>();

jest.mock('../src/utils/storage', () => ({
  Storage: {
    get: jest.fn(async (key: string) => {
      const rawValue = mockStorageState.get(key);
      return rawValue ? JSON.parse(rawValue) : null;
    }),
    set: jest.fn(async (key: string, value: unknown) => {
      mockStorageState.set(key, JSON.stringify(value));
      return true;
    }),
  },
}));

describe('ipaRepository', () => {
  beforeEach(() => {
    mockStorageState.clear();
    jest.resetModules();
  });

  it('raises weak score faster on wrong answers and reduces it on correct answers', () => {
    jest.isolateModules(() => {
      const { calculateWeakScore } = jest.requireActual(
        '../src/features/ipa/repository/IpaRepository',
      );

      expect(calculateWeakScore(0, false)).toBe(2);
      expect(calculateWeakScore(3, true)).toBe(2);
      expect(calculateWeakScore(0, true)).toBe(0);
    });
  });

  it('stores progress and returns weak IPA units for review', async () => {
    await jest.isolateModulesAsync(async () => {
      const { ipaRepository } = jest.requireActual('../src/features/ipa/repository/IpaRepository');

      await ipaRepository.recordMinimalPairAttempt('ipa-th-voiceless', false);
      await ipaRepository.recordMinimalPairAttempt('ipa-th-voiceless', false);
      await ipaRepository.recordMinimalPairAttempt('ipa-r', true);

      const weakUnits = await ipaRepository.getWeakUnits();

      expect(weakUnits).toHaveLength(1);
      expect(weakUnits[0]?.id).toBe('ipa-th-voiceless');
      expect(weakUnits[0]?.progress.weakScore).toBe(4);
    });
  });
});
