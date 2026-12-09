import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import SEO from '../components/SEO'
import './advance.css'

const KEY_METRICS = [
  {
    value: 'ρ = 0.851',
    label: 'Zero-Shot Bromine SN2',
    detail: '792 unseen Br reactions (DF-LCCSD(T)) — outranking trained F/Cl (ρ = 0.698)',
  },
  {
    value: '6,107',
    label: 'Public External Reactions',
    detail: 'Evaluated strictly zero-shot across 5 third-party CCSD(T) & DFT benchmarks',
  },
  {
    value: '43.5 ms',
    label: '4-Core CPU (~1 ms GPU)',
    detail: 'Direct 2D graph screening — no 3D conformers or transition-state guesses',
  },
  {
    value: '27 / 27',
    label: 'Mechanistic Sign Match',
    detail: '0.098 eV ΔE MAE across 4 industrial domains; 0.113 eV on 12 nutritional probes',
  },
]

const LOOP_STAGES = [
  {
    num: '01',
    title: 'Explore Elementary Steps',
    desc: 'Enumerate balanced bond-breaking and bond-forming rearrangements across diverse molecular graphs rather than scraping named templates.',
  },
  {
    num: '02',
    title: 'Quantum Reference (AIMNet2)',
    desc: 'Evaluate candidate reactants, products, and transition states with ωB97M-D3 physics to supply reference ΔE and Ea labels (~495.6k transitions).',
  },
  {
    num: '03',
    title: 'Surrogate + Uncertainty σ',
    desc: 'Train a compact core-physics ensemble predicting barriers, thermodynamics, and per-reaction epistemic uncertainty in milliseconds.',
  },
  {
    num: '04',
    title: 'Multi-Step Pathway Planner',
    desc: 'Search catalytic multi-step routes under strict anti-cheat rules; newly encountered intermediates and failures loop back to Stage 02.',
  },
]

const BENCHMARK_ROWS = [
  {
    name: 'SN2 (Rudorff & von Lilienfeld)',
    level: 'DF-LCCSD(T)',
    n: '2,361',
    mae: '11.02 (0.478 eV)',
    bias: '+0.61',
    r: '0.733',
    rho: '0.729',
    note: 'Nearly unbiased zero-shot ranking at 43.5 ms/rxn on 4-core CPU',
    highlight: false,
    limit: false,
  },
  {
    name: '↳ SN2 Zero-Shot Br subset',
    level: 'DF-LCCSD(T)',
    n: '792',
    mae: '11.88 (0.515 eV)',
    bias: '+6.63',
    r: '0.824',
    rho: '0.851',
    note: 'Unseen Br beat trained F/Cl (ρ = 0.698) in rank correlation',
    highlight: true,
    limit: false,
  },
  {
    name: 'E2 (Rudorff & von Lilienfeld)',
    level: 'DF-LCCSD(T)',
    n: '1,264',
    mae: '21.29 (0.923 eV)',
    bias: '+21.05',
    r: '0.608',
    rho: '0.513',
    note: 'Zero-shot Br (N = 506) reached r = 0.752, ρ = 0.657',
    highlight: false,
    limit: false,
  },
  {
    name: 'Grambow wb97xd3 (MIT)',
    level: 'ωB97X-D3/TZVP',
    n: '2,000',
    mae: '24.54 (1.064 eV)',
    bias: '+20.60',
    r: '0.614',
    rho: '0.622',
    note: 'Zero-shot cross-oracle ranking on high-energy unimolecular rearrangements',
    highlight: false,
    limit: false,
  },
  {
    name: 'RDB7 (MIT, Spiekermann et al.)',
    level: 'CCSD(T)-F12',
    n: '2,000',
    mae: '26.85 (1.164 eV)',
    bias: '+24.08',
    r: '0.619',
    rho: '0.621',
    note: 'Matches ωB97X-D3 rank correlation directly against coupled-cluster',
    highlight: false,
    limit: false,
  },
  {
    name: 'Cycloadd (Gr thermo, MIT)',
    level: 'B3LYP-D3 (solv.)',
    n: '482',
    mae: '37.60 (1.630 eV)',
    bias: '−36.98',
    r: '0.592',
    rho: '0.571',
    note: 'Retains ρ = 0.696 (23–30 atoms) and ρ = 0.614 (>40 atoms, N = 291)',
    highlight: false,
    limit: false,
  },
  {
    name: 'Cycloadd (G_act barrier, MIT)',
    level: 'B3LYP-D3 (solv.)',
    n: '482',
    mae: '136.43 (5.916 eV)',
    bias: '+136.43',
    r: '0.216',
    rho: '0.224',
    note: 'Empirical failure boundary: kinetic barriers collapse above 30 atoms',
    highlight: false,
    limit: true,
  },
]

