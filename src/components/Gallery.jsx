import { SITE } from '../config'

export default function Gallery() {
  const extra = SITE.photos.slice(1)
  return (
    <div className="gallery">
      {SITE.videos.map((v) => (
        <figure className="media" key={v.src}>
          <video src={v.src} poster={v.poster} controls playsInline preload="metadata" />
          {v.title && <figcaption>{v.title}</figcaption>}
        </figure>
      ))}
      {extra.map((p) => (
        <figure className="media" key={p.src}>
          <img src={p.src} alt={p.alt} loading="lazy" />
          {p.caption && <figcaption>{p.caption}</figcaption>}
        </figure>
      ))}
    </div>
  )
}
