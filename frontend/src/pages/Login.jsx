import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAuth()
  const redirectTo = location.state?.from?.pathname || '/dashboard'

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    remember: false,
  })

  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitError('')

    const newErrors = {}

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required.'
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email.'
    }

    if (!formData.password) {
      newErrors.password = 'Password is required.'
    }

    setErrors(newErrors)

    if (Object.keys(newErrors).length === 0) {
      setSubmitting(true)
      try {
        await login({
          email: formData.email.trim(),
          password: formData.password,
          remember: formData.remember,
        })
        navigate(redirectTo, { replace: true })
      } catch (err) {
        setSubmitError(err.message)
        setSubmitting(false)
      }
    }
  }

  return (
    <>
      <div className="bg-aurora" aria-hidden="true">
        <div className="blob blob-1"></div>
        <div className="blob blob-2"></div>
        <div className="blob blob-3"></div>
        <div className="grid-overlay"></div>
        <div className="noise"></div>
      </div>

      <div className="auth-page">

        <div className="glass auth-card reveal">

          <div className="auth-logo">
            V
          </div>

          <h1 className="h3 text-center mb-1">
            Welcome back
          </h1>

          <p className="text-center text-muted-va small mb-4">
            Sign in to your VerdictAI workspace
          </p>

          <form onSubmit={handleSubmit} noValidate>

            {submitError && (
              <div className="alert alert-danger py-2 small" role="alert">
                {submitError}
              </div>
            )}

            {/* Email */}
            <div className="mb-3">

              <label
                className="form-label-premium"
                htmlFor="login-email"
              >
                Email
              </label>

              <input
                className="form-control-premium"
                type="email"
                id="login-email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="you@firm.com"
              />

              {errors.email && (
                <div className="invalid-feedback d-block">
                  {errors.email}
                </div>
              )}

            </div>

            {/* Password */}
            <div className="mb-3">

              <label
                className="form-label-premium"
                htmlFor="login-password"
              >
                Password
              </label>

              <input
                className="form-control-premium"
                type="password"
                id="login-password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="••••••••"
              />

              {errors.password && (
                <div className="invalid-feedback d-block">
                  {errors.password}
                </div>
              )}

            </div>

            {/* Remember + Forgot */}
            <div className="d-flex justify-content-between align-items-center mb-4">

              <label className="small text-muted-va d-flex align-items-center gap-2 mb-0">

                <input
                  type="checkbox"
                  name="remember"
                  checked={formData.remember}
                  onChange={handleChange}
                />

                Remember me

              </label>

              <a
                href="#forgot"
                className="small"
                style={{ color: '#a5b4fc' }}
              >
                Forgot password?
              </a>

            </div>

            <button
              type="submit"
              className="btn-premium w-100"
              disabled={submitting}
            >
              {submitting ? 'Signing in…' : 'Sign In'}
            </button>

          </form>

          <div className="divider-fade"></div>

          <p className="text-center small text-muted-va mb-3">
            Or continue with
          </p>

          <div className="d-flex gap-2 mb-4">

            <button
              type="button"
              className="social-btn"
            >
              <i className="bi bi-google"></i>
              Google
            </button>

            <button
              type="button"
              className="social-btn"
            >
              <i className="bi bi-github"></i>
              GitHub
            </button>

          </div>

          <p className="text-center small text-muted-va mb-0">

            New here?{' '}

            <Link
              to="/register"
              style={{ color: '#a5b4fc' }}
            >
              Create an account
            </Link>

          </p>

          <p className="text-center mt-3 mb-0">

            <Link
              to="/"
              className="small text-muted-va"
            >
              <i className="bi bi-arrow-left"></i>
              {' '}Back to home
            </Link>

          </p>

        </div>

      </div>
    </>
  )
}

export default Login