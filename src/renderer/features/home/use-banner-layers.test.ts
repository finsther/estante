import {act, renderHook} from '@testing-library/react';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import * as motion from '../../components/prefers-reduced-motion';
import {useBannerLayers, type BannerImage} from './use-banner-layers';

const prefersReducedMotion = vi.spyOn(motion, 'prefersReducedMotion');

const celeste: BannerImage = {url: 'celeste.jpg', kind: 'banner'};
const hades: BannerImage = {url: 'hades.jpg', kind: 'banner'};
const tunic: BannerImage = {url: 'tunic.jpg', kind: 'cover'};

function renderBanner() {
  const firstProperties: {image: BannerImage | undefined} = {image: celeste};
  const {result, rerender} = renderHook(({image}) => useBannerLayers(image), {
    initialProps: firstProperties,
  });
  return {
    changeTo: (image: BannerImage | undefined) => {
      rerender({image});
    },
    load: (image: BannerImage) => {
      act(() => {
        result.current.show(image.url);
      });
    },
    endFadeOf: (image: BannerImage) => {
      act(() => {
        result.current.removeFaded(image.url);
      });
    },
    states: () =>
      Object.fromEntries(result.current.layers.map(({image, state}) => [image.url, state])),
  };
}

describe('useBannerLayers', () => {
  beforeEach(() => {
    prefersReducedMotion.mockReturnValue(false);
  });

  it('keeps the old banner until the new one has loaded and faded in', () => {
    const banner = renderBanner();
    banner.load(celeste);

    banner.changeTo(hades);
    expect(banner.states()).toEqual({'celeste.jpg': 'shown', 'hades.jpg': 'loading'});

    banner.load(hades);
    expect(banner.states()).toEqual({'celeste.jpg': 'leaving', 'hades.jpg': 'shown'});

    banner.endFadeOf(hades);
    banner.endFadeOf(celeste);
    expect(banner.states()).toEqual({'hades.jpg': 'shown'});
  });

  it('skips a banner that had not loaded when another game was chosen', () => {
    const banner = renderBanner();
    banner.load(celeste);

    banner.changeTo(hades);
    banner.changeTo(tunic);

    expect(banner.states()).toEqual({'celeste.jpg': 'shown', 'tunic.jpg': 'loading'});
  });

  it('brings back a banner that was still leaving', () => {
    const banner = renderBanner();
    banner.load(celeste);
    banner.changeTo(hades);
    banner.load(hades);

    banner.changeTo(celeste);

    expect(banner.states()).toEqual({'celeste.jpg': 'shown', 'hades.jpg': 'leaving'});
  });

  it('fades the banner out for a game without images', () => {
    const banner = renderBanner();
    banner.load(celeste);

    banner.changeTo(undefined);

    expect(banner.states()).toEqual({'celeste.jpg': 'leaving'});
  });

  it('changes the banner at once without motion', () => {
    prefersReducedMotion.mockReturnValue(true);
    const banner = renderBanner();
    banner.load(celeste);

    banner.changeTo(hades);

    expect(banner.states()).toEqual({'hades.jpg': 'loading'});
  });
});
