import { WebMicrophone } from '@/features/tuner/web-microphone';

describe('captura web do afinador', () => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const originalRaf = Object.getOwnPropertyDescriptor(globalThis, 'requestAnimationFrame');
  const originalCancel = Object.getOwnPropertyDescriptor(globalThis, 'cancelAnimationFrame');

  afterEach(() => {
    for (const [name, descriptor] of [
      ['window', originalWindow], ['navigator', originalNavigator],
      ['requestAnimationFrame', originalRaf], ['cancelAnimationFrame', originalCancel],
    ] as const) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    }
  });

  it('pede acesso apenas ao iniciar e encerra a trilha ao parar', async () => {
    const trackStop = jest.fn();
    const getUserMedia = jest.fn(async () => ({ getTracks: () => [{ stop: trackStop }] }));
    const disconnect = jest.fn();
    const getFloatTimeDomainData = jest.fn((samples: Float32Array) => samples.fill(0.2));
    const contextClose = jest.fn(async () => undefined);
    const audioContext = jest.fn().mockImplementation(() => ({
      sampleRate: 48000,
      createMediaStreamSource: () => ({ connect: jest.fn(), disconnect }),
      createAnalyser: () => ({ fftSize: 8192, getFloatTimeDomainData, connect: jest.fn(), disconnect }),
      createGain: () => ({ gain: { value: 1 }, connect: jest.fn(), disconnect }),
      destination: {},
      resume: jest.fn(async () => undefined),
      close: contextClose,
    }));
    let frame: ((now: number) => void) | undefined;
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { mediaDevices: { getUserMedia } } });
    Object.defineProperty(globalThis, 'window', { configurable: true, value: { AudioContext: audioContext } });
    Object.defineProperty(globalThis, 'requestAnimationFrame', { configurable: true, value: (callback: (now: number) => void) => { frame = callback; return 1; } });
    Object.defineProperty(globalThis, 'cancelAnimationFrame', { configurable: true, value: jest.fn() });

    const microphone = new WebMicrophone();
    expect(getUserMedia).not.toHaveBeenCalled();
    const onBuffer = jest.fn();
    await microphone.start(onBuffer);
    frame?.(150);
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(onBuffer).toHaveBeenCalledWith(expect.objectContaining({ sampleRate: 48000, channels: 1 }));
    microphone.stop();
    expect(trackStop).toHaveBeenCalledTimes(1);
    expect(contextClose).toHaveBeenCalledTimes(1);
  });

  it('descarta uma autorização que chega depois de sair da tela', async () => {
    let resolveMedia: ((value: { getTracks: () => { stop: () => void }[] }) => void) | undefined;
    const trackStop = jest.fn();
    const getUserMedia = jest.fn(() => new Promise((resolve) => { resolveMedia = resolve; }));
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { mediaDevices: { getUserMedia } } });
    Object.defineProperty(globalThis, 'window', { configurable: true, value: { AudioContext: jest.fn() } });

    const microphone = new WebMicrophone();
    const pending = microphone.start(jest.fn());
    microphone.stop();
    resolveMedia?.({ getTracks: () => [{ stop: trackStop }] });
    await pending;
    expect(trackStop).toHaveBeenCalledTimes(1);
  });

  it('propaga negação do navegador para a tela tratar', async () => {
    const denied = Object.assign(new Error('sem permissão'), { name: 'NotAllowedError' });
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { mediaDevices: { getUserMedia: jest.fn(async () => { throw denied; }) } } });
    Object.defineProperty(globalThis, 'window', { configurable: true, value: { AudioContext: jest.fn() } });
    await expect(new WebMicrophone().start(jest.fn())).rejects.toBe(denied);
  });
});
