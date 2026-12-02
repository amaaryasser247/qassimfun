import { SITE } from './config'
import Gallery from './components/Gallery.jsx'
import RunnerGame from './components/RunnerGame.jsx'

export default function App() {
  const hero = SITE.photos[0]
  return (
    <>
      <header className="top">
        <a className="brand" href="#top">{SITE.domain}</a>
        <nav>
          <a href="#video">الفيديو</a>
          <a href="#game">اللعبة</a>
        </nav>
      </header>

      <main id="top">
        <section className="hero">
          <div className="hero-text">
            <h1>{SITE.title}</h1>
            <p>{SITE.intro}</p>
            <a className="btn" href="#video">اتفرج</a>
          </div>
          {hero && (
            <div className="arch">
              <img src={hero.src} alt={hero.alt} />
            </div>
          )}
        </section>

        <section className="video" id="video">
          <h1 className="video-title">عن عن عن</h1>
          <Gallery />
        </section>

        <section className="game" id="game">
          <h2>اجري واجمع العملات</h2>
          <p className="game-sub">وشك على سكوتر. تفادى العوائق واجمع العملات.</p>
          <RunnerGame />
        </section>
      </main>

      <footer>{SITE.domain}</footer>
    </>
  )
}
