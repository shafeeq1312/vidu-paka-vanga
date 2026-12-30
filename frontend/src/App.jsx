import { lazy, Suspense } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './shared/AuthContext';
import { Footer, Header, Loading, ProtectedRoute } from './shared/ui';

// Code-split routes so initial bundle stays small and pages load fast
const HomePage = lazy(() => import('./member2/HomePage'));
const SearchResultsPage = lazy(() => import('./member2/SearchResultsPage'));
const AddEditPropertyPage = lazy(() => import('./member2/AddEditPropertyPage'));
const PropertyDetailsPage = lazy(() => import('./member2/PropertyDetailsPage'));
const MyListingsPage = lazy(() => import('./member2/MyListingsPage'));
const SavedPropertiesPage = lazy(() => import('./member2/SavedPropertiesPage'));

const LoginPage = lazy(() => import('./member1/LoginPage'));
const RegisterPage = lazy(() => import('./member1/RegisterPage'));
const ProfilePage = lazy(() => import('./member1/ProfilePage'));
const AdminDashboardPage = lazy(() => import('./member1/AdminDashboardPage'));

const Member3Module = lazy(() => import('./components/member3/Member3Module.jsx'));
const Member4Module = lazy(() => import('./components/member4/Member4Module.jsx'));

function AppContent() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div className={`bold-canvas flex min-h-svh flex-col bg-paper text-espresso ${pathname === '/' ? 'home-route overflow-x-clip' : ''}`}>
      <Header />
      <main className="flex-1">
        <Suspense fallback={<Loading label="Loading page..." />}>
          <Routes>
          {/* Public marketplace */}
          <Route path="/" element={<HomePage />} />
          <Route path="/properties" element={<SearchResultsPage />} />
          <Route path="/properties/:id" element={<PropertyDetailsPage />} />

          {/* Member 3 & Member 4 */}
          <Route
            path="/explore"
            element={
              <div className="mx-auto max-w-[1280px] px-4 py-8">
                <Member3Module
                  onEnquireProperty={() => navigate('/enquiries')}
                  onDesignProperty={() => navigate('/studio')}
                />
              </div>
            }
          />
          <Route
            path="/studio"
            element={<Member4Module user={user} initialTab="studio" showNavbar={false} />}
          />
          <Route
            path="/designs"
            element={<Member4Module user={user} initialTab="designs" showNavbar={false} />}
          />
          <Route
            path="/enquiries"
            element={<Member4Module user={user} initialTab="enquiries" showNavbar={false} />}
          />

          {/* Member 1 */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={['admin']}>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />

          {/* Member 2: any logged-in user can upload & manage their own houses */}
          <Route
            path="/properties/new"
            element={
              <ProtectedRoute>
                <AddEditPropertyPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/properties/:id/edit"
            element={
              <ProtectedRoute>
                <AddEditPropertyPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-listings"
            element={
              <ProtectedRoute>
                <MyListingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/saved"
            element={
              <ProtectedRoute>
                <SavedPropertiesPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="*"
            element={
              <div className="mx-auto max-w-2xl px-6 py-24">
                <div className="rounded-2xl bg-paper-soft p-10 ring-1 ring-white/10">
                  <h2 className="text-3xl font-semibold text-espresso">Page not found</h2>
                  <p className="mt-3 text-base text-walnut">
                    We could not find the page you requested.
                  </p>
                  <Link
                    to="/"
                    className="glass-btn-accent mt-6 inline-flex h-11 items-center px-5 text-[15px] font-semibold"
                  >
                    Go to home
                  </Link>
                </div>
              </div>
            }
          />
          </Routes>
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </AuthProvider>
  );
}
