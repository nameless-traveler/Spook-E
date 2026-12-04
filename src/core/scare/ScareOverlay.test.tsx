import fc from 'fast-check';
import { act, fireEvent, render, waitFor } from '@testing-library/react';
import { ScareOverlay } from './ScareOverlay';
import { applyScareVolume } from './volume';
import { createScareOutput } from './generated/sound';
import { GENERATED_SCARES } from './generated/variants';
import { SCARE_VOLUME } from '../../config/scare.config';
import type { MediaScare } from './types';

const video: MediaScare = {
  id: 'bundled:x.mp4',
  title: 'X',
  source: 'bundled',
  kind: 'video',
  media: { type: 'url', url: '/scares/x.mp4' },
};

describe('scare volume', () => {
  it('media scares always play at 75 %, whatever volume or mute state the element had', () => {
    fc.assert(
      fc.property(fc.double({ min: 0, max: 1, noNaN: true }), fc.boolean(), (gameVolume, muted) => {
        const el = document.createElement('video');
        el.volume = gameVolume;
        el.muted = muted;
        applyScareVolume(el);
        expect(el.volume).toBe(SCARE_VOLUME);
        expect(el.muted).toBe(false);
      }),
    );
  });

  it('generated scares go through a limiter into a gain of exactly 0.75', () => {
    const connections: [string, string][] = [];
    const node = (name: string, extra: object = {}) => ({
      name,
      connect: (to: { name: string }) => connections.push([name, to.name]),
      disconnect: () => {},
      ...extra,
    });
    const param = () => ({ value: 0 });
    const fake = {
      destination: { name: 'destination' },
      createDynamicsCompressor: () =>
        node('limiter', { threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() }),
      createGain: () => node('master', { gain: param() }),
    } as unknown as BaseAudioContext;
    const out = createScareOutput(fake);
    expect(out.master.gain.value).toBe(0.75);
    expect(connections).toEqual([
      ['limiter', 'master'],
      ['master', 'destination'],
    ]);
  });
});

describe('ScareOverlay', () => {
  it('ends exactly once on Escape', () => {
    const onDone = vi.fn();
    render(<ScareOverlay item={GENERATED_SCARES[0]} resolveMedia={vi.fn()} onDone={onDone} />);
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('falls back to a built-in scare when a clip cannot be loaded', async () => {
    const { container } = render(
      <ScareOverlay item={video} resolveMedia={() => Promise.reject(new Error('gone'))} onDone={() => {}} />,
    );
    await waitFor(() => expect(container.querySelector('canvas.scare-canvas')).not.toBeNull());
  });

  it('falls back to a built-in scare when the video errors', async () => {
    const { container } = render(
      <ScareOverlay
        item={video}
        resolveMedia={async () => ({ src: '/scares/x.mp4', release: () => {} })}
        onDone={() => {}}
      />,
    );
    const el = await waitFor(() => {
      const v = container.querySelector('video');
      expect(v).not.toBeNull();
      return v!;
    });
    expect(el.volume).toBe(0.75);
    act(() => {
      fireEvent.error(el);
    });
    await waitFor(() => expect(container.querySelector('canvas.scare-canvas')).not.toBeNull());
  });

  it('ends when the video ends and releases object URLs', async () => {
    const release = vi.fn();
    const onDone = vi.fn();
    const { container, unmount } = render(
      <ScareOverlay item={video} resolveMedia={async () => ({ src: 'blob:x', release })} onDone={onDone} />,
    );
    const el = await waitFor(() => {
      const v = container.querySelector('video');
      expect(v).not.toBeNull();
      return v!;
    });
    fireEvent.ended(el);
    expect(onDone).toHaveBeenCalledTimes(1);
    unmount();
    expect(release).toHaveBeenCalled();
  });
});