const DOMAIN_PROBES = [
  {
    domain: 'Green Chemistry, CO₂ & Energy',
    stats: '7 probes · 0.035 eV ΔE MAE · 7/7 sign',
    body: 'FLP CO₂ reduction (Ea 0.92 vs. 0.93 eV), BH₃ + NH₃ H₂ storage (0.03 vs. 0.02 eV), and H₂O-shuttle CO₂ hydration (1.61 vs. 1.65 eV).',
  },
  {
    domain: 'Polymers, Materials & Zero-Shot Si',
    stats: '7 probes · 0.058 eV ΔE MAE · 7/7 sign',
    body: 'Epoxy curing (0.08 eV err), polyurethane formation (0.07 eV), and zero-shot Si chlorosilane hydrolysis (Ea 0.021 vs. 0.020 eV).',
  },
  {
    domain: 'Pharma & Medicinal Chemistry',
    stats: '7 probes · 0.073 eV ΔE MAE · 7/7 sign',
    body: 'Acyl chloride aminolysis (Ea 1.73 vs. 1.70 eV), β-lactam ring opening (−0.94 vs. −0.96 eV, #1 of 98), and zero-shot Br SN2.',
  },
  {
    domain: 'Biochemistry (P / S + Zero-Shot Se)',
    stats: '6 probes · 0.248 eV ΔE MAE · 6/6 sign',
    body: 'Chlorophosphine SN2 (0.02 vs. 0.02 eV), thiol-ene (0.04 eV err), and 10× uncertainty spike (±0.55 eV) flagging Se extrapolation.',
  },
]

const TEXTBOOK_LAWS = [
  { law: 'SN2 Halogen Leaving Group', result: 'Br (0.036) < Cl (0.097) < F (0.307 eV) — Br unseen' },
  { law: 'Woodward-Hoffmann Symmetry', result: 'Allowed [4+2] Diels-Alder 2.00 eV vs. forbidden [2+2] 3.60 eV' },
  { law: 'H₂O-Shuttle CO₂ Hydration', result: 'Barrier drops 2.27 → 1.61 eV (ΔEa = −0.66 eV), 0.00 eV cycle drift' },
  { law: 'H₂O-Shuttle CO₂ Amine Capture', result: 'Barrier drops 2.45 → 1.99 eV (ΔEa = −0.46 eV)' },
  { law: 'Lewis Acid-Base Adduct', result: 'Barrierless BH₃ + NH₃: 0.032 eV vs. 0.020 eV AIMNet2' },
]

const PLATES = [
  {
    id: 'sn2',
    plate: 'Plate I · Zero-Shot Element Transfer',
    src: '/media/advance/sn2_zero_shot_parity.webp',
    alt: 'Zero-shot parity on 2,361 DF-LCCSD(T) SN2 reactions showing unseen bromine in orange',
    caption: 'Zero-shot parity on 2,361 DF-LCCSD(T) SN2 reactions (Rudorff & von Lilienfeld). Unseen bromine (orange, N = 792) reaches ρ = 0.851 vs. 0.698 on trained F/Cl.',
  },
  {
    id: 'ood200',
    plate: 'Plate II · Out-of-Distribution Holdout',
    src: '/media/advance/ood200_parity.webp',
    alt: 'Surrogate vs AIMNet2 parity on the released 200-reaction OOD SMILES subset',
    caption: 'Surrogate vs. AIMNet2 on the open 200-reaction OOD SMILES subset (100 unseen elements, 50 unseen vessels, 50 unseen planning trajectories): ρ = 0.931 Ea, ρ = 0.944 ΔE.',
  },
]

