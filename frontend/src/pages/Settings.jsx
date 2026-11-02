import { useState } from 'react'
import AppLayout from '../components/AppLayout'
import { api, isTokenRemembered, setToken } from '../api'
import { useAuth } from '../context/AuthContext'

function Settings() {
  const { user, updateUser } = useAuth()

  // ---- profile
  const [name, setName] = useState(user?.name || '')
  const [profileMsg, setProfileMsg] = useState(null) // { ok, text }
  const [savingProfile, setSavingProfile] = useState(false)

  const saveProfile = async () => {
    setProfileMsg(null)
    if (!name.trim()) return setProfileMsg({ ok: false, text: 'Name is required.' })
    setSavingProfile(true)
    try {
      const data = await api('/auth/profile', { method: 'PUT', body: { name: name.trim() } })
      updateUser(data.user)
      setProfileMsg({ ok: true, text: 'Profile saved.' })
    } catch (err) {
      setProfileMsg({ ok: false, text: err.message })
    } finally {
      setSavingProfile(false)
    }
  }

  // ---- preferences (saved to the server on every toggle; rolled back if the save fails)
  const [prefError, setPrefError] = useState('')
  const settings = user?.settings || {}

  const handleToggle = async (key) => {
    const previous = settings
    const next = { ...settings, [key]: !settings[key] }
    updateUser({ settings: next })
    setPrefError('')
    try {
      const data = await api('/settings', { method: 'PUT', body: { [key]: next[key] } })
      updateUser({ settings: data.settings })
    } catch (err) {
      updateUser({ settings: previous })
      setPrefError(err.message)
    }
  }

  // ---- password
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' })
  const [pwMsg, setPwMsg] = useState(null)
  const [savingPw, setSavingPw] = useState(false)

  const changePassword = async (event) => {
    event.preventDefault()
    setPwMsg(null)
    if (!pw.current) return setPwMsg({ ok: false, text: 'Enter your current password.' })
    if (pw.next.length < 8) return setPwMsg({ ok: false, text: 'New password must contain at least 8 characters.' })
    if (pw.next !== pw.confirm) return setPwMsg({ ok: false, text: 'Passwords do not match.' })

    setSavingPw(true)
    try {
      const data = await api('/auth/password', {
        method: 'PUT',
        body: { currentPassword: pw.current, newPassword: pw.next },
      })
      // the server invalidates every older token, so switch this device to the fresh one
      setToken(data.token, isTokenRemembered())
      setPw({ current: '', next: '', confirm: '' })
      setPwMsg({ ok: true, text: 'Password changed. Other devices have been signed out.' })
    } catch (err) {
      setPwMsg({ ok: false, text: err.message })
    } finally {
      setSavingPw(false)
    }
  }

  return (
    <AppLayout>
      <div className="mb-4">
        <p className="section-label mb-1">Preferences</p>
        <h1 className="h3 mb-1">Settings</h1>
        <p className="small text-muted-va mb-0">Configure your VerdictAI workspace.</p>
      </div>

      <div className="row g-3">
        {/* Profile */}
        <div className="col-lg-6">
          <div className="glass p-4 h-100">
            <h2 className="h5 mb-4">Profile</h2>

            <div className="mb-3">
              <label className="form-label-premium" htmlFor="settings-name">Full name</label>
              <input
                id="settings-name"
                className="form-control-premium"
                type="text"
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="mb-3">
              <label className="form-label-premium" htmlFor="settings-email">Email</label>
              <input id="settings-email" className="form-control-premium" type="email" value={user?.email || ''} readOnly disabled />
            </div>

            <button type="button" className="btn-premium btn-sm-premium" onClick={saveProfile} disabled={savingProfile}>
              {savingProfile ? 'Saving…' : 'Save profile'}
            </button>
            <Message msg={profileMsg} />
          </div>
        </div>

        {/* Preferences */}
        <div className="col-lg-6">
          <div className="glass p-4 h-100">
            <h2 className="h5 mb-4">AI preferences</h2>

            {prefError && <div className="alert alert-danger py-2 small" role="alert">{prefError}</div>}

            <SettingToggle title="Email notifications" description="Receive important workspace updates." checked={!!settings.emailNotifications} onChange={() => handleToggle('emailNotifications')} />
            <SettingToggle title="Show citations" description="Include page and section references in answers." checked={!!settings.citationMode} onChange={() => handleToggle('citationMode')} />
            <SettingToggle title="Automatic summaries" description="Generate a summary when a document finishes indexing." checked={!!settings.autoSummarize} onChange={() => handleToggle('autoSummarize')} />
            <SettingToggle title="Save chat history" description="Keep your conversations available in History." checked={!!settings.saveHistory} onChange={() => handleToggle('saveHistory')} />
          </div>
        </div>

        {/* Security */}
        <div className="col-12">
          <div className="glass p-4">
            <h2 className="h5 mb-3">Security</h2>

            <form onSubmit={changePassword} className="row g-3" style={{ maxWidth: '40rem' }} noValidate>
              <div className="col-12">
                <label className="form-label-premium" htmlFor="pw-current">Current password</label>
                <input id="pw-current" className="form-control-premium" type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
              </div>
              <div className="col-md-6">
                <label className="form-label-premium" htmlFor="pw-new">New password</label>
                <input id="pw-new" className="form-control-premium" type="password" autoComplete="new-password" placeholder="At least 8 characters" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
              </div>
              <div className="col-md-6">
                <label className="form-label-premium" htmlFor="pw-confirm">Confirm new password</label>
                <input id="pw-confirm" className="form-control-premium" type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
              </div>
              <div className="col-12">
                <button type="submit" className="btn-ghost btn-sm-premium" disabled={savingPw}>
                  {savingPw ? 'Changing…' : 'Change password'}
                </button>
                <Message msg={pwMsg} />
              </div>
            </form>
          </div>
        </div>
      </div>
    </AppLayout>
  )
}

function Message({ msg }) {
  if (!msg) return null
  return (
    <div className={`small mt-3 ${msg.ok ? 'text-success' : 'text-danger'}`} role="status">
      {msg.text}
    </div>
  )
}

function SettingToggle({ title, description, checked, onChange }) {
  return (
    <div className="d-flex justify-content-between align-items-center gap-3 py-3 border-bottom">
      <div>
        <h3 className="h6 mb-1">{title}</h3>
        <p className="small text-muted-va mb-0">{description}</p>
      </div>

      <div className="form-check form-switch">
        <input className="form-check-input" type="checkbox" role="switch" aria-label={title} checked={checked} onChange={onChange} />
      </div>
    </div>
  )
}

export default Settings
