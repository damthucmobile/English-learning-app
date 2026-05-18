jest.mock('@react-navigation/native', () => ({
  createNavigationContainerRef: jest.fn(() => ({
    isReady: jest.fn(() => false),
    getRootState: jest.fn(() => ({ routeNames: [] })),
    navigate: jest.fn(),
  })),
}));

describe('navigationService', () => {
  afterEach(() => {
    jest.resetModules();
  });

  it('queues vocabulary detail navigation until the app navigator is ready', () => {
    jest.isolateModules(() => {
      const navigationService = jest.requireActual('../src/navigation/navigationService');
      const navigate = jest.fn();

      navigationService.rootNavigationRef.isReady = jest.fn(() => false);

      expect(navigationService.openVocabularyDetail('vocab-1')).toBe(false);

      navigationService.rootNavigationRef.isReady = jest.fn(() => true);
      navigationService.rootNavigationRef.getRootState = jest.fn(() => ({
        routeNames: ['Splash', 'App'],
      }));
      navigationService.rootNavigationRef.navigate = navigate;

      expect(navigationService.flushPendingAppNavigation(true)).toBe(true);
      expect(navigate).toHaveBeenCalledWith('App', {
        screen: 'VocabularyDetail',
        params: { vocabularyId: 'vocab-1' },
      });
    });
  });

  it('does not flush queued navigation when the user is not authenticated', () => {
    jest.isolateModules(() => {
      const navigationService = jest.requireActual('../src/navigation/navigationService');
      const navigate = jest.fn();

      navigationService.rootNavigationRef.isReady = jest.fn(() => false);
      navigationService.openVocabularyDetail('vocab-2');

      navigationService.rootNavigationRef.isReady = jest.fn(() => true);
      navigationService.rootNavigationRef.getRootState = jest.fn(() => ({
        routeNames: ['Splash', 'App'],
      }));
      navigationService.rootNavigationRef.navigate = navigate;

      expect(navigationService.flushPendingAppNavigation(false)).toBe(false);
      expect(navigate).not.toHaveBeenCalled();
    });
  });
});
