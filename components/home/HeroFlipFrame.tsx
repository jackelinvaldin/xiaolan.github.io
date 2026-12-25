"use client";

import { getImageProps } from "next/image";
import { useMemo, useState } from "react";

type FramePictureProps = {
  alt: string;
  desktopSrc: string;
  mobileSrc: string;
  eager?: boolean;
};

function FramePicture({ alt, desktopSrc, mobileSrc, eager = false }: FramePictureProps) {
  const desktop = useMemo(
    () =>
      getImageProps({
        src: desktopSrc,
        alt,
        width: 640,
        height: 800,
        sizes: "380px",
      }).props,
    [alt, desktopSrc]
  );

  const mobile = useMemo(
    () =>
      getImageProps({
        src: mobileSrc,
        alt,
        width: 720,
        height: 900,
        sizes: "74vw",
      }).props,
    [alt, mobileSrc]
  );

  return (
    <picture>
      <source media="(max-width: 767px)" srcSet={mobile.srcSet} />
      <img
        {...desktop}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={eager ? "high" : "auto"}
      />
    </picture>
  );
}

export function HeroFlipFrame() {
  const [flipped, setFlipped] = useState(false);
  const [hasBackImage, setHasBackImage] = useState(false);

  return (
    <button
      type="button"
      className="hero-deck"
      data-sfx="flip"
      data-flipped={flipped}
      aria-label="翻转蓝水梦尘画框"
      aria-pressed={flipped}
      // 指针靠近时才预载背面，翻牌时不用等
      onPointerEnter={() => setHasBackImage(true)}
      onFocus={() => setHasBackImage(true)}
      onClick={() => {
        setHasBackImage(true);
        setFlipped((value) => !value);
      }}
    >
      <span className="hero-card">
        <span className="hero-face">
          <FramePicture
            alt="蓝水梦尘主视觉画框"
            desktopSrc="/images/ui/lan-profile-card.webp"
            mobileSrc="/images/ui/lan-profile-card-mobile.webp"
            eager
          />
        </span>
        <span className="hero-face hero-face-back">
          {hasBackImage ? (
            <FramePicture
              alt="腐竹主视觉画框"
              desktopSrc="/images/ui/lan-profile-card-flip.webp"
              mobileSrc="/images/ui/lan-profile-card-flip-mobile.webp"
            />
          ) : null}
        </span>
      </span>
    </button>
  );
}
