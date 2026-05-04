import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import CompanyDashboard from './pages/CompanyDashboard';
import CandidateDashboard from './pages/CandidateDashboard';
import PostJobPage from './pages/PostJobPage';
import EditJobPage from './pages/EditJobPage';
import JobDetailPage from './pages/JobDetailPage';
import ViewCandidatesPage from './pages/ViewCandidatesPage';
import MyApplicationsPage from './pages/MyApplicationsPage';
import SavedJobsPage from './pages/SavedJobsPage';
import ReferralDashboardPage from './pages/ReferralDashboardPage';
import ProfilePage from './pages/ProfilePage';
import CandidateProfilePage from './pages/CandidateProfilePage';
import CoursesPage from './pages/CoursesPage';
import CourseDetailPage from './pages/CourseDetailPage';
import PostCoursePage from './pages/PostCoursePage';
import ManageCoursesPage from './pages/ManageCoursesPage';
import FreelancersPage from './pages/FreelancersPage';
import MessagesPage from './pages/MessagesPage';
import AdminDashboard from './pages/AdminDashboard';
import Navbar from './components/layout/Navbar';
import ProtectedRoute from './components/layout/ProtectedRoute';
import { ErrorBoundary } from './components/layout/ErrorBoundary';
import { AnimatedBackground } from './components/layout/AnimatedBackground';
import { useAuth, AuthProvider } from './hooks/useAuth';
import { ThemeProvider } from 'next-themes';
import { Toaster } from 'sonner';

// Dashboard redirector based on role
const Dashboard = () => {
  const { user } = useAuth();
  if (user?.role === 'admin')    return <Navigate to="/dashboard/admin" />;
  if (user?.role === 'employer') return <Navigate to="/dashboard/company" />;
  if (user?.role === 'worker')   return <Navigate to="/dashboard/candidate" />;
  return <Navigate to="/" />;
};

function AppContent() {
  const { loading } = useAuth();

  if (loading) {
    return (
      <div className="h-screen w-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-primary" />
      </div>
    );
  }

  return (
    <>
      <AnimatedBackground />
      <Navbar />
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<AuthPage />} />
        <Route path="/register/freelancer" element={<AuthPage />} />
        <Route path="/register/candidate" element={<AuthPage />} />
        <Route path="/register/company" element={<AuthPage />} />
        <Route path="/jobs" element={<CandidateDashboard />} />
        <Route path="/jobs/:id" element={<JobDetailPage />} />
        <Route path="/courses" element={<CoursesPage />} />
        <Route path="/courses/:id" element={<CourseDetailPage />} />
        <Route path="/freelancers" element={<FreelancersPage />} />

        {/* Authenticated routes */}
        <Route path="/messages" element={
          <ProtectedRoute><MessagesPage /></ProtectedRoute>
        } />
        <Route path="/dashboard" element={
          <ProtectedRoute><Dashboard /></ProtectedRoute>
        } />
        <Route path="/profile" element={
          <ProtectedRoute><ProfilePage /></ProtectedRoute>
        } />
        <Route path="/candidate/:userId/profile" element={
          <ProtectedRoute><CandidateProfilePage /></ProtectedRoute>
        } />

        {/* Employer (Company) routes */}
        <Route path="/dashboard/company" element={
          <ProtectedRoute requiredRole="employer"><CompanyDashboard /></ProtectedRoute>
        } />
        <Route path="/dashboard/company/post" element={
          <ProtectedRoute requiredRole="employer"><PostJobPage /></ProtectedRoute>
        } />
        <Route path="/dashboard/company/job/:id" element={
          <ProtectedRoute requiredRole="employer"><ViewCandidatesPage /></ProtectedRoute>
        } />
        <Route path="/dashboard/company/job/:id/edit" element={
          <ProtectedRoute requiredRole="employer"><EditJobPage /></ProtectedRoute>
        } />
        <Route path="/dashboard/company/courses" element={
          <ProtectedRoute requiredRole="employer"><ManageCoursesPage /></ProtectedRoute>
        } />
        <Route path="/dashboard/company/courses/post" element={
          <ProtectedRoute requiredRole="employer"><PostCoursePage /></ProtectedRoute>
        } />

        {/* Worker (Candidate) routes */}
        <Route path="/dashboard/candidate" element={
          <ProtectedRoute requiredRole="worker"><CandidateDashboard /></ProtectedRoute>
        } />
        <Route path="/dashboard/candidate/applications" element={
          <ProtectedRoute requiredRole="worker"><MyApplicationsPage /></ProtectedRoute>
        } />
        <Route path="/dashboard/candidate/saved" element={
          <ProtectedRoute requiredRole="worker"><SavedJobsPage /></ProtectedRoute>
        } />
        <Route path="/dashboard/candidate/referrals" element={
          <ProtectedRoute requiredRole="worker"><ReferralDashboardPage /></ProtectedRoute>
        } />
        <Route path="/dashboard/candidate/profile" element={
          <ProtectedRoute requiredRole="worker"><CandidateProfilePage /></ProtectedRoute>
        } />
        <Route path="/dashboard/candidate/courses" element={
          <ProtectedRoute requiredRole="worker"><CoursesPage /></ProtectedRoute>
        } />

        {/* Admin routes */}
        <Route path="/dashboard/admin" element={
          <ProtectedRoute requiredRole="admin"><AdminDashboard /></ProtectedRoute>
        } />

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
      <Toaster position="top-center" />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
        <Router>
          <AuthProvider>
            <AppContent />
          </AuthProvider>
        </Router>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
