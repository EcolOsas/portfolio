// Small ISO BMFF writer for one silent, constant-rate AVC Baseline track.
// All samples are in decode order (no B-frames), in one contiguous mdat chunk.
const ascii = (s) => new TextEncoder().encode(s);
const zeros = (n) => new Uint8Array(n);
const u16 = (...values) => Uint8Array.from(values.flatMap(v => [v >>> 8, v]));
const u32 = (...values) => Uint8Array.from(values.flatMap(v => [v >>> 24, v >>> 16, v >>> 8, v]));

function box(type, ...fields) {
  const size = 8 + fields.reduce((sum, field) => sum + field.byteLength, 0);
  const bytes = new Uint8Array(size);
  bytes.set(u32(size));
  bytes.set(ascii(type), 4);
  let offset = 8;
  for (const field of fields) {
    bytes.set(field, offset);
    offset += field.byteLength;
  }
  return bytes;
}

export function packReel(width, height, fps, config, frames, keyframes) {
  const count = frames.length;
  const matrix = u32(65536, 0, 0, 0, 65536, 0, 0, 0, 0x40000000);
  const ftyp = box('ftyp', ascii('isom'), u32(512), ascii('isomiso2avc1mp41'));
  const mvhd = box('mvhd', u32(0, 0, 0, fps, count, 65536), u16(256), zeros(10), matrix, zeros(24), u32(2));
  const tkhd = box('tkhd', u32(7, 0, 0, 1, 0, count), zeros(16), matrix, u32(width * 65536, height * 65536));
  const mdhd = box('mdhd', u32(0, 0, 0, fps, count), u16(0x55c4, 0));
  const hdlr = box('hdlr', zeros(8), ascii('vide'), zeros(12), ascii('RK-60\0'));
  const vmhd = box('vmhd', u32(1), zeros(8));
  const dinf = box('dinf', box('dref', u32(0, 1), box('url ', u32(1))));
  const avc1 = box('avc1', zeros(6), u16(1), zeros(16), u16(width, height),
    u32(72 << 16, 72 << 16, 0), u16(1), zeros(32), u16(24, 65535), box('avcC', config));

  // Place the index first so a player can start without downloading the full clip.
  function movie(offset) {
    const stbl = box('stbl',
      box('stsd', u32(0, 1), avc1),
      box('stts', u32(0, 1, count, 1)),
      box('stss', u32(0, keyframes.length, ...keyframes)),
      box('stsc', u32(0, 1, 1, count, 1)),
      box('stsz', u32(0, 0, count, ...frames.map(f => f.byteLength))),
      box('stco', u32(0, 1, offset)));
    const mdia = box('mdia', mdhd, hdlr, box('minf', vmhd, dinf, stbl));
    return box('moov', mvhd, box('trak', tkhd, mdia));
  }

  const moov = movie(ftyp.length + movie(0).length + 8);
  const dataSize = frames.reduce((sum, f) => sum + f.byteLength, 0);
  return new Blob([ftyp, moov, u32(8 + dataSize), ascii('mdat'), ...frames], { type: 'video/mp4' });
}