export default function AdvancePage() {
  const [lightbox, setLightbox] = useState(null)

  useEffect(() => {
    if (!lightbox) return
    const onKey = (e) => {
      if (e.key === 'Escape') setLightbox(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightbox])

  return (
    <div className="adv-page">
      <SEO
        title="Advances · Beyond Memorization · Abiotic Labs"
        description="Zero-shot reaction-barrier ranking across unseen elements (Br, Si, Se) and 6,107 third-party coupled-cluster and DFT reactions directly from 2D connectivity."
        type="article"
      />

      {/* HERO BROADSHEET SPLIT */}
      <section className="adv-hero">
        <div className="adv-hero-copy">
          <div className="adv-kicker">Advancement 01 · December 2026 · AL-RN-2026.04</div>
          <h1 className="adv-title">
            Beyond Memorization:<br />
            <em>Core Physics Over Templates</em>
          </h1>
          <p className="adv-lead">
            Tested zero-shot on <strong>792 coupled-cluster SN2 reactions containing bromine</strong> — an element completely excluded from training — our 2D reaction surrogate ranks unseen bromine reactions better than the fluorine and chlorine reactions it trained on (<strong>ρ = 0.851 vs. 0.698</strong>), at <strong>43.5 ms/reaction</strong> on a 4-core CPU.
          </p>
          <div className="adv-actions">
            <a
              href="/media/advance/beyond_memorization.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="adv-btn adv-btn-primary"
            >
              Download Paper (PDF) ↗
            </a>
            <a
              href="https://github.com/abioticlabs-ab/bench1"
              target="_blank"
              rel="noopener noreferrer"
              className="adv-btn adv-btn-outline"
            >
              Reproduce on GitHub ↗
            </a>
            <Link to="/research/beyond-memorization-core-physics" className="adv-btn adv-btn-ghost">
              Read Full Note →
            </Link>
            <Link to="/playground" className="adv-btn adv-btn-outline">Try it in the Playground →</Link>
          </div>
        </div>

        <figure className="adv-hero-media">
          <div className="adv-media-frame">
            <img
              src="/media/advance/abiotic_1ms_vs_dft.webp"
              alt="Animated comparison of 1 millisecond GPU surrogate screening versus MLIP and DFT transition-state search"
              className="adv-anim-webp"
            />
          </div>
          <figcaption className="adv-media-caption">
            <span className="adv-plate-tag">Animated Plate</span>
            <span>Millisecond 2D core-physics screening vs. 3D MLIP &amp; DFT transition-state search.</span>
          </figcaption>
        </figure>
      </section>

      {/* KEY NUMBERS STRIP */}
      <section className="adv-metrics" aria-label="Headline benchmark numbers">
        {KEY_METRICS.map((m) => (
          <div key={m.label} className="adv-metric-card">
            <div className="adv-metric-val">{m.value}</div>
            <div className="adv-metric-label">{m.label}</div>
            <p className="adv-metric-detail">{m.detail}</p>
          </div>
        ))}
      </section>

      {/* CLOSED-LOOP ARCHITECTURE */}
      <section className="adv-section">
        <div className="adv-section-head">
          <span className="adv-sec-kicker">Architecture &amp; Training Loop</span>
          <h2 className="adv-sec-title">Four Stages, Zero Named Templates</h2>
          <p className="adv-sec-deck">
            Trained on ~495,600 balanced elementary transitions, the model has no notion of pharma, polymers, or carbon capture — only atoms, bonds, formal charges, periodic-table physics, and transition-state energies.
          </p>
        </div>

        <div className="adv-loop-grid">
          {LOOP_STAGES.map((st) => (
            <div key={st.num} className="adv-loop-card">
              <div className="adv-loop-num">{st.num}</div>
              <h3>{st.title}</h3>
              <p>{st.desc}</p>
            </div>
          ))}
        </div>
        <div className="adv-loop-feedback">
          <span>↺ Closed Loop:</span> New intermediates and planner failures are routed back to Stage 02 (AIMNet2 ωB97M-D3) to expand physical coverage.
        </div>
      </section>

      {/* VISUAL EVIDENCE PLATES */}
      <section className="adv-section">
        <div className="adv-section-head">
          <span className="adv-sec-kicker">Empirical Evidence</span>
          <h2 className="adv-sec-title">Parity Across Unseen Elements &amp; Holdouts</h2>
          <p className="adv-sec-deck">
            Click either plate to inspect full resolution. Gating predictions at E<sub>a</sub> + 0.5σ cuts zero-shot false positives by 41% (3.68% → 2.17%).
          </p>
        </div>

        <div className="adv-plates-grid">
          {PLATES.map((pl) => (
            <figure key={pl.id} className="adv-plate-card">
              <div className="adv-plate-header">
                <span>{pl.plate}</span>
                <button
                  type="button"
                  className="adv-zoom-btn"
                  onClick={() => setLightbox(pl)}
                >
                  Expand ⤢
                </button>
              </div>
              <button
                type="button"
                className="adv-plate-img-btn"
                onClick={() => setLightbox(pl)}
                aria-label={`Inspect ${pl.plate} full size`}
              >
                <img src={pl.src} alt={pl.alt} loading="lazy" />
              </button>
              <figcaption>{pl.caption}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* PUBLIC BENCHMARK TABLE */}
      <section className="adv-section">
        <div className="adv-section-head">
          <span className="adv-sec-kicker">Third-Party Verification · N = 6,107</span>
          <h2 className="adv-sec-title">Zero-Shot Public Benchmarks &amp; Failure Boundaries</h2>
          <p className="adv-sec-deck">
            Evaluated with zero training on any row of any benchmark below. We report both where ranking transfers across quantum levels and where the model breaks.
          </p>
        </div>

        <div className="adv-table-wrap">
          <table className="adv-table">
            <thead>
              <tr>
                <th>Public Benchmark</th>
                <th>Quantum Level</th>
                <th>N</th>
                <th>MAE (kcal/mol)</th>
                <th>Bias</th>
                <th>Pearson r</th>
                <th>Spearman ρ</th>
                <th>Key Finding</th>
              </tr>
            </thead>
            <tbody>
              {BENCHMARK_ROWS.map((row) => (
                <tr
                  key={row.name}
                  className={row.highlight ? 'adv-row-highlight' : row.limit ? 'adv-row-limit' : ''}
                >
                  <td className="adv-td-name">{row.name}</td>
                  <td className="adv-td-mono">{row.level}</td>
                  <td className="adv-td-mono">{row.n}</td>
                  <td className="adv-td-mono">{row.mae}</td>
                  <td className="adv-td-mono">{row.bias}</td>
                  <td className="adv-td-mono">{row.r}</td>
                  <td className="adv-td-mono adv-td-bold">{row.rho}</td>
                  <td>{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="adv-scope-grid">
          <div className="adv-scope-card adv-scope-works">
            <h4>Where It Works</h4>
            <ul>
              <li>Closed-shell main-group elementary reactions (H, B, C, N, O, F, P, S, Cl) with zero-shot transfer to Br, Si, and Se.</li>
              <li>Millisecond pathway ranking &amp; thermodynamic screening directly from 2D connectivity (no 3D conformer search).</li>
              <li>Calibrated ensemble uncertainty (σ) that flags out-of-distribution extrapolation (10× spike on Se).</li>
            </ul>
          </div>
          <div className="adv-scope-card adv-scope-limits">
            <h4>Documented Limits</h4>
            <ul>
              <li><strong>&gt;30-atom kinetic wall:</strong> Thermodynamic ranking holds past 40 atoms (ρ = 0.614), but kinetic barriers fail above 30 atoms.</li>
              <li><strong>+20–24 kcal/mol offset:</strong> Upper-bound training paths sit above relaxed DFT/CCSD(T) saddle points on E2, Grambow, and RDB7.</li>
              <li><strong>Out of scope:</strong> Transition metals, open-shell radicals, photochemistry, explicit solvent ΔG‡, and 3D chirality (R/S, E/Z).</li>
            </ul>
          </div>
        </div>
      </section>

      {/* CROSS-DOMAIN PROBES & TEXTBOOK LAWS */}
      <section className="adv-section">
        <div className="adv-section-head">
          <span className="adv-sec-kicker">Mechanistic Fidelity</span>
          <h2 className="adv-sec-title">27 Cross-Domain Probes &amp; 5 Textbook Laws</h2>
          <p className="adv-sec-deck">
            Zero-shot agreement across four industrial subfields never optimized for during training, plus 12 elementary nutritional reactions (0.113 eV ΔE MAE, including 0.02 eV on ribose ring closure and 0.01 eV on cysteine).
          </p>
        </div>

        <div className="adv-domains-grid">
          {DOMAIN_PROBES.map((d) => (
            <div key={d.domain} className="adv-domain-card">
              <h3>{d.domain}</h3>
              <div className="adv-domain-stats">{d.stats}</div>
              <p>{d.body}</p>
            </div>
          ))}
        </div>

        <div className="adv-laws-box">
          <div className="adv-laws-title">Five Textbook Reactivity Laws Verified Zero-Shot</div>
          <div className="adv-laws-list">
            {TEXTBOOK_LAWS.map((item) => (
              <div key={item.law} className="adv-law-row">
                <span className="adv-law-name">{item.law}</span>
                <span className="adv-law-res">{item.result}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* REPRODUCE & READ */}
      <section className="adv-footer-card">
        <div>
          <div className="adv-sec-kicker">Open Verification</div>
          <h3 className="adv-footer-title">Inspect the Paper &amp; Rerun Every Benchmark</h3>
          <p className="adv-footer-desc">
            All 27 mechanistic probes, 12 nutritional probes, the 200-reaction out-of-distribution SMILES holdout, and evaluation scripts are published openly for independent reproduction.
          </p>
        </div>
        <div className="adv-footer-actions">
          <a
            href="/media/advance/beyond_memorization.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="adv-btn adv-btn-primary"
          >
            Read Paper PDF (6 pp.) ↗
          </a>
          <a
            href="https://github.com/abioticlabs-ab/bench1"
            target="_blank"
            rel="noopener noreferrer"
            className="adv-btn adv-btn-outline"
          >
            github.com/abioticlabs-ab/bench1 ↗
          </a>
          <a href="mailto:research@bld.co.ke" className="adv-btn adv-btn-ghost">
            research@bld.co.ke
          </a>
        </div>
      </section>

      {/* LIGHTBOX MODAL */}
      {lightbox && (
        <div className="adv-lightbox" role="dialog" aria-modal="true" onClick={() => setLightbox(null)}>
          <div className="adv-lightbox-inner" onClick={(e) => e.stopPropagation()}>
            <div className="adv-lightbox-top">
              <span>{lightbox.plate}</span>
              <button type="button" onClick={() => setLightbox(null)} className="adv-lightbox-close">
                Close ✕
              </button>
            </div>
            <img src={lightbox.src} alt={lightbox.alt} />
            <p className="adv-lightbox-cap">{lightbox.caption}</p>
          </div>
        </div>
      )}
    </div>
  )
}
