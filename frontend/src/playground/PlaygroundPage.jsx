import { useState } from 'react'
import { Link } from 'react-router-dom'
import SEO from '../components/SEO'
import '../machine/machine.css'
import './playground.css'

/* The Modal endpoint serving the pathway engine (public, rate-limited, CORS-enabled).
   Override per environment with VITE_PLAYGROUND_API. */
const API_BASE =
  import.meta.env.VITE_PLAYGROUND_API || 'https://ab-lab--abiotic-harness-api.us-east.modal.run'

const APP_SRC = `/playground-app/index.html?embed=1&api=${encodeURIComponent(API_BASE)}`
const APP_FULL = `/playground-app/index.html?api=${encodeURIComponent(API_BASE)}`

const STEPS = [
  { n: '01', t: 'Name a molecule', d: 'Type a SMILES string or pick a preset. Plan mode returns a full ISO-10628 flowsheet in seconds.' },
  { n: '02', t: 'Watch it get built', d: 'In Build & Watch, bring your own LLM key and the agent assembles the plant step by step while the diagram draws itself.' },
  { n: '03', t: 'Probe any reaction', d: 'Ask the surrogate for the barrier, energy change, confidence and products of any reactant pair in about a millisecond.' },
]

export default function PlaygroundPage() {
  const [loaded, setLoaded] = useState(false)

  return (
    <div className="machine-site pg-site">
      <SEO
        title="Playground · Abiotic Labs"
        description="Try the Abiotic Labs pathway engine live: plan synthesis flowsheets, watch an LLM agent build a plant step by step, and probe reaction barriers."
      />

      <header className="masthead">
        <span className="mast-logo">
          <Link to="/" style={{ opacity: 0.5, marginRight: '1rem', textDecoration: 'none' }}>←</Link>
          <Link to="/playground" style={{ fontFamily: 'var(--serif)', fontWeight: 700 }}>Abiotic Labs · Playground</Link>
        </span>
        <span className="mast-meta">Live pathway engine · Try it yourself</span>
        <nav className="mast-nav">
          <Link to="/">Home</Link>
          <Link to="/playground" className="active">Playground</Link>
          <Link to="/advance">Advances</Link>
          <Link to="/research">Publications</Link>
          <Link to="/nutrition/contact">Contact</Link>
        </nav>
      </header>

      <main>
        <section className="pg-intro">
          <div>
            <span className="hero-kicker">Interactive · No sign-up</span>
            <h1 className="pg-title">The engine,<br /><em>in your hands.</em></h1>
          </div>
          <p className="pg-lede">
            This is the same pathway engine we use internally, running live. Plan a synthesis route for a target
            molecule, watch an agent assemble the plant one unit at a time, or probe a single reaction. Runs on
            serverless compute, so the first request may take about half a minute to wake the models.
          </p>
        </section>

        <ol className="pg-steps">
          {STEPS.map(s => (
            <li key={s.n}>
              <span className="pg-step-n">{s.n}</span>
              <h3>{s.t}</h3>
              <p>{s.d}</p>
            </li>
          ))}
        </ol>

        <section className="pg-stage" aria-label="Abiotic Labs playground">
          <div className="pg-stage-bar">
            <span>Live engine</span>
            <a href={APP_FULL} target="_blank" rel="noopener noreferrer">Open full screen ↗</a>
          </div>
          <div className="pg-frame-wrap">
            {!loaded && <div className="pg-loading"><span className="pg-pulse" />Loading playground…</div>}
            <iframe
              className="pg-frame"
              title="Abiotic Labs Process Flowsheet Studio"
              src={APP_SRC}
              onLoad={() => setLoaded(true)}
              loading="lazy"
              allow="clipboard-write"
            />
          </div>
        </section>

        <section className="pg-notes">
          <div>
            <h4>Your API key stays with you</h4>
            <p>The agent mode calls your chosen LLM provider directly from your browser. Keys are kept in local storage and never reach our servers.</p>
          </div>
          <div>
            <h4>Fair-use limits</h4>
            <p>The public endpoint is rate-limited per visitor. If you hit a limit, wait a minute and continue. For heavier use, <Link to="/nutrition/contact">get in touch</Link>.</p>
          </div>
          <div>
            <h4>Want to know how it works?</h4>
            <p>Read the <Link to="/research">publications</Link> and the latest <Link to="/advance">advances</Link> behind the surrogate and pathfinder models.</p>
          </div>
        </section>
      </main>

      <footer className="machine-footer">
        <div className="foot-grid">
          <div>
            <span className="foot-logo">Abiotic Labs Playground</span>
            <div className="foot-tag">A live window into the pathway engine.</div>
          </div>
          <div className="foot-col">
            <h4>Explore</h4>
            <ul>
              <li><Link to="/">← Abiotic Labs</Link></li>
              <li><Link to="/advance">Advances</Link></li>
              <li><Link to="/research">Publications</Link></li>
            </ul>
          </div>
          <div className="foot-col">
            <h4>Divisions</h4>
            <ul>
              <li><Link to="/nutrition">Nutrition</Link></li>
              <li><Link to="/drugs">Drugs</Link></li>
              <li><Link to="/materials">Materials</Link></li>
              <li><Link to="/fuels">Fuels</Link></li>
              <li><Link to="/industrial">Industrial</Link></li>
            </ul>
          </div>
          <div className="foot-col">
            <h4>Connect</h4>
            <ul>
              <li><Link to="/nutrition/contact">Contact Us</Link></li>
              <li><a href="mailto:hello@bld.co.ke">hello@bld.co.ke</a></li>
            </ul>
          </div>
        </div>
        <div className="foot-bottom">
          <span className="foot-legal">© 2026 Abiotic Labs. Molecular Pathway Intelligence.</span>
          <span className="foot-motto">Open science. Discovered by machine.</span>
        </div>
      </footer>
    </div>
  )
}
