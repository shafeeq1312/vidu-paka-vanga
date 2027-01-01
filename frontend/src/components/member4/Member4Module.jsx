import React, { useCallback, useEffect, useState } from 'react';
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
  showNavbar = true,
  selectedProperty = null,
  onViewPropertyInExplore,
}) {
  const [activeTab, setActiveTab] = useState(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);
  const [aiStatus, setAiStatus] = useState({ provider: 'demo', liveAiConfigured: false });
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const { activeUser: devUser, users, switchUser } = usePersona();
  const activeUser = user && user.id ? user : devUser;
  const { toast, showToast, dismissToast } = useToast();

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
    loadNotifications();
  }, [loadNotifications]);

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

  return (
    <div className="app-shell">
      {showNavbar ? (
        <Navbar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          notifications={notifications}
          unreadCount={unreadCount}
          onMarkRead={handleMarkRead}
          onMarkAllRead={handleMarkAllRead}
        />
      ) : activeTab !== 'enquiries' ? (
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            padding: '22px 20px 0',
          }}
        >
          <div
            className="glass-bar m4-subtab-bar"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: 6,
              borderRadius: 9999,
              flexWrap: 'wrap',
              justifyContent: 'center',
            }}
          >
            {[
              { id: 'studio', label: 'AI Design Studio' },
              { id: 'designs', label: 'My Saved Designs' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`m4-subtab ${activeTab === tab.id ? 'active' : ''}`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <main className="page-container">
        {activeTab === 'studio' && (
          <DesignStudioPage
            activeUser={activeUser}
            aiStatus={aiStatus}
            showToast={showToast}
            selectedProperty={selectedProperty}
            onDesignSaved={() => {}}
          />
        )}

        {activeTab === 'designs' && (
          <MyDesignsPage
            activeUser={activeUser}
            showToast={showToast}
            onOpenStudio={() => setActiveTab('studio')}
          />
        )}

        {activeTab === 'enquiries' && (
          <EnquiriesPage
            activeUser={activeUser}
            users={users}
            onSwitchUser={switchUser}
            showToast={showToast}
            selectedProperty={selectedProperty}
            onViewPropertyInExplore={onViewPropertyInExplore}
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
