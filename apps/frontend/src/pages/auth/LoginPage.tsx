import React from 'react';
import { AuthView } from './AuthView';

export const LoginPage: React.FC = () => {
  return <AuthView initialMode="login" />;
};

export default LoginPage;
