import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function Register() {
  const navigate = useNavigate()
  const { register } = useAuth()

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirm: '',
  })

  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitError('')

    const newErrors = {}

    if (!formData.name.trim()) {
      newErrors.name = 'Full name is required.'
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required.'
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email.'
    }

    if (!formData.password) {
      newErrors.password = 'Password is required.'
    } else if (formData.password.length < 8) {
      newErrors.password = 'Password must contain at least 8 characters.'
    } else if (new TextEncoder().encode(formData.password).length > 72) {
      newErrors.password = 'Password must be at most 72 characters.'
    }

    if (!formData.confirm) {
      newErrors.confirm = 'Please confirm your password.'
    } else if (formData.password !== formData.confirm) {
      newErrors.confirm = 'Passwords do not match.'
    }

    setErrors(newErrors)

    if (Object.keys(newErrors).length === 0) {
      setSubmitting(true)
      try {
        await register({
          name: formData.name.trim(),
          email: formData.email.trim(),
          password: formData.password,
        })
        navigate('/dashboard', { replace: true })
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
            Create your account
          </h1>

          <p className="text-center text-muted-va small mb-4">
            Start analyzing legal documents in minutes
          </p>

          <form onSubmit={handleSubmit} noValidate>

            {submitError && (
              <div className="alert alert-danger py-2 small" role="alert">
                {submitError}
              </div>
            )}

            {/* Name */}
            <div className="mb-3">

              <label
                className="form-label-premium"
                htmlFor="register-name"
              >
                Full name
              </label>

              <input
                className="form-control-premium"
                type="text"
                id="register-name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Aditya Sharma"
              />

              {errors.name && (
                <div className="invalid-feedback d-block">
                  {errors.name}
                </div>
              )}

            </div>

            {/* Email */}
            <div className="mb-3">

              <label
                className="form-label-premium"
                htmlFor="register-email"
              >
                Email
              </label>

              <input
                className="form-control-premium"
                type="email"
                id="register-email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="you@university.edu"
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
                htmlFor="register-password"
              >
                Password
              </label>

              <input
                className="form-control-premium"
                type="password"
                id="register-password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="At least 8 characters"
              />

              {errors.password && (
                <div className="invalid-feedback d-block">
                  {errors.password}
                </div>
              )}

            </div>

            {/* Confirm password */}
            <div className="mb-4">

              <label
                className="form-label-premium"
                htmlFor="register-confirm"
              >
                Confirm password
              </label>

              <input
                className="form-control-premium"
                type="password"
                id="register-confirm"
                name="confirm"
                value={formData.confirm}
                onChange={handleChange}
                placeholder="Repeat password"
              />

              {errors.confirm && (
                <div className="invalid-feedback d-block">
                  {errors.confirm}
                </div>
              )}

            </div>

            <button
              type="submit"
              className="btn-premium w-100"
              disabled={submitting}
            >
              {submitting ? 'Creating account…' : 'Create Account'}
            </button>

          </form>

          <div className="divider-fade"></div>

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

            Already have an account?{' '}

            <Link
              to="/login"
              style={{ color: '#a5b4fc' }}
            >
              Sign in
            </Link>

          </p>

        </div>

      </div>
    </>
  )
}

export default Register