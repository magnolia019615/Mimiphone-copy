'use client';

import { useRouter } from 'next/navigation';
import AuthScreen, { type AuthSuccess } from '@/components/AuthScreen';

export default function LoginPage() {
  const router = useRouter();

  const handleSuccess = (result: AuthSuccess) => {
    localStorage.setItem('auth_token', result.token);
    localStorage.setItem('mimi_user_bio', result.userBio || '');
    localStorage.removeItem('mock_admin_user');
    if (result.isDefaultPassword) {
      sessionStorage.setItem('mimi_default_password_tip', 'true');
    } else {
      sessionStorage.removeItem('mimi_default_password_tip');
    }

    if (result.isMock) {
      localStorage.setItem('mock_admin_user', result.username);
    }
    if (result.id) {
      localStorage.setItem('userId', result.id);
    }
    if (result.role) {
      localStorage.setItem('role', result.role);
    }

    router.replace('/phone');
  };

  return <AuthScreen onSuccess={handleSuccess} />;
}
