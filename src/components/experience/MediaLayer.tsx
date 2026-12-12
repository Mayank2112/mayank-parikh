import { useState, type ReactNode } from 'react'
import { publicUrl } from '../../config/assets'
import { useReducedMotion } from '../../hooks/useReducedMotion'

interface Props {
  image?: string
  video?: string
  alt: string
  /** Shown whenever the image and video are missing or fail to load. */
  fallback: ReactNode
  /** CSS object-position, e.g. "50% 40%". Protects the subject from cropping. */
  focus?: string
}

/**
 * Background media with graceful fallback. Tries the video (unless reduced
 * motion is on), then the image, then the built-in fallback art.
 */
export default function MediaLayer({ image, video, alt, fallback, focus = '50% 50%' }: Props) {
  const reduced = useReducedMotion()
  const [imageOk, setImageOk] = useState(Boolean(image))
  const [videoOk, setVideoOk] = useState(Boolean(video) && !reduced)

  const showImage = imageOk && Boolean(image)
  const showVideo = videoOk && Boolean(video)

  return (
    <div className="absolute inset-0 overflow-hidden">
      {!showImage && !showVideo && fallback}
      {showImage && (
        <img
          src={publicUrl(image!)}
          alt={alt}
          decoding="async"
          loading="lazy"
          onError={() => setImageOk(false)}
          className="absolute inset-0 h-full w-full object-cover"
          style={{ objectPosition: focus }}
        />
      )}
      {showVideo && (
        <video
          src={publicUrl(video!)}
          poster={image ? publicUrl(image) : undefined}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-label={alt}
          onError={() => setVideoOk(false)}
          className="absolute inset-0 h-full w-full object-cover"
          style={{ objectPosition: focus }}
        />
      )}
    </div>
  )
}
