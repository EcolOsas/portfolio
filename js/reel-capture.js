// Encode the rendered assembly and trails locally. No screen or audio access.
import { t } from './i18n.js';
import { packReel } from './reel-mp4.js';

const sizes = {
  landscape: [1920, 1080],
  portrait: [1080, 1920],
  square: [1080, 1080],
};
const durationMs = 4500;
const fps = 30;
const count = durationMs * fps / 1000;

export function initCapture(open, dialog, renderer) {
  const get = (name) => dialog.querySelector('#capture' + name);
  const canvas = get('Canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;
  const ratio = get('Ratio');
  const scrub = get('Scrub');
  const play = get('Play');
  const record = get('Record');
  const download = get('Download');
  const status = get('Status');

  let progress = 0;
  let frame = 0;
  let encoder = null;
  let config;
  let background;
  let downloadURL;

  function clearDownload() {
    if (downloadURL) URL.revokeObjectURL(downloadURL);
    downloadURL = null;
    download.hidden = true;
    download.removeAttribute('href');
  }

  function draw(p) {
    progress = p;
    scrub.value = String(Math.round(p * 1000));
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    renderer.draw(p, ctx);
  }

  async function layout() {
    const [w, h] = sizes[ratio.value];
    canvas.width = w;
    canvas.height = h;
    background = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.58);
    background.addColorStop(0, '#1b2027');
    background.addColorStop(1, '#050609');
    get('Resolution').textContent = w + ' × ' + h;
    draw(progress);
    record.hidden = true;
    const candidate = {
      codec: 'avc1.420028', width: w, height: h, framerate: fps, bitrate: 12000000,
      latencyMode: 'quality', avc: { format: 'avc' },
    };
    config = candidate;
    const result = await window.VideoEncoder?.isConfigSupported(candidate).catch(() => null);
    if (config !== candidate) return;
    record.hidden = !result?.supported;
    status.textContent = t(record.hidden ? 'capture.unsupported' : 'capture.hint');
  }

  function pause() {
    cancelAnimationFrame(frame);
    frame = 0;
    play.textContent = t('capture.preview');
  }

  function preview() {
    if (frame) return pause();
    const start = performance.now() - (progress >= 1 ? 0 : progress * durationMs);
    function advance(now) {
      draw(Math.max(0, Math.min(1, (now - start) / durationMs)));
      if (progress < 1) frame = requestAnimationFrame(advance);
      else pause();
    }
    play.textContent = t('capture.pause');
    frame = requestAnimationFrame(advance);
  }

  function setBusy(busy) {
    ratio.disabled = scrub.disabled = play.disabled = record.disabled = busy;
    record.textContent = t(busy ? 'capture.recording' : 'capture.record');
  }

  function release() {
    pause();
    if (encoder && encoder.state !== 'closed') encoder.close();
    encoder = null;
    setBusy(false);
  }

  function fail(error) {
    console.warn('RK-60 export interrupted', error);
    release();
    status.textContent = t('capture.failed');
  }

  // Use explicit frame numbers rather than a real-time screen capture. Encoder
  // startup and GPU load may slow export, but must never skip a separation step.
  function recordReel() {
    pause();
    clearDownload();
    const frames = [];
    const keys = [];
    let description;
    let next = 0;
    let session;
    try {
      session = new VideoEncoder({
        output(chunk, metadata) {
          if (encoder !== session) return;
          if (metadata.decoderConfig?.description) {
            description = new Uint8Array(metadata.decoderConfig.description);
          }
          if (chunk.type === 'key') keys.push(frames.length + 1);
          const data = new Uint8Array(chunk.byteLength);
          chunk.copyTo(data);
          frames.push(data);
        },
        error(error) { if (encoder === session) fail(error); },
      });
      encoder = session;
      session.configure(config);
    } catch (error) {
      return fail(error);
    }
    setBusy(true);
    status.textContent = t('capture.recording');
    async function advance() {
      if (encoder !== session) return;
      try {
        if (session.encodeQueueSize < 5) {
          draw(next / (count - 1));
          const videoFrame = new VideoFrame(canvas, { timestamp: Math.round(next * 1e6 / fps) });
          try {
            session.encode(videoFrame, { keyFrame: next % fps === 0 });
          } finally {
            videoFrame.close();
          }
          next++;
        }
        if (next < count) {
          frame = requestAnimationFrame(advance);
          return;
        }
        await session.flush();
        if (encoder !== session) return;
        if (!description || frames.length !== count || keys[0] !== 1) throw new Error('Incomplete AVC sequence');
        const clip = packReel(canvas.width, canvas.height, fps, description, frames, keys);
        release();
        downloadURL = URL.createObjectURL(clip);
        download.href = downloadURL;
        download.download = 'RK60-' + canvas.width + 'x' + canvas.height + '.mp4';
        download.hidden = false;
        status.textContent = t('capture.done');
      } catch (error) {
        if (encoder === session) fail(error);
      }
    }
    frame = requestAnimationFrame(advance);
  }

  function toggleCapture(active) {
    document.documentElement.classList.toggle('reel-capture', active);
    window.dispatchEvent(new Event('portfolio:capturechange'));
  }

  open.hidden = false;
  open.addEventListener('click', () => {
    dialog.showModal();
    progress = renderer.begin();
    toggleCapture(true);
    layout();
  });
  play.addEventListener('click', preview);
  scrub.addEventListener('input', () => {
    pause();
    draw(scrub.valueAsNumber / 1000);
  });
  ratio.addEventListener('change', () => {
    pause();
    clearDownload();
    layout();
  });
  record.addEventListener('click', recordReel);
  get('Close').addEventListener('click', () => dialog.close());
  document.addEventListener('visibilitychange', () => {
    if (!dialog.open || !document.hidden) return;
    if (encoder) fail('Tab hidden');
    else pause();
  });
  dialog.addEventListener('close', () => {
    release();
    clearDownload();
    canvas.width = canvas.height = 1;
    background = null;
    toggleCapture(false);
    renderer.end();
  });
}
