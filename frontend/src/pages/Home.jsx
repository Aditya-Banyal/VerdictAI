import { Link } from 'react-router-dom'

function Home() {
  return (
    <>
      {/* Background */}
      <div className="bg-aurora" aria-hidden="true">
        <div className="blob blob-1"></div>
        <div className="blob blob-2"></div>
        <div className="blob blob-3"></div>
        <div className="grid-overlay"></div>
        <div className="noise"></div>
      </div>

      {/* Hero */}
      <section className="hero">
        <div className="row align-items-center g-5">

          <div className="col-lg-6 reveal">

            <div className="hero-eyebrow">
              <i className="bi bi-stars"></i>
              AI Legal Document Assistant
            </div>

            <h1 className="hero-title">
              Legal documents become{' '}
              <span className="word-rotate">
                <span>conversations.</span>
              </span>
            </h1>

            <p className="hero-sub">
              Upload a contract, judgment, or agreement. VerdictAI reads it,
              understands it, and lets you ask questions in plain English.
            </p>

            <div className="d-flex flex-wrap gap-3">

              <Link to="/workspace" className="btn-premium">
                <i className="bi bi-lightning-charge-fill"></i>
                {' '}Launch Workspace
              </Link>

              <a href="#how" className="btn-ghost">
                <i className="bi bi-play-circle"></i>
                {' '}Watch Demo
              </a>

            </div>
          </div>

          <div className="col-lg-6 reveal reveal-d2">

            <div className="mockup-stage">

              <div className="mockup-glow"></div>

              <div className="mockup-frame">

                <div className="mockup-toolbar">
                  <span className="dot dot-r"></span>
                  <span className="dot dot-y"></span>
                  <span className="dot dot-g"></span>

                  <span
                    className="ms-2 text-muted-va"
                    style={{ fontSize: '0.7rem' }}
                  >
                    Workspace · Service Agreement.pdf
                  </span>
                </div>

                <div className="mockup-body">

                  <div className="mockup-pdf">
                    <div
                      className="paper-line"
                      style={{
                        width: '40%',
                        height: '12px',
                        marginBottom: '1rem',
                        opacity: 0.5,
                      }}
                    ></div>

                    <div className="paper-line"></div>
                    <div className="paper-line mid"></div>
                    <div className="paper-line short"></div>
                    <div className="paper-line"></div>
                    <div className="paper-line mid"></div>
                    <div className="paper-line short"></div>
                    <div className="paper-line"></div>
                  </div>

                  <div className="mockup-chat">

                    <div className="chat-bubble">
                      Who are the parties?
                    </div>

                    <div className="chat-bubble ai">
                      Parties:{' '}
                      <strong>NovaTech Pvt. Ltd.</strong> and{' '}
                      <strong>Apex Legal LLP</strong>.
                      <span className="citation">p.1</span>
                    </div>

                    <div className="chat-bubble ai">
                      Termination clause allows 30 days’ written notice.
                      <span className="citation">§8.2</span>
                    </div>

                  </div>

                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* Features */}
      <section className="section" id="features">

        <p className="section-label reveal">
          Capabilities
        </p>

        <h2 className="section-title text-gradient reveal reveal-d1">
          Built for serious legal work
        </h2>

        <p className="section-lead reveal reveal-d2">
          Every surface is designed for clarity — so you spend less time
          hunting clauses and more time understanding them.
        </p>

        <div className="row g-3">

          <Feature
            icon="bi-search"
            title="AI Clause Analysis"
            description="Break down complex clauses into plain-language explanations with context."
          />

          <Feature
            icon="bi-file-text"
            title="Contract Summarization"
            description="Get executive summaries of entire agreements or selected pages."
            delay="reveal-d1"
          />

          <Feature
            icon="bi-shield-exclamation"
            title="Legal Risk Detection"
            description="Surface unusual terms, one-sided obligations, and missing safeguards."
            delay="reveal-d2"
          />

          <Feature
            icon="bi-chat-square-dots"
            title="PDF Chat Workspace"
            description="Read the document and converse with AI side-by-side in one cinematic view."
          />

          <Feature
            icon="bi-quote"
            title="Citation Extraction"
            description="Answers include page and section references so you can verify instantly."
            delay="reveal-d1"
          />

          <Feature
            icon="bi-safe2"
            title="Secure Document Vault"
            description="Keep drafts and chats organized with a privacy-first document library."
            delay="reveal-d2"
          />

        </div>
      </section>

      {/* How it works */}
      <section className="section" id="how">

        <p className="section-label">
          Workflow
        </p>

        <h2 className="section-title">
          How it works
        </h2>

        <p className="section-lead">
          Four steps from upload to clarity — designed to feel effortless.
        </p>

        <div className="timeline">

          <TimelineStep
            number="1"
            title="Upload"
            description="Drop a PDF, DOCX, or image into the vault."
          />

          <TimelineStep
            number="2"
            title="Index"
            description="VerdictAI structures pages, clauses, and entities."
          />

          <TimelineStep
            number="3"
            title="Ask Questions"
            description="Chat in plain English about parties, risk, or timelines."
          />

          <TimelineStep
            number="4"
            title="Get Explanations"
            description="Receive cited answers you can trust and verify."
          />

        </div>

        <div className="text-center mt-5">
          <Link to="/upload" className="btn-premium">
            Start with an upload
          </Link>
        </div>

      </section>

      {/* Disclaimer */}
      <div className="disclaimer-bar">
        <strong>Disclaimer:</strong> VerdictAI is an informational and
        research assistant. It is not a substitute for advice from a
        qualified lawyer.
      </div>

      {/* Footer */}
      <footer className="site-footer d-flex flex-wrap justify-content-between gap-3">

        <span>
          © 2026 VerdictAI · University Project
        </span>

        <div className="d-flex gap-3">
          <Link to="/about">About</Link>
          <Link to="/pricing">Pricing</Link>
          <Link to="/login">Sign In</Link>
        </div>

      </footer>
    </>
  )
}


function Feature({ icon, title, description, delay = '' }) {
  return (
    <div className="col-md-6 col-lg-4 reveal">
      <div className="glass card-bento h-100">

        <div className="icon-glow">
          <i className={`bi ${icon}`}></i>
        </div>

        <h3 className="h5 mb-2">
          {title}
        </h3>

        <p className="text-muted-va mb-0 small">
          {description}
        </p>

      </div>
    </div>
  )
}


function TimelineStep({ number, title, description }) {
  return (
    <div className="timeline-step glass-2 rounded-4">

      <div className="timeline-num">
        {number}
      </div>

      <h3 className="h6">
        {title}
      </h3>

      <p className="small text-muted-va mb-0">
        {description}
      </p>

    </div>
  )
}

export default Home