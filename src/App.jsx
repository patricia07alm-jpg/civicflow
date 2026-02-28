import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Home from './pages/Home/Home.jsx'
import Register from './pages/Auth/Register.jsx'
import Login from './pages/Auth/Login.jsx'
import ComplaintForm from './pages/Complaint/ComplaintForm.jsx'
import AIAutoCategorisation from './pages/Complaint/AIAutoCategorisation.jsx'
import CitizenDashboard from './pages/Dashboard/CitizenDashboard.jsx'
import AuthorityDashboard from './pages/Dashboard/AuthorityDashboard.jsx'
import WaterDepartment from './pages/Department/WaterDepartment.jsx'
import ElectricityDepartment from './pages/Department/ElectricityDepartment.jsx'
import RoadsDepartment from './pages/Department/RoadsDepartment.jsx'
import PublicServicesDepartment from './pages/Department/PublicServicesDepartment.jsx'
import ProtectedRoute from './routes/ProtectedRoute.jsx'
import './App.css'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="/complaint/new" element={<ComplaintForm />} />
        <Route path="/ai-auto-categorisation" element={<AIAutoCategorisation />} />
        <Route path="/dashboard/citizen" element={
          <ProtectedRoute allowedRoles={['Citizen', 'Authority', 'Admin']}>
            <CitizenDashboard />
          </ProtectedRoute>
        } />
        <Route path="/dashboard/authority" element={
          <ProtectedRoute allowedRoles={['Authority']}>
            <AuthorityDashboard />
          </ProtectedRoute>
        } />
        <Route path="/department/water-supply" element={<WaterDepartment />} />
        <Route path="/department/electricity" element={<ElectricityDepartment />} />
        <Route path="/department/roads" element={<RoadsDepartment />} />
        <Route path="/department/public-services" element={<PublicServicesDepartment />} />
        <Route path="*" element={
          <div style={{ padding: '4rem', textAlign: 'center' }}>
            <h2>404 — Page Not Found</h2>
            <a href="/" style={{ color: 'var(--primary)', marginTop: '1rem', display: 'inline-block' }}>← Go Home</a>
          </div>
        } />
      </Routes>
    </BrowserRouter>
  )
}

export default App
