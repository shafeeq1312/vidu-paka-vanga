import React, { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bookmark, Mail, Sparkles } from 'lucide-react';
import './member4.css';
import Navbar from './Navbar.jsx';
import Toast from './Toast.jsx';
import DesignStudioPage from './DesignStudioPage.jsx';
import MyDesignsPage from './MyDesignsPage.jsx';
import EnquiriesPage from './EnquiriesPage.jsx';
import { api } from './api.js';
import { usePersona } from './usePersona.js';
import { useToast } from './useToast.js';

export default function Member4Module({
  user,
  initialTab = 'studio',
  showNavbar = false,
  selectedProperty = null,
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const routeProperty = location.state?.property || selectedProperty;

  const [activeTab, setActiveTab] = useState(initialTab);
  const [aiStatus, setAiStatus] = useState({ provider: 'demo', liveAiConfigured: false });
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const { activeUser: devUser, users, switchUser } = usePersona();
  // Properly recognize Member 1 JWT user (uses _id) as well as fallback demo persona
  const activeUser =
    user && (user._id || user.id)
      ? { ...user, id: String(user._id || user.id) }
      : devUser;
  const { toast, showToast, dismissToast } = useToast();

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    api
      .getHealth()
      .then((res) => {
        if (res?.ai) setAiStatus(res.ai);
      })
      .catch(() => {});
  }, []);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await api.getNotifications(activeUser);
      setNotifications(res.data || []);
      setUnreadCount(res.unreadCount || 0);
    } catch {
      // Ignore when backend is unreachable
    }
  }, [activeUser]);

  useEffect(() => {
    if (showNavbar) {
      loadNotifications();
    }
  }, [showNavbar, loadNotifications]);

  const handleMarkRead = async (id) => {
    try {
      await api.markNotificationRead(id, activeUser);
      await loadNotifications();
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead(activeUser);
      await loadNotifications();
    } catch {
      // ignore
    }
  };

  const switchTab = (tab) => {
    setActiveTab(tab);
    if (!showNavbar) {
      const target = tab === 'designs' ? '/designs' : tab === 'enquiries' ? '/enquiries' : '/studio';
      if (location.pathname !== target) navigate(target);
    }
  };

  return (
    <div className="app-shell">
      {showNavbar && (
        <Navbar
          activeTab={activeTab}
          onTabChange={switchTab}
          notifications={notifications}
          unreadCount={unreadCount}
          onMarkRead={handleMarkRead}
          onMarkAllRead={handleMarkAllRead}
        />
      )}

      <main className="page-container">
        {!showNavbar && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap gap-1.5 rounded-full bg-white/10 p-1.5 shadow-lg ring-1 ring-white/20 backdrop-blur-md">
              {[
                { id: 'studio', label: 'AI Design Studio', icon: Sparkles },
                { id: 'designs', label: 'My Saved Designs', icon: Bookmark },
                { id: 'enquiries', label: 'Enquiries & Visits', icon: Mail },
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => switchTab(id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[14px] font-semibold transition cursor-pointer ${
                    activeTab === id
                      ? 'bg-gradient-to-r from-orange-500 to-violet-600 text-white shadow-md'
                      : 'text-slate-200 hover:bg-white/15 hover:text-white'
                  }`}
                >
                  <Icon size={14} /> {label}
                </button>
              ))}
            </div>
            {user?.role && (
              <span className="rounded-full bg-white/10 px-3.5 py-1.5 text-[13px] font-medium text-slate-200 ring-1 ring-white/15">
                Signed in as <strong className="text-white">{activeUser.name}</strong>
              </span>
            )}
          </div>
        )}

        {activeTab === 'studio' && (
          <DesignStudioPage
            activeUser={activeUser}
            aiStatus={aiStatus}
            showToast={showToast}
            selectedProperty={routeProperty}
            onDesignSaved={() => {}}
          />
        )}

        {activeTab === 'designs' && (
          <MyDesignsPage
            activeUser={activeUser}
            showToast={showToast}
            onOpenStudio={() => switchTab('studio')}
          />
        )}

        {activeTab === 'enquiries' && (
          <EnquiriesPage
            activeUser={activeUser}
            users={users}
            onSwitchUser={switchUser}
            showToast={showToast}
            selectedProperty={routeProperty}
            onNotificationsChanged={loadNotifications}
          />
        )}
      </main>

      {showNavbar && (
        <footer className="footer">
          Estate360 AI · Member 4 Module — AI Interior Design &amp; Property Enquiry Management
        </footer>
      )}

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}
