import React, { useState } from 'react';
import { Member4Module } from './components/member4';
import { Member3Module } from './components/member3';

export default function App() {
  const [activeModule, setActiveModule] = useState('member4');
  const [member4Tab, setMember4Tab] = useState('studio');
  const [selectedPropertyForM4, setSelectedPropertyForM4] = useState(null);

  const handleOpenMember4Tab = (tab, property = null) => {
    if (property) {
      setSelectedPropertyForM4({
        id: property.id,
        name: property.name,
        location: property.location,
        type: property.type,
        priceLabel: property.priceLabel,
        ownerId: property.ownerId || 'owner-demo-1',
        image: property.photos?.[0] || '',
        photos: property.photos || [],
      });
    }
    setMember4Tab(tab);
    setActiveModule('member4');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div>
      <div
        style={{
          background: '#1c1917',
          color: '#faf7f2',
          padding: '8px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          fontSize: '0.82rem',
          flexWrap: 'wrap',
        }}
      >
        <span style={{ opacity: 0.78 }}>Estate360 Module Switcher:</span>
        <button
          type="button"
          onClick={() => setActiveModule('member4')}
          style={{
            border: 'none',
            borderRadius: 999,
            padding: '5px 14px',
            fontWeight: 600,
            cursor: 'pointer',
            background: activeModule === 'member4' ? '#9c7a54' : 'rgba(255,255,255,0.12)',
            color: '#fff',
          }}
        >
          Member 4 · AI Design &amp; Enquiries
        </button>
        <button
          type="button"
          onClick={() => setActiveModule('member3')}
          style={{
            border: 'none',
            borderRadius: 999,
            padding: '5px 14px',
            fontWeight: 600,
            cursor: 'pointer',
            background: activeModule === 'member3' ? '#9c7a54' : 'rgba(255,255,255,0.12)',
            color: '#fff',
          }}
        >
          Member 3 · Location &amp; Map Search
        </button>
      </div>

      {activeModule === 'member4' ? (
        <Member4Module
          key={`${member4Tab}-${selectedPropertyForM4?.id || 'default'}`}
          initialTab={member4Tab}
          selectedProperty={selectedPropertyForM4}
        />
      ) : (
        <div className="app-shell">
          <main className="page-container">
            <Member3Module
              onEnquireProperty={(prop) => handleOpenMember4Tab('enquiries', prop)}
              onDesignProperty={(prop) => handleOpenMember4Tab('studio', prop)}
            />
          </main>
        </div>
      )}
    </div>
  );
}
