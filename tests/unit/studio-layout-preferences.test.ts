import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_STUDIO_LAYOUT, loadStudioLayout, saveStudioLayout } from '@/features/studio/studio-layout-preferences';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: { getItem: jest.fn(), setItem: jest.fn() },
}));

describe('studio layout preferences', () => {
  beforeEach(() => jest.clearAllMocks());
  it('uses factory defaults: stacked, no-scroll and keyboard grab enabled', async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
    await expect(loadStudioLayout()).resolves.toEqual(DEFAULT_STUDIO_LAYOUT);
    expect(DEFAULT_STUDIO_LAYOUT.arrangement).toBe('stacked');
    expect(DEFAULT_STUDIO_LAYOUT.keyboardHeight).toBe(220);
  });
  it('persists user preferences locally', async () => {
    const value = { ...DEFAULT_STUDIO_LAYOUT, arrangement: 'side' as const, keyboardHeight: 236, sideKeyboardRatio: 0.46, showNoteNames: false };
    await saveStudioLayout(value);
    expect(AsyncStorage.setItem).toHaveBeenCalledWith('@studio-music/studio-layout/v2', JSON.stringify(value));
  });
  it('migrates and bounds persisted study and keyboard preferences', async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify({ octave: 4, octaveCount: 3, bpm: 260, transposition: -18, repeating: true }));
    await expect(loadStudioLayout()).resolves.toMatchObject({ octave: 4, octaveCount: 3, bpm: 240, transposition: -12, repeating: true });
  });
  it('bounds keyboard height and side ratio', async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify({ keyboardHeight: 999, sideKeyboardRatio: 0.1, arrangement: 'side' }));
    await expect(loadStudioLayout()).resolves.toMatchObject({ keyboardHeight: 280, sideKeyboardRatio: 0.38, arrangement: 'side' });
  });
});
