import type { AudioStreamBuffer } from 'expo-audio';

/** Captura em memória; a saída do grafo fica silenciada e não há gravação. */
export class WebMicrophone {
  private media: MediaStream | null = null;
  private context: AudioContext | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private analyser: AnalyserNode | null = null;
  private sink: GainNode | null = null;
  private frame = 0;
  private generation = 0;
  private lastSample = 0;

  async start(onBuffer: (buffer: AudioStreamBuffer) => void): Promise<void> {
    const generation = ++this.generation;
    if (!navigator.mediaDevices?.getUserMedia || !window.AudioContext) {
      throw new Error('Microfone indisponível neste navegador ou origem.');
    }
    const media = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      video: false,
    });
    if (generation !== this.generation) {
      media.getTracks().forEach((track) => track.stop());
      return;
    }
    try {
      const context = new window.AudioContext();
      this.media = media;
      this.context = context;
      const source = context.createMediaStreamSource(media);
      const analyser = context.createAnalyser();
      const sink = context.createGain();
      analyser.fftSize = 8192;
      source.connect(analyser);
      sink.gain.value = 0;
      analyser.connect(sink);
      sink.connect(context.destination);
      this.source = source;
      this.analyser = analyser;
      this.sink = sink;
      let timeout: ReturnType<typeof setTimeout> | undefined;
      try {
        await Promise.race([
          context.resume(),
          new Promise<void>((_, reject) => {
            timeout = setTimeout(() => reject(new Error('O áudio do navegador está suspenso.')), 4000);
          }),
        ]);
      } finally {
        if (timeout) clearTimeout(timeout);
      }
      if (generation !== this.generation) return;
      const samples = new Float32Array(analyser.fftSize);
      const read = (now: number) => {
        if (generation !== this.generation) return;
        if (now - this.lastSample >= 120) {
          this.lastSample = now;
          analyser.getFloatTimeDomainData(samples);
          onBuffer({ data: samples.slice().buffer, sampleRate: context.sampleRate, channels: 1, timestamp: now / 1000 });
        }
        this.frame = requestAnimationFrame(read);
      };
      this.frame = requestAnimationFrame(read);
    } catch (error) {
      this.stop();
      throw error;
    }
  }

  stop(): void {
    this.generation++;
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.source?.disconnect();
    this.analyser?.disconnect();
    this.sink?.disconnect();
    this.media?.getTracks().forEach((track) => track.stop());
    if (this.context) void this.context.close().catch(() => undefined);
    this.media = null;
    this.context = null;
    this.source = null;
    this.analyser = null;
    this.sink = null;
    this.lastSample = 0;
  }
}
