import React from 'react';
import { AuthView } from './AuthView';

export const RegisterPage: React.FC = () => {
  return <AuthView initialMode="register" />;
};

export default RegisterPage;
