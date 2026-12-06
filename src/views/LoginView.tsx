import React from 'react';
import { PublicView } from './PublicView';

interface LoginViewProps {
  isDarkMode?: boolean;
  onToggleDarkMode?: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ isDarkMode, onToggleDarkMode }) => {
  return <PublicView initialTab="inicio" isDarkMode={isDarkMode} onToggleDarkMode={onToggleDarkMode} />;
};
