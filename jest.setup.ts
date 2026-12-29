import '@testing-library/react-native';

jest.setTimeout(15000);
import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock';

jest.mock('@react-native-async-storage/async-storage', () => mockAsyncStorage);

jest.mock('react-native-safe-area-context', () => {
  const mock = require('react-native-safe-area-context/jest/mock');
  return mock.default ?? mock;
});

jest.mock('expo-font', () => ({
  useFonts: () => [true, null],
  isLoaded: () => true,
  loadAsync: jest.fn(async () => undefined),
}));

jest.mock('expo-splash-screen', () => ({
  preventAutoHideAsync: jest.fn(async () => true),
  hideAsync: jest.fn(async () => true),
  setOptions: jest.fn(),
}));

jest.mock('expo-audio', () => {
  const mockStream = { start: jest.fn(async () => undefined), stop: jest.fn() };
  return {
    useAudioStream: () => ({ stream: mockStream, isStreaming: false }),
    requestRecordingPermissionsAsync: jest.fn(async () => ({ granted: false })),
  };
});

jest.mock('expo-web-browser', () => ({
  openBrowserAsync: jest.fn(async () => ({ type: 'dismiss' })),
  dismissBrowser: jest.fn(async () => undefined),
  warmUpAsync: jest.fn(async () => undefined),
  coolDownAsync: jest.fn(async () => undefined),
}));

// O jest-expo persiste o mock de AsyncStorage entre arquivos se o módulo for
// reutilizado; limpamos antes de cada teste para começar sempre do zero.
beforeEach(async () => {
  await mockAsyncStorage.clear();
  jest.clearAllMocks();
});
