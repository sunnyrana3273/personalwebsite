import { useEffect, useState } from 'react'
import './App.css'
import KoiPond from './KoiPond'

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
    role: 'pte intern',
    company: 'cirrus logic',
    link: 'https://www.cirrus.com/',
    start: 'jun 2026',
    end: 'aug 2026',
  },
  {
    role: 'sde intern',
    company: 'expertvoice',
    link: 'https://www.expertvoice.com/',
    start: 'jun 2025',
    end: 'aug 2025',
  },
  {
    role: 'y combinator startup school',
    company: 'yc',
    link: 'https://events.ycombinator.com/startup-school-2026',
    start: 'jul 2026',
    end: null,
  },
]

const research = [
  {
    role: 'technical ai safety fellowship',
    company: 'austin ai alignment',
    link: 'https://austinaialignment.com/',
    start: 'sep 2026',
  },
  {
    role: 'technical foundations of sys + ml research',
    company: 'ldos ut austin',
    link: 'https://ldos.utexas.edu/',
    start: 'sep 2026',
  },
]

type Project = {
  name: string
  link: string
  detail?: {
    name: string
    link: string
  }
}

const agentBuiltProjects: Project[] = [
  {
    name: 'markit | learning but better',
    link: 'https://www.markit.chat/',
    detail: {
      name: 'congressional app challenge',
      link: 'https://www.congressionalappchallenge.us/',
    },
  },
  {
    name: 'betstreet (fast paced, monetized, monopoly clone)',
    link: 'https://github.com/sunnyrana3273/ramp-hacks',
    detail: {
      name: 'ramp builders cup hackathon (nyc)',
      link: 'https://luma.com/nrletiv9?tk=JHezzm',
    },
  },
  {
    name: 'replication (a/b + qa testing platform)',
    link: 'https://github.com/sunnyrana3273/replication',
    detail: {
      name: 'supabase select hackathon (yc, sf)',
      link: 'https://hackathon.supabase.com/supabase-select-2025',
    },
  },
]

const fromScratchProjects: Project[] = [
  {
    name: 'codebreakers (encrypt, decrypt messaging) in c++',
    link: 'https://github.com/sunnyrana3273/codebreakers',
  },
]

const awards = [
  { name: 'supabase select hackathon — technical implementation + best use of datadog', year: '2025' },
  { name: '7th place — congressional app challenge (rep. lizzie fletcher)', year: '2025' },
  { name: 'uil regionals — cs written & programming', year: '2024–25' },
]

const EMAIL = 'shivaangr@gmail.com'

function ProjectList({ projects }: { projects: Project[] }) {
  return (
    <div className="proj-list">
      {projects.map((p) => (
        <div className="proj-item" key={p.name}>
          <a className="proj-link" href={p.link}>
            {p.name}
          </a>
          {p.detail && (
            <ul className="proj-details">
              <li>
                <a className="proj-link proj-detail-link" href={p.detail.link}>
                  {p.detail.name}
                </a>
              </li>
            </ul>
          )}
        </div>
      ))}
    </div>
  )
}

function ActivitiesPage() {
  const [emailOpen, setEmailOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [activePanel, setActivePanel] = useState<{ src: string; title: string } | null>(null)

  const handleCopy = () => {
    navigator.clipboard.writeText(EMAIL).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <div className="site">

      <a className="back-link" href="#/">← about me</a>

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
            <a
              className="icon-link"
              href="https://docs.google.com/document/d/1woSqfsZp_RWrmaZbPRgrthZaKGG498wZchEkOXsh-iU/edit?usp=sharing"
              target="_blank"
              rel="noopener noreferrer"
              title="resume"
              aria-label="resume"
            >
              <span className="resume-icon" aria-hidden="true" />
            </a>
          </div>
        </div>

        <img className="avatar" src="/oikawa.png" alt="Sunny Rana" />
      </header>

      {/* Experience */}
      <section className="section">
        <div className="section-label">// experiences</div>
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

      {/* Research */}
      <section className="section">
        <div className="section-label">// research</div>
        <div className="exp-list">
          {research.map((r) => (
            <div className="exp-row research-row" key={r.company}>
              <span className="exp-left">
                {r.role}&nbsp;|&nbsp;
                <a className="exp-company-link" href={r.link}>
                  {r.company}
                </a>
              </span>
              <span className="exp-date">{r.start} — current</span>
            </div>
          ))}
        </div>
      </section>

      {/* Agent-built Projects */}
      <section className="section">
        <div className="section-label">// agent built projects</div>
        <ProjectList projects={agentBuiltProjects} />
      </section>

      {/* From-scratch Projects */}
      <section className="section">
        <div className="section-label">// from scratch projects</div>
        <ProjectList projects={fromScratchProjects} />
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
        <div className="section-label">// fav manga panels</div>
        <div className="panel-list">
          <button className="panel-link" onClick={() => setActivePanel({ src: '/kaiserlovedbysomebody.jpeg', title: 'blue lock' })}>
            blue lock
          </button>
          <button className="panel-link" onClick={() => setActivePanel({ src: '/gojo.jpeg', title: 'jjk' })}>
            jjk
          </button>
        </div>
      </section>

      {activePanel && (
        <div className="modal-backdrop" onClick={() => setActivePanel(null)}>
          <div className="panel-modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setActivePanel(null)} aria-label="close">✕</button>
            <img src={activePanel.src} alt={activePanel.title} className="panel-img" />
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

function LandingPage() {
  return (
    <main className="site landing">
      <header className="landing-header">
        <div className="landing-title-row">
          <h1 className="landing-name">shivaang (sunny) rana</h1>
          <a className="activities-link" href="#/activities">expanded</a>
        </div>
        <nav className="landing-links" aria-label="social and contact links">
          <a href="https://github.com/sunnyrana3273" target="_blank" rel="noopener noreferrer">github</a>
          <a href="https://www.linkedin.com/in/shivaang-rana" target="_blank" rel="noopener noreferrer">linkedin</a>
          <a href={`mailto:${EMAIL}`}>email</a>
          <a href="https://docs.google.com/document/d/1woSqfsZp_RWrmaZbPRgrthZaKGG498wZchEkOXsh-iU/edit?usp=sharing" target="_blank" rel="noopener noreferrer">resume</a>
        </nav>
      </header>
      <div className="landing-bio">
        <p>hi, i'm sunny. i build software and explore ai safety, systems, and machine learning.</p>
        <ul>
          <li>previously interned at <a href="https://www.cirrus.com/">cirrus logic</a> and <a href="https://www.expertvoice.com/">expertvoice</a></li>
          <li>exploring technical ai safety with <a href="https://austinaialignment.com/">austin ai alignment</a></li>
          <li>working on systems + ml research foundations with <a href="https://ldos.utexas.edu/">ldos at ut austin</a></li>
        </ul>
      </div>
      <KoiPond />
    </main>
  )
}

function App() {
  const [page, setPage] = useState(window.location.hash)
  useEffect(() => {
    const handleNavigation = () => {
      setPage(window.location.hash)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', handleNavigation)
    return () => window.removeEventListener('hashchange', handleNavigation)
  }, [])
  return page === '#/activities' ? <ActivitiesPage /> : <LandingPage />
}

export default App
