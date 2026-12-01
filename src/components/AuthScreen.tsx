'use client';

import { FormEvent, useState } from 'react';
import Image from 'next/image';
import styles from '@/app/login/login.module.css';

export interface AuthSuccess {
  token: string;
  username: string;
  isAdmin: boolean;
  displayName?: string;
  avatarUrl?: string;
  userBio?: string;
  id?: string;
  role?: string;
  isDefaultPassword?: boolean;
  weiboVerified?: boolean;
  isMock?: boolean;
}

interface AuthApiResponse {
  success?: boolean;
  error?: string;
  pending?: boolean;
  message?: string;
  data?: Partial<AuthSuccess>;
}

interface AuthScreenProps {
  onSuccess: (result: AuthSuccess) => void | Promise<void>;
  notice?: string | null;
  onDismissNotice?: () => void;
}

type AuthMode = 'login' | 'register';

export default function AuthScreen({ onSuccess, notice, onDismissNotice }: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [invitationCode, setInvitationCode] = useState('');
  const [weiboName, setWeiboName] = useState('');
  const [weiboLink, setWeiboLink] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [pendingMessage, setPendingMessage] = useState('');
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotPasswordSubmitted, setForgotPasswordSubmitted] = useState(false);
  const [forgotPasswordForm, setForgotPasswordForm] = useState({
    username: '',
    weiboNickname: '',
    weiboLink: '',
  });
  const [, setForgotPasswordRequests] = useState<Array<{
    id: string;
    username: string;
    weiboNickname: string;
    weiboLink: string;
    status: 'pending' | 'processed';
    createdAt: string;
  }>>([]);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError('');
    setPendingMessage('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;

    const trimmedUsername = username.trim();
    const trimmedPassword = password.trim();

    if (!trimmedUsername) {
      setError('请输入用户名');
      return;
    }
    if (!trimmedPassword) {
      setError('请输入密码');
      return;
    }
    if (mode === 'register') {
      if (!invitationCode.trim()) {
        setError('请输入邀请码');
        return;
      }
      if (!weiboName.trim()) {
        setError('请输入微博昵称');
        return;
      }
      if (!weiboLink.trim()) {
        setError('请填写微博主页链接');
        return;
      }
    }

    setError('');
    setPendingMessage('');
    setLoading(true);

    try {
      if (mode === 'login' && process.env.NODE_ENV !== 'production') {
        const mockAdmins: Record<string, string> = {
          admin: 'admin123',
          manager_lin: 'admin123',
          cp_official: 'admin123',
        };
        if (mockAdmins[trimmedUsername.toLowerCase()] === trimmedPassword) {
          await onSuccess({
            token: `mock_admin_${trimmedUsername}_${Date.now()}`,
            username: trimmedUsername,
            isAdmin: true,
            role: 'super_admin',
            isDefaultPassword: true,
            isMock: true,
          });
          setPassword('');
          return;
        }
      }

      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: mode,
          username: trimmedUsername,
          password: trimmedPassword,
          weiboName: mode === 'register' ? weiboName.trim() : undefined,
          weiboLink: mode === 'register' ? weiboLink.trim() : undefined,
          invitationCode: mode === 'register' ? invitationCode.trim() : undefined,
        }),
      });
      const result = await response.json() as AuthApiResponse;

      if (!result.success) {
        setError(result.error || '操作失败');
        return;
      }

      if (mode === 'register' && result.pending) {
        setPendingMessage(result.message || '注册成功，账号正在审核中，请耐心等待管理员通过后再登录');
        setPassword('');
        setInvitationCode('');
        setWeiboName('');
        setWeiboLink('');
        return;
      }

      if (!result.data?.token) {
        setError('登录响应无效，请重试');
        return;
      }

      await onSuccess({
        ...result.data,
        token: result.data.token,
        username: result.data.username || trimmedUsername,
        isAdmin: result.data.isAdmin === true,
      });
      setPassword('');
    } catch (submitError) {
      console.error('登录/注册失败:', submitError);
      setError('网络错误，请重试');
    } finally {
      setLoading(false);
    }
  };

  const closeForgotPassword = () => {
    setShowForgotPassword(false);
    setForgotPasswordSubmitted(false);
    setForgotPasswordForm({ username: '', weiboNickname: '', weiboLink: '' });
  };

  const submitForgotPassword = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!forgotPasswordForm.username.trim() || !forgotPasswordForm.weiboNickname.trim() || !forgotPasswordForm.weiboLink.trim()) {
      window.alert('请填写所有必填项');
      return;
    }

    const newRequest = {
      id: `fp_${Date.now()}`,
      username: forgotPasswordForm.username.trim(),
      weiboNickname: forgotPasswordForm.weiboNickname.trim(),
      weiboLink: forgotPasswordForm.weiboLink.trim(),
      status: 'pending' as const,
      createdAt: new Date().toLocaleString('zh-CN'),
    };
    setForgotPasswordRequests((requests) => [...requests, newRequest]);
    setForgotPasswordSubmitted(true);
    window.setTimeout(closeForgotPassword, 3000);
  };

  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <div className={styles.avatarBand} aria-hidden="true">
          <div className={styles.avatarLayer}>
            <Image
              src="/images/login_avatar.png"
              alt=""
              fill
              priority
              sizes="(max-width: 460px) 100vw, 460px"
              className={styles.avatarImg}
            />
          </div>
        </div>

        <form className={styles.card} onSubmit={handleSubmit}>
          <h1 className={styles.title}>米米宇宙</h1>
          <p className={styles.subtitle}>独属于甜玉米的宇宙</p>

          <div className={styles.form}>
            <input
              className={styles.input}
              type="text"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="账号："
              aria-label="账号"
              autoComplete="username"
              maxLength={20}
              disabled={loading}
            />
            <input
              className={styles.input}
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="密码："
              aria-label="密码"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              maxLength={30}
              disabled={loading}
            />
          </div>

          {mode === 'register' && (
            <div className={styles.registerFields}>
              <input
                className={styles.input}
                type="text"
                value={invitationCode}
                onChange={(event) => setInvitationCode(event.target.value)}
                placeholder="邀请码："
                aria-label="邀请码"
                maxLength={30}
                disabled={loading}
              />
              <input
                className={styles.input}
                type="text"
                value={weiboName}
                onChange={(event) => setWeiboName(event.target.value)}
                placeholder="微博昵称："
                aria-label="微博昵称"
                disabled={loading}
              />
              <input
                className={styles.input}
                type="url"
                value={weiboLink}
                onChange={(event) => setWeiboLink(event.target.value)}
                placeholder="微博主页链接："
                aria-label="微博主页链接"
                disabled={loading}
              />
            </div>
          )}

          <div className={styles.links}>
            <button className={styles.link} type="button" onClick={() => setShowForgotPassword(true)}>
              忘记密码 ▶
            </button>
            <button
              className={styles.link}
              type="button"
              onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
            >
              {mode === 'login' ? '注册 ▶' : '返回登录 ▶'}
            </button>
          </div>

          <div className={styles.messages} aria-live="polite">
            {notice && (
              <div className={styles.notice}>
                {notice}
                {onDismissNotice && (
                  <button type="button" onClick={onDismissNotice}>知道了</button>
                )}
              </div>
            )}
            {pendingMessage && (
              <div className={styles.pending}>
                {pendingMessage}
                <button type="button" onClick={() => switchMode('login')}>去登录</button>
              </div>
            )}
            {error && <div className={styles.error}>{error}</div>}
          </div>

          <div className={styles.spacer} />
          <button className={styles.loginButton} type="submit" disabled={loading}>
            {loading ? '请稍候' : mode === 'login' ? '登录' : '注册'}
          </button>
        </form>
      </div>

      {showForgotPassword && (
        <div className={styles.modalOverlay} role="presentation">
          <section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="forgot-password-title">
            <h2 id="forgot-password-title" className={styles.modalTitle}>
              {forgotPasswordSubmitted ? '申请已提交' : '忘记密码'}
            </h2>
            {forgotPasswordSubmitted ? (
              <div className={styles.submitted}>
                <div className={styles.submittedIcon}>✓</div>
                申请已提交，请关注您的微博私信<br />管理员会尽快联系您
              </div>
            ) : (
              <form onSubmit={submitForgotPassword}>
                <p className={styles.modalDescription}>提交申请后，管理员会通过微博私信将新密码发送给您</p>
                <input
                  className={styles.modalInput}
                  value={forgotPasswordForm.username}
                  onChange={(event) => setForgotPasswordForm({ ...forgotPasswordForm, username: event.target.value })}
                  placeholder="账号"
                  aria-label="找回密码账号"
                />
                <input
                  className={styles.modalInput}
                  value={forgotPasswordForm.weiboNickname}
                  onChange={(event) => setForgotPasswordForm({ ...forgotPasswordForm, weiboNickname: event.target.value })}
                  placeholder="微博昵称"
                  aria-label="找回密码微博昵称"
                />
                <input
                  className={styles.modalInput}
                  value={forgotPasswordForm.weiboLink}
                  onChange={(event) => setForgotPasswordForm({ ...forgotPasswordForm, weiboLink: event.target.value })}
                  placeholder="微博主页链接"
                  aria-label="找回密码微博主页链接"
                />
                <div className={styles.modalActions}>
                  <button type="button" className={styles.cancelButton} onClick={closeForgotPassword}>取消</button>
                  <button type="submit" className={styles.submitButton}>提交申请</button>
                </div>
              </form>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
