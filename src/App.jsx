import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

import { AuthProvider } from './context/AuthContext'
import ProtectedRoute, { GuestRoute } from './components/ProtectedRoute'
import Navbar from './components/Navbar'

import Home from './pages/Home'
import About from './pages/About'
import Pricing from './pages/Pricing'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Documents from './pages/Document'
import History from './pages/History'
import Upload from './pages/Upload'
import Settings from './pages/Settings'
import Workspace from './pages/Workspace'

function PublicLayout({ children }) {
  return (
    <>
      <Navbar />
      {children}
    </>
  )
}

const Private = ({ children }) => <ProtectedRoute>{children}</ProtectedRoute>

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public pages */}
          <Route path="/" element={<PublicLayout><Home /></PublicLayout>} />
          <Route path="/about" element={<PublicLayout><About /></PublicLayout>} />
          <Route path="/pricing" element={<PublicLayout><Pricing /></PublicLayout>} />
          <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
          <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />

          {/* Application pages: login required */}
          <Route path="/dashboard" element={<Private><Dashboard /></Private>} />
          <Route path="/workspace" element={<Private><Workspace /></Private>} />
          <Route path="/workspace/:id" element={<Private><Workspace /></Private>} />
          <Route path="/upload" element={<Private><Upload /></Private>} />
          <Route path="/documents" element={<Private><Documents /></Private>} />
          <Route path="/history" element={<Private><History /></Private>} />
          <Route path="/settings" element={<Private><Settings /></Private>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
