import { useState } from 'react'
import './App.css'

const MailIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="4" width="20" height="16" rx="2"/>
    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
  </svg>
)

const LinkedInIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/>
    <rect x="2" y="9" width="4" height="12"/>
    <circle cx="4" cy="4" r="2"/>
  </svg>
)

const GitHubIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/>
  </svg>
)

const experiences = [
  {
    role: 'sde intern',
    company: 'cirrus logic',
    link: 'https://www.cirrus.com/',
    start: 'apr 2026',
    end: 'present',
  },
  {
    role: 'sde intern',
    company: 'expertvoice',
    link: 'https://www.expertvoice.com/',
    start: 'jun 2025',
    end: 'aug 2025',
  },
  {
    role: 'ml researcher',
    company: 'medarc (realtime mindeye v2)',
    link: 'https://arxiv.org/html/2403.11207v2',
    start: 'jan 2025',
    end: 'jun 2025',
  },
  {
    role: 'fullstack hackathon',
    company: 'supabase select (yc, sf)',
    link: 'https://hackathon.supabase.com/supabase-select-2025',
    start: 'oct 2025',
    end: null,
  },
]

const projects = [
  { name: 'markit | learning but better', link: 'https://www.markit.chat/' },
  { name: 'horizonsforhope', link: 'https://www.horizonsforhope.com/' },
  { name: 'replication (a/b + qa testing platform)', link: 'https://github.com/sunnyrana3273/replication' },
  { name: 'codebreakers (encrypt, decrypt messaging) in c++', link: 'https://github.com/sunnyrana3273/codebreakers' },
]

const awards = [
  { name: 'supabase select hackathon — technical implementation + best use of datadog', year: '2025' },
  { name: 'princeton × nvidia open hackathon (4 / ~5000)', year: '2025' },
  { name: '7th place — congressional app challenge (rep. lizzie fletcher)', year: '2025' },
  { name: 'uil regionals — cs written & programming', year: '2024–25' },
]

const EMAIL = 'shivaangr@gmail.com'

function App() {
  const [emailOpen, setEmailOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [panelOpen, setPanelOpen] = useState(false)

  const handleCopy = () => {
    navigator.clipboard.writeText(EMAIL).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <div className="site">

      {/* Header */}
      <header className="header">
        <div className="header-left">
          <span className="name">shivaang (sunny) rana</span>
          <div className="header-links">
            <button
              className="icon-link icon-btn"
              onClick={() => setEmailOpen(true)}
              title="email"
              aria-label="email"
            >
              <MailIcon />
            </button>
            <a
              className="icon-link"
              href="https://www.linkedin.com/in/shivaang-rana"
              target="_blank"
              rel="noopener noreferrer"
              title="linkedin"
              aria-label="linkedin"
            >
              <LinkedInIcon />
            </a>
            <a
              className="icon-link"
              href="https://github.com/sunnyrana3273"
              target="_blank"
              rel="noopener noreferrer"
              title="github"
              aria-label="github"
            >
              <GitHubIcon />
            </a>
          </div>
        </div>

        <img className="avatar" src="/oikawa.png" alt="Sunny Rana" />
      </header>

      {/* Experience */}
      <section className="section">
        <div className="section-label">// exp</div>
        <div className="exp-list">
          {experiences.map((e) => (
            <div className="exp-row" key={e.company}>
              <span className="exp-left">
                {e.role}&nbsp;|&nbsp;
                <a className="exp-company-link" href={e.link}>
                  {e.company}
                </a>
              </span>
              <span className="exp-date">
                {e.end ? `${e.start} — ${e.end}` : e.start}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Projects */}
      <section className="section">
        <div className="section-label">// proj</div>
        <div className="proj-list">
          {projects.map((p) => (
            <a className="proj-link" href={p.link} key={p.name}>
              {p.name}
            </a>
          ))}
        </div>
      </section>

      {/* Awards */}
      <section className="section">
        <div className="section-label">// awards</div>
        <div className="award-list">
          {awards.map((a) => (
            <div className="award-row" key={a.name}>
              <span className="award-name">{a.name}</span>
              <span className="award-year">{a.year}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Manga Panel */}
      <section className="section">
        <div className="section-label">// fav manga panel</div>
        <button className="panel-link" onClick={() => setPanelOpen(true)}>
          blue lock
        </button>
      </section>

      {panelOpen && (
        <div className="modal-backdrop" onClick={() => setPanelOpen(false)}>
          <div className="panel-modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setPanelOpen(false)} aria-label="close">✕</button>
            <img src="/kaiserlovedbysomebody.jpeg" alt="fav manga panel" className="panel-img" />
          </div>
        </div>
      )}

      {emailOpen && (
        <div className="modal-backdrop" onClick={() => setEmailOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setEmailOpen(false)} aria-label="close">✕</button>
            <span className="modal-email">{EMAIL}</span>
            <div className="modal-actions">
              <button className="modal-action-btn" onClick={handleCopy}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2"/>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                </svg>
                <span>{copied ? 'copied!' : 'copy'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}

export default App
