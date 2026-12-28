import { useState } from 'react';
import { DEMO_USERS } from './studioOptions.js';

const STORAGE_KEY = 'estate360_m4_persona';

export function usePersona() {
  const [activeUserId, setActiveUserId] = useState(() => {
    try {
      return window.localStorage.getItem(STORAGE_KEY) || DEMO_USERS[0].id;
    } catch {
      return DEMO_USERS[0].id;
    }
  });

  const activeUser =
    DEMO_USERS.find((u) => u.id === activeUserId) || DEMO_USERS[0];

  const switchUser = (userId) => {
    setActiveUserId(userId);
    try {
      window.localStorage.setItem(STORAGE_KEY, userId);
    } catch {
      // ignore storage errors
    }
  };

  return { activeUser, users: DEMO_USERS, switchUser };
}
