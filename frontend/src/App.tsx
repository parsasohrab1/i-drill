import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from './utils/queryClient'
import { I18nProvider } from './i18n'
import { AuthProvider } from './context/AuthContext'
import NewLayout from './components/Layout/NewLayout'
import { ToastContainer } from './components/UI/Toast'
import AdminDashboard from './pages/AdminDashboard/AdminDashboard'
import Login from './pages/Login/Login'

function App() {
  return (
    <I18nProvider>
      <QueryClientProvider client={queryClient}>
        <Router
          future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true,
          }}
        >
          <AuthProvider>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route
                path="/*"
                element={
                  <NewLayout>
                    <Routes>
                      <Route path="/" element={<AdminDashboard />} />
                      <Route path="/admin" element={<AdminDashboard />} />
                      <Route path="/dashboard" element={<AdminDashboard />} />
                      <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                  </NewLayout>
                }
              />
            </Routes>
            <ToastContainer />
          </AuthProvider>
        </Router>
      </QueryClientProvider>
    </I18nProvider>
  )
}

export default App

