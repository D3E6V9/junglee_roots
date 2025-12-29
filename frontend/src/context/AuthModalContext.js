import React, { createContext, useState } from 'react';

export const AuthModalContext = createContext();

export const AuthModalProvider = ({ children }) => {
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [pendingAction, setPendingAction] = useState(null); // Callback to execute after login

  return (
    <AuthModalContext.Provider value={{ 
      showAuthModal, 
      setShowAuthModal,
      pendingAction,
      setPendingAction
    }}>
      {children}
    </AuthModalContext.Provider>
  );
};
