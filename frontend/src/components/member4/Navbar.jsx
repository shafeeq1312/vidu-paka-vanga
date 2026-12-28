import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Bookmark,
  CheckCheck,
  MessageSquare,
  Sparkles,
} from 'lucide-react';

function formatRelativeTime(dateString) {
  const date = new Date(dateString);
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function Navbar({
  activeTab,
  onTabChange,
  notifications,
  unreadCount,
  onMarkRead,
  onMarkAllRead,
}) {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const navItems = [
    { id: 'studio', label: 'Design Studio', icon: Sparkles },
    { id: 'designs', label: 'My Designs', icon: Bookmark },
    { id: 'enquiries', label: 'Enquiries', icon: MessageSquare },
  ];

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <button
          type="button"
          className="brand-button"
          onClick={() => onTabChange('studio')}
          aria-label="Go to Design Studio"
        >
          <span className="brand-mark">
            <Sparkles size={18} />
          </span>
          <span className="brand-text">
            <span className="brand-name">ESTATE360</span>
            <span className="brand-sub">Interior &amp; Enquiries</span>
          </span>
        </button>

        <nav className="nav-links" aria-label="Primary navigation">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`nav-pill ${activeTab === id ? 'active' : ''}`}
              onClick={() => onTabChange(id)}
            >
              <Icon size={16} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="nav-actions" ref={dropdownRef}>
          <button
            type="button"
            className="icon-btn"
            aria-label="Notifications"
            onClick={() => setOpen((prev) => !prev)}
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span className="notif-badge">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {open && (
            <div className="notif-dropdown" role="menu">
              <div className="notif-header">
                <h4>Notifications</h4>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    className="btn btn-soft btn-sm"
                    onClick={onMarkAllRead}
                  >
                    <CheckCheck size={14} />
                    Mark all read
                  </button>
                )}
              </div>

              <div className="notif-list">
                {notifications.length === 0 ? (
                  <div className="notif-empty">
                    No notifications yet. Enquiries and visit updates will appear here.
                  </div>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n._id}
                      type="button"
                      className={`notif-item ${!n.isRead ? 'unread' : ''}`}
                      onClick={() => {
                        if (!n.isRead) onMarkRead(n._id);
                        setOpen(false);
                        onTabChange('enquiries');
                      }}
                    >
                      <span
                        className={`notif-dot ${n.isRead ? 'read' : ''}`}
                        aria-hidden="true"
                      />
                      <div>
                        <div className="notif-title">{n.title}</div>
                        <div className="notif-body">{n.message}</div>
                        <div className="notif-time">
                          {formatRelativeTime(n.createdAt)}
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <nav className="mobile-nav-row" aria-label="Mobile navigation">
        {navItems.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            className={`nav-pill ${activeTab === id ? 'active' : ''}`}
            onClick={() => onTabChange(id)}
          >
            <Icon size={15} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </header>
  );
}
