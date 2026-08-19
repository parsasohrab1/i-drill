import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from './utils/queryClient'
import { I18nProvider } from './i18n'
import { AuthProvider } from './context/AuthContext'
import NewLayout from './components/Layout/NewLayout'
import { ToastContainer } from './components/UI/Toast'
import AdminDashboard from './pages/AdminDashboard/AdminDashboard'
import EngineerDashboard from './pages/EngineerDashboard/EngineerDashboard'
import RealTimeMonitoring from './pages/RealTimeMonitoring/RealTimeMonitoring'
import GaugePage from './pages/Gauge/GaugePage'
import SensorPage from './pages/Sensor/SensorPage'
import ControlPage from './pages/Control/ControlPage'
import RPMPage from './pages/RPM/RPMPage'
import HistoricalData from './pages/HistoricalData/HistoricalData'
import Predictions from './pages/Predictions/Predictions'
import Maintenance from './pages/Maintenance/Maintenance'
import Reporting from './pages/Reporting/Reporting'
import Checklist from './pages/Checklist/Checklist'
import AlarmSystems from './pages/Alarms/AlarmSystems'
import Login from './pages/Login/Login'
import PDM from './pages/PDM/PDM'
import LWDMWD from './pages/LWDMWD/LWDMWD'
import EquipmentMonitoring from './pages/EquipmentMonitoring/EquipmentMonitoring'
import ScadaRawData from './pages/ScadaRawData/ScadaRawData'
import UserGuide from './pages/UserGuide/UserGuide'
import ComingSoon from './pages/ComingSoon/ComingSoon'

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
                      <Route path="/" element={<RealTimeMonitoring />} />
                      <Route path="/dashboard" element={<AdminDashboard />} />
                      <Route path="/admin" element={<AdminDashboard />} />
                      <Route path="/engineer" element={<EngineerDashboard />} />
                      <Route path="/realtime" element={<RealTimeMonitoring />} />
                      <Route path="/display/gauge" element={<GaugePage />} />
                      <Route path="/display/sensor" element={<SensorPage />} />
                      <Route path="/display/control" element={<ControlPage />} />
                      <Route path="/display/rpm" element={<RPMPage />} />
                      <Route path="/historical" element={<HistoricalData />} />
                      <Route path="/predictions" element={<Predictions />} />
                      <Route path="/maintenance" element={<Maintenance />} />
                      <Route path="/checklist" element={<Checklist />} />
                      <Route path="/alarms" element={<AlarmSystems />} />
                      <Route path="/reporting" element={<Reporting />} />
                      <Route path="/pdm" element={<PDM />} />
                      <Route path="/lwd-mwd" element={<LWDMWD />} />
                      <Route path="/equipment" element={<EquipmentMonitoring />} />
                      <Route path="/scada-data" element={<ScadaRawData />} />
                      <Route path="/user-guide" element={<UserGuide />} />
                      <Route path="/graph-analysis" element={<ComingSoon title="Graph Analysis" />} />
                      <Route path="/3d-analysis" element={<ComingSoon title="3D Analysis" />} />
                      <Route path="/connection" element={<ComingSoon title="Connection" />} />
                      <Route path="/data-loggers" element={<ComingSoon title="Data Loggers" />} />
                      <Route path="/databases" element={<ComingSoon title="Databases" />} />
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

