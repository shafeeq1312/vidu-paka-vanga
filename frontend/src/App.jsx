import { BrowserRouter, Link, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './shared/AuthContext';
import { Footer, Header, ProtectedRoute } from './shared/ui';

// Member 1: Accounts, Authentication, Profile, Notifications & Admin
import LoginPage from './member1/LoginPage';
import RegisterPage from './member1/RegisterPage';
import ProfilePage from './member1/ProfilePage';
import AdminDashboardPage from './member1/AdminDashboardPage';

// Member 2: Home, Search, Listings, Details, Saved & 3D/360° Capture Spec
import HomePage from './member2/HomePage';
import SearchResultsPage from './member2/SearchResultsPage';
import AddEditPropertyPage from './member2/AddEditPropertyPage';
import PropertyDetailsPage from './member2/PropertyDetailsPage';
import MyListingsPage from './member2/MyListingsPage';
import SavedPropertiesPage from './member2/SavedPropertiesPage';

// Member 3 & 4: Maps, 360°/3D Tours, AI Interior Design Studio & Enquiries
import { Member3Module } from './components/member3';
import { Member4Module } from './components/member4';

function AppContent() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div className={`flex min-h-svh flex-col bg-paper text-espresso ${pathname === '/' ? 'home-route' : ''}`}>
      <Header />
      <main className="flex-1">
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
            element={<Member4Module user={user} initialTab="studio" showNavbar={true} />}
          />
          <Route
            path="/designs"
            element={<Member4Module user={user} initialTab="designs" showNavbar={true} />}
          />
          <Route
            path="/enquiries"
            element={<Member4Module user={user} initialTab="enquiries" showNavbar={true} />}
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
                <div className="bg-paper-soft p-10">
                  <h2 className="text-3xl font-semibold text-espresso">Page not found</h2>
                  <p className="mt-3 text-base text-walnut">
                    We could not find the page you requested.
                  </p>
                  <Link
                    to="/"
                    className="mt-6 inline-flex h-11 items-center bg-olive px-5 text-[15px] font-medium text-paper"
                  >
                    Go to home
                  </Link>
                </div>
              </div>
            }
          />
        </Routes>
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
