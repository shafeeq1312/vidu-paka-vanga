import { BrowserRouter, Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AuthProvider } from './shared/AuthContext';
import { Footer, Header, ProtectedRoute } from './shared/ui';
import LoginPage from './member1/LoginPage';
import RegisterPage from './member1/RegisterPage';
import ProfilePage from './member1/ProfilePage';
import AdminDashboardPage from './member1/AdminDashboardPage';
import HomePage from './member2/HomePage';
import SearchResultsPage from './member2/SearchResultsPage';
import AddEditPropertyPage from './member2/AddEditPropertyPage';
import PropertyDetailsPage from './member2/PropertyDetailsPage';
import MyListingsPage from './member2/MyListingsPage';
import SavedPropertiesPage from './member2/SavedPropertiesPage';
import Member3Module from './components/member3/Member3Module';
import Member4Module from './components/member4/Member4Module';

function AppContent() {
  const { pathname, state } = useLocation();
  const navigate = useNavigate();

  const openMember4Tab = (tab, property) => {
    const selectedProperty = property
      ? {
          id: property.id || property._id,
          name: property.name || property.title,
          location: property.location || property.city || property.district,
          type: property.type || property.propertyType,
          priceLabel: property.priceLabel || property.price,
          ownerId: property.ownerId || 'owner-demo-1',
          image: property.photos?.[0] || property.images?.[0] || property.image || '',
          photos: property.photos || property.images || [],
        }
      : null;

    navigate('/member4', { state: { initialTab: tab, selectedProperty } });
  };

  const moduleLinkClass = ({ isActive }) =>
    `rounded-full px-4 py-2 text-sm font-semibold transition ${
      isActive ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-white/70'
    }`;

  return (
    <div className={`flex min-h-svh flex-col bg-paper text-espresso ${pathname === '/' ? 'home-route' : ''}`}>
      <Header />
      <nav
        className="mx-auto mt-2 flex w-fit max-w-[calc(100%-1.5rem)] items-center gap-1 rounded-full bg-white/55 p-1 shadow-sm"
        aria-label="Estate360 modules"
      >
        <NavLink to="/member3" className={moduleLinkClass}>Location &amp; Market</NavLink>
        <NavLink to="/member4" className={moduleLinkClass}>AI Design &amp; Enquiries</NavLink>
      </nav>
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/properties" element={<SearchResultsPage />} />
          <Route path="/properties/:id" element={<PropertyDetailsPage />} />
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
            path="/member3"
            element={
              <div className="app-shell">
                <main className="page-container">
                  <Member3Module
                    onEnquireProperty={(property) => openMember4Tab('enquiries', property)}
                    onDesignProperty={(property) => openMember4Tab('studio', property)}
                  />
                </main>
              </div>
            }
          />
          <Route
            path="/member4"
            element={
              <Member4Module
                initialTab={state?.initialTab || 'studio'}
                selectedProperty={state?.selectedProperty || null}
              />
            }
          />
          <Route
            path="*"
            element={
              <div className="mx-auto max-w-2xl px-6 py-24">
                <div className="bg-paper-soft p-10">
                  <h2 className="text-3xl font-semibold text-espresso">Page not found</h2>
                  <p className="mt-3 text-base text-walnut">We could not find the page you requested.</p>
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
