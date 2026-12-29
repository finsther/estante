import {useState} from 'react';
import {prefersReducedMotion} from '../../components/prefers-reduced-motion';

export interface BannerImage {
  readonly url: string;
  readonly kind: 'banner' | 'cover';
}

interface BannerLayer {
  readonly image: BannerImage;
  readonly state: 'loading' | 'shown' | 'leaving';
}

interface BannerLayers {
  readonly layers: readonly BannerLayer[];
  readonly show: (url: string) => void;
  readonly removeFaded: (url: string) => void;
}

function withOnlyShown(
  layers: readonly BannerLayer[],
  shownUrl: string | undefined,
): readonly BannerLayer[] {
  return layers.map((layer): BannerLayer => {
    if (layer.image.url === shownUrl) {
      return {...layer, state: 'shown'};
    }
    return layer.state === 'shown' ? {...layer, state: 'leaving'} : layer;
  });
}

function changeImage(
  layers: readonly BannerLayer[],
  image: BannerImage | undefined,
): readonly BannerLayer[] {
  const loadedLayers = layers.filter(layer => layer.state !== 'loading');
  return image === undefined || loadedLayers.some(layer => layer.image.url === image.url)
    ? withOnlyShown(loadedLayers, image?.url)
    : [...loadedLayers, {image, state: 'loading'}];
}

// Keeps the banner on screen until the next one has loaded, and then until it has faded into it.
export function useBannerLayers(image: BannerImage | undefined): BannerLayers {
  const [currentUrl, setCurrentUrl] = useState(image?.url);
  const [layers, setLayers] = useState(() => changeImage([], image));

  if (image?.url !== currentUrl) {
    setCurrentUrl(image?.url);
    // Without motion no fade ends, so nothing would remove the old banner.
    setLayers(changeImage(prefersReducedMotion() ? [] : layers, image));
  }

  return {
    layers,
    show: url => {
      setLayers(current => withOnlyShown(current, url));
    },
    removeFaded: url => {
      setLayers(current =>
        current.filter(layer => layer.image.url !== url || layer.state !== 'leaving'),
      );
    },
  };
}
