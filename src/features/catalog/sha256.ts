const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
const rr = (x: number, n: number) => (x >>> n) | (x << (32 - n));
export class Sha256 {
  private readonly state = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  private readonly words = new Uint32Array(64);
  private readonly pending = new Uint8Array(64);
  private pendingLength = 0;
  private length = 0;
  private finished = false;

  update(bytes: Uint8Array): this {
    if (this.finished) throw new Error('SHA-256 já finalizado.');
    this.length += bytes.byteLength;
    let offset = 0;
    if (this.pendingLength) {
      const count = Math.min(64 - this.pendingLength, bytes.byteLength);
      this.pending.set(bytes.subarray(0, count), this.pendingLength);
      this.pendingLength += count;
      offset += count;
      if (this.pendingLength < 64) return this;
      this.compress(new DataView(this.pending.buffer), 0);
      this.pendingLength = 0;
    }
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    while (offset + 64 <= bytes.byteLength) {
      this.compress(view, offset);
      offset += 64;
    }
    this.pendingLength = bytes.byteLength - offset;
    this.pending.set(bytes.subarray(offset), 0);
    return this;
  }

  digest(): string {
    if (this.finished) throw new Error('SHA-256 já finalizado.');
    this.finished = true;

    const end = new Uint8Array(this.pendingLength < 56 ? 64 : 128);
    end.set(this.pending.subarray(0, this.pendingLength));
    end[this.pendingLength] = 0x80;
    const bits = this.length * 8;
    const view = new DataView(end.buffer);
    view.setUint32(end.length - 8, Math.floor(bits / 0x100000000));
    view.setUint32(end.length - 4, bits >>> 0);
    for (let offset = 0; offset < end.length; offset += 64) this.compress(view, offset);

    return Array.from(this.state, word => word.toString(16).padStart(8, '0')).join('');
  }

  private compress(data: DataView, offset: number): void {
    const w = this.words;
    for (let i = 0; i < 16; i++) w[i] = data.getUint32(offset + i * 4);
    for (let i = 16; i < 64; i++) {
      const x = w[i - 15], y = w[i - 2];
      const s0 = rr(x, 7) ^ rr(x, 18) ^ (x >>> 3);
      const s1 = rr(y, 17) ^ rr(y, 19) ^ (y >>> 10);
      w[i] = w[i - 16] + s0 + w[i - 7] + s1;
    }
    let [a, b, c, d, e, f, g, h] = this.state;
    for (let i = 0; i < 64; i++) {
      const s1 = rr(e, 6) ^ rr(e, 11) ^ rr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + s1 + ch + K[i] + w[i]) >>> 0;
      const s0 = rr(a, 2) ^ rr(a, 13) ^ rr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (s0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + t1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) >>> 0;
    }
    this.state[0] += a;
    this.state[1] += b;
    this.state[2] += c;
    this.state[3] += d;
    this.state[4] += e;
    this.state[5] += f;
    this.state[6] += g;
    this.state[7] += h;
  }
}

export function sha256(bytes: Uint8Array): string {
  return new Sha256().update(bytes).digest();
}
export function decodeBase64(value: string): Uint8Array {
  const chars='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', clean=value.replace(/[^A-Za-z0-9+/=]/g,'');
  const out=new Uint8Array(Math.floor(clean.length*3/4)-(clean.endsWith('==')?2:clean.endsWith('=')?1:0)); let n=0;
  for(let i=0;i<clean.length;i+=4){const a=chars.indexOf(clean[i]),b=chars.indexOf(clean[i+1]),c=clean[i+2]==='='?0:chars.indexOf(clean[i+2]),d=clean[i+3]==='='?0:chars.indexOf(clean[i+3]),v=(a<<18)|(b<<12)|(c<<6)|d;if(n<out.length)out[n++]=(v>>>16)&255;if(n<out.length)out[n++]=(v>>>8)&255;if(n<out.length)out[n++]=v&255;}
  return out;
}
