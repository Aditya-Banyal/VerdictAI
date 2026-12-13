import { Link } from 'react-router-dom'

function About() {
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

      {/* About */}
      <section className="section">

        <p className="section-label reveal">
          Our story
        </p>

        <h1
          className="section-title text-gradient reveal reveal-d1"
          style={{ maxWidth: '16ch' }}
        >
          Legal clarity, without the fog
        </h1>

        <p className="section-lead reveal reveal-d2">
          VerdictAI began as a university project with one belief: legal
          documents should be understandable to the people who live with
          their consequences — students, junior lawyers, and anyone facing
          a case.
        </p>

        <div className="row g-3 mb-5">

          <div className="col-md-4 reveal">
            <div className="glass card-bento h-100">

              <div className="icon-glow">
                <i className="bi bi-bullseye"></i>
              </div>

              <h2 className="h5">
                Mission
              </h2>

              <p className="small text-muted-va mb-0">
                Turn dense legal text into clear, cited conversations —
                without replacing professional counsel.
              </p>

            </div>
          </div>

          <div className="col-md-4 reveal reveal-d1">
            <div className="glass card-bento h-100">

              <div className="icon-glow">
                <i className="bi bi-cpu"></i>
              </div>

              <h2 className="h5">
                Technology
              </h2>

              <p className="small text-muted-va mb-0">
                Today: HTML, CSS, JavaScript. Ahead: React, Node, MongoDB,
                NLP, LLMs, and RAG — introduced at the right stage.
              </p>

            </div>
          </div>

          <div className="col-md-4 reveal reveal-d2">
            <div className="glass card-bento h-100">

              <div className="icon-glow">
                <i className="bi bi-shield-lock"></i>
              </div>

              <h2 className="h5">
                Privacy-first
              </h2>

              <p className="small text-muted-va mb-0">
                Your documents deserve respect. We design for local-first
                learning now, and secure vaults later.
              </p>

            </div>
          </div>

        </div>

        <div className="glass p-4 p-md-5 reveal">

          <h2 className="h4 mb-3">
            Vision
          </h2>

          <p
            className="text-muted-va mb-0"
            style={{ maxWidth: '40rem' }}
          >
            A cinematic workspace where opening a contract feels as natural
            as opening a chat — and every answer points you back to the exact
            page that matters.
          </p>

        </div>

      </section>

      {/* Disclaimer */}
      <div className="disclaimer-bar">
        <strong>Disclaimer:</strong> VerdictAI is for information and
        research. Not a substitute for a qualified lawyer.
      </div>

      {/* Footer */}
      <footer className="site-footer">
        <Link to="/">
          ← Back home
        </Link>
      </footer>
    </>
  )
}

export default About