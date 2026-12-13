import { Link } from 'react-router-dom'

function Pricing() {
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

      <section className="section text-center">

        <p className="section-label">
          Dummy pricing
        </p>

        <h1 className="section-title text-gradient">
          Simple plans for serious reading
        </h1>

        <p className="section-lead mx-auto">
          University demo pricing — not real billing. Structure is ready
          for later.
        </p>

        <div className="row g-3 text-start justify-content-center">

          {/* Student */}
          <div className="col-md-4">

            <div className="glass card-bento h-100">

              <p className="small text-muted-va mb-1">
                Student
              </p>

              <div className="display-6 fw-bold mb-2">
                Free
              </div>

              <ul className="list-unstyled small text-muted-va mb-4">

                <li className="mb-2">
                  <i className="bi bi-check2 text-success me-2"></i>
                  3 documents
                </li>

                <li className="mb-2">
                  <i className="bi bi-check2 text-success me-2"></i>
                  50 questions / month
                </li>

                <li className="mb-2">
                  <i className="bi bi-check2 text-success me-2"></i>
                  Basic summaries
                </li>

              </ul>

              <Link
                to="/register"
                className="btn-ghost w-100"
              >
                Start free
              </Link>

            </div>

          </div>

          {/* Pro */}
          <div className="col-md-4">

            <div
              className="glass card-bento h-100"
              style={{
                borderColor: 'rgba(99,102,241,.45)',
                boxShadow: '0 0 40px rgba(99,102,241,.2)',
              }}
            >

              <p
                className="small mb-1"
                style={{ color: '#a5b4fc' }}
              >
                Pro
              </p>

              <div className="display-6 fw-bold mb-2">
                ₹999
                <span className="fs-6 text-muted-va">
                  /mo
                </span>
              </div>

              <ul className="list-unstyled small text-muted-va mb-4">

                <li className="mb-2">
                  <i className="bi bi-check2 text-success me-2"></i>
                  Unlimited documents
                </li>

                <li className="mb-2">
                  <i className="bi bi-check2 text-success me-2"></i>
                  Unlimited questions
                </li>

                <li className="mb-2">
                  <i className="bi bi-check2 text-success me-2"></i>
                  Citations + risk scans
                </li>

              </ul>

              <Link
                to="/register"
                className="btn-premium w-100"
              >
                Go Pro
              </Link>

            </div>

          </div>

          {/* Chambers */}
          <div className="col-md-4">

            <div className="glass card-bento h-100">

              <p className="small text-muted-va mb-1">
                Chambers
              </p>

              <div className="display-6 fw-bold mb-2">
                Custom
              </div>

              <ul className="list-unstyled small text-muted-va mb-4">

                <li className="mb-2">
                  <i className="bi bi-check2 text-success me-2"></i>
                  Team workspaces
                </li>

                <li className="mb-2">
                  <i className="bi bi-check2 text-success me-2"></i>
                  SSO & audit logs
                </li>

                <li className="mb-2">
                  <i className="bi bi-check2 text-success me-2"></i>
                  Priority support
                </li>

              </ul>

              <Link
                to="/about"
                className="btn-ghost w-100"
              >
                Contact
              </Link>

            </div>

          </div>

        </div>

      </section>
    </>
  )
}

export default Pricing