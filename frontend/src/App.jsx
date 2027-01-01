import { useState } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthProvider, useAuth } from './shared/AuthContext';
import { ThemeProvider } from './shared/ThemeContext';
import { WeatherProvider } from './shared/WeatherContext';
import WeatherControlPill from './shared/WeatherControlPill';
import NestViewChatbot from './shared/NestViewChatbot';
import { Footer, Header, ProtectedRoute } from './shared/ui';
import AmbientBackdrop from './shared/AmbientBackdrop';

// Member 1: Accounts, Authentication, Profile, Notifications & Admin
import LoginPage from './member1/LoginPage';
import RegisterPage from './member1/RegisterPage';
import ProfilePage from './member1/ProfilePage';
import AdminDashboardPage from './member1/AdminDashboardPage';

// Member 2: Home, Search, Listings, Details, Saved & 3D/360° Capture Spec
import HomePage from './member2/HomePage';
import AddEditPropertyPage from './member2/AddEditPropertyPage';
import PropertyDetailsPage from './member2/PropertyDetailsPage';
import MyListingsPage from './member2/MyListingsPage';
import SavedPropertiesPage from './member2/SavedPropertiesPage';

// Member 3 & 4: Maps, 360°/3D Tours, AI Interior Design Studio & Enquiries
import { Member3Module } from './components/member3';
import { Member4Module } from './components/member4';

function ExploreRoute({ canManageMedia, onEnquireProperty, onDesignProperty }) {
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const initialListingType = searchParams.get('listingType') || 'all';
  const initialPropertyId = searchParams.get('property') || '';
  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8">
      <Member3Module
        initialQuery={initialQuery}
        initialListingType={initialListingType}
        initialPropertyId={initialPropertyId}
        canManageMedia={canManageMedia}
        onEnquireProperty={onEnquireProperty}
        onDesignProperty={onDesignProperty}
      />
    </div>
  );
}

function AppContent() {
  const { pathname, state } = useLocation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [selectedPropertyForM4, setSelectedPropertyForM4] = useState(null);

  const normalizedM4User = user
    ? {
        id: user._id || user.id,
        name: user.name,
        email: user.email,
        phone: user.phone || '',
        role: user.role === 'admin' ? 'owner' : user.role === 'seeker' ? 'buyer' : user.role || 'buyer',
        realRole: user.role || 'seeker',
      }
    : null;

  const activeM4Property = state?.property || selectedPropertyForM4;

  const openMember4WithProperty = (route, property) => {
    if (property) {
      setSelectedPropertyForM4({
        id: property._id || property.id,
        name: property.title || property.name,
        location:
          property.location ||
          [property.area, property.city].filter(Boolean).join(', '),
        type: property.propertyType || property.type || 'Property',
        priceLabel: property.priceLabel || '',
        ownerId: property.ownerId?._id || property.ownerId || 'owner-demo-1',
        photos: property.photos || property.images || [],
        image: (property.photos || property.images || [])[0] || '',
      });
    }
    navigate(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className={`relative flex min-h-svh flex-col text-espresso ${pathname === '/' ? 'home-route' : ''}`}>
      {pathname !== '/' && (
        <AmbientBackdrop enableLive3D={!pathname.startsWith('/properties/')} />
      )}
      <Header />
      <main key={pathname} className={`flex-1 ${pathname !== '/' ? 'animate-page-in' : ''}`}>
        <Routes>
          {/* Public marketplace */}
          <Route path="/" element={<HomePage />} />
          <Route path="/properties" element={<Navigate to="/explore" replace />} />
          <Route path="/design" element={<Navigate to="/studio" replace />} />
          <Route path="/properties/:id" element={<PropertyDetailsPage />} />

          {/* Member 3 & Member 4 */}
          <Route
            path="/explore"
            element={
              <ExploreRoute
                canManageMedia={Boolean(user && (user.role === 'owner' || user.role === 'admin'))}
                onEnquireProperty={(prop) => openMember4WithProperty('/enquiries', prop)}
                onDesignProperty={(prop) => openMember4WithProperty('/studio', prop)}
              />
            }
          />
          <Route
            path="/studio"
            element={
              <ProtectedRoute>
                <Member4Module
                  user={normalizedM4User}
                  initialTab="studio"
                  showNavbar={false}
                  selectedProperty={activeM4Property}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/designs"
            element={
              <ProtectedRoute>
                <Member4Module
                  user={normalizedM4User}
                  initialTab="designs"
                  showNavbar={false}
                  selectedProperty={activeM4Property}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/enquiries"
            element={
              <ProtectedRoute>
                <Member4Module
                  user={normalizedM4User}
                  initialTab="enquiries"
                  showNavbar={false}
                  selectedProperty={activeM4Property}
                  onViewPropertyInExplore={(propId) => {
                    navigate(propId ? `/explore?property=${encodeURIComponent(propId)}` : '/explore');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              </ProtectedRoute>
            }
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

          {/* Member 2: only Owners & Admins can upload & manage listings */}
          <Route
            path="/properties/new"
            element={
              <ProtectedRoute roles={['owner', 'admin']}>
                <AddEditPropertyPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/properties/:id/edit"
            element={
              <ProtectedRoute roles={['owner', 'admin']}>
                <AddEditPropertyPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-listings"
            element={
              <ProtectedRoute roles={['owner', 'admin']}>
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
      <WeatherControlPill />
      <NestViewChatbot />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <WeatherProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppContent />
          </BrowserRouter>
        </AuthProvider>
      </WeatherProvider>
    </ThemeProvider>
  );
}
