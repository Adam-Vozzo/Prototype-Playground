// The smallest MP4 file that plays everywhere: one silent H.264 track, header first, frames in order.

export interface Track {
  width: number;
  height: number;
  /** Frames a second. Every frame lasts equally long. */
  rate: number;
  /** The decoder's setup record (avcC), as the encoder hands it over. */
  setup: Uint8Array;
  colour?: VideoColorSpaceInit;
  frames: { data: Uint8Array; key: boolean }[];
}

const text = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0));
const u16 = (...v: number[]) => Uint8Array.from(v.flatMap((n) => [(n >>> 8) & 255, n & 255]));
const u32 = (...v: number[]) => Uint8Array.from(v.flatMap((n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]));
function join(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}
const box = (name: string, ...parts: Uint8Array[]) => {
  const body = join(parts);
  return join([u32(body.length + 8), text(name), body]);
};
const none = (n: number) => new Uint8Array(n);
const SQUARE = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000);

const PRIMARIES: Record<string, number> = { bt709: 1, bt470bg: 5, smpte170m: 6 };
const TRANSFER: Record<string, number> = { bt709: 1, smpte170m: 6, 'iec61966-2-1': 13 };
const MATRIX: Record<string, number> = { rgb: 0, bt709: 1, bt470bg: 5, smpte170m: 6 };

export function mp4(t: Track): Blob {
  const n = t.frames.length;
  const TICK = 600; // time units a frame
  const scale = t.rate * TICK;
  const long = n * TICK;
  const c = t.colour;
  const colour = c?.primaries && c.transfer && c.matrix ? box('colr', text('nclx'), u16(PRIMARIES[c.primaries] ?? 2, TRANSFER[c.transfer] ?? 2, MATRIX[c.matrix] ?? 2), Uint8Array.of(c.fullRange ? 128 : 0)) : none(0);
  const sample = box(
    'avc1', none(6), u16(1), none(16), u16(t.width, t.height), u32(0x480000, 0x480000), none(4), u16(1), none(32), u16(24, 0xffff),
    box('avcC', t.setup), colour,
  );
  const keys = t.frames.flatMap((f, i) => (f.key ? [i + 1] : []));
  const head = (at: number) =>
    box(
      'moov',
      box('mvhd', none(12), u32(scale, long, 0x10000), u16(0x100, 0), none(8), SQUARE, none(24), u32(2)),
      box(
        'trak',
        box('tkhd', u32(3), none(8), u32(1, 0, long), none(16), SQUARE, u32(t.width << 16, t.height << 16)),
        box(
          'mdia',
          box('mdhd', none(12), u32(scale, long), u16(0x55c4, 0)),
          box('hdlr', none(8), text('vide'), none(12), text('Video\0')),
          box(
            'minf',
            box('vmhd', u32(1), none(8)),
            box('dinf', box('dref', u32(0, 1), box('url ', u32(1)))),
            box(
              'stbl',
              box('stsd', u32(0, 1), sample),
              box('stts', u32(0, 1, n, TICK)),
              box('stss', u32(0, keys.length, ...keys)),
              box('stsc', u32(0, 1, 1, n, 1)),
              box('stsz', u32(0, 0, n, ...t.frames.map((f) => f.data.length))),
              box('stco', u32(0, 1, at)),
            ),
          ),
        ),
      ),
    );
  const kind = box('ftyp', text('isom'), u32(512), text('isomiso2avc1mp41'));
  const at = kind.length + head(0).length + 8;
  const size = t.frames.reduce((s, f) => s + f.data.length, 8);
  return new Blob([kind, head(at), u32(size), text('mdat'), ...t.frames.map((f) => f.data)] as BlobPart[], { type: 'video/mp4' });
}
