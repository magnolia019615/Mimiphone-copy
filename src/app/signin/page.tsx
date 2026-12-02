'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import styles from './signin.module.css'

type LoginResult = {
  success?: boolean
  error?: string
  data?: {
    token?: string
    id?: string
    role?: string
    userBio?: string
  }
}

/**
 * 账号密码登录页（/signin）
 * 登录提交与鉴权沿用原版逻辑：开发环境 mock 管理员 + /api/auth 登录；
 * 校验成功后进入手机主页面 /phone。
 */
export default function SignInPage() {
  const router = useRouter()
  const [account, setAccount] = useState('')
  const [password, setPassword] = useState('')

  const handleLogin = async () => {
    const username = account.trim()
    const pwd = password.trim()

    if (!username) {
      alert('请输入用户名')
      return
    }
    if (!pwd) {
      alert('请输入密码')
      return
    }

    // 开发环境 mock 管理员（与原版登录逻辑一致，生产构建不会生效）
    if (process.env.NODE_ENV !== 'production') {
      const MOCK_ADMINS: Record<string, string> = {
        admin: 'admin123',
        manager_lin: 'admin123',
        cp_official: 'admin123',
      }
      if (MOCK_ADMINS[username.toLowerCase()] === pwd) {
        const mockToken = `mock_admin_${username}_${Date.now()}`
        localStorage.setItem('auth_token', mockToken)
        localStorage.setItem('mock_admin_user', username)
        router.push('/phone')
        return
      }
    }

    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'login', username, password: pwd }),
      })
      const result = (await res.json()) as LoginResult

      if (!result.success) {
        alert(result.error || '登录失败')
        return
      }

      if (result.data?.token) {
        localStorage.setItem('auth_token', result.data.token)
        localStorage.removeItem('mock_admin_user')
      }
      if (result.data?.id) {
        localStorage.setItem('userId', result.data.id)
      }
      if (result.data?.role) {
        localStorage.setItem('role', result.data.role)
      }
      localStorage.setItem('mimi_user_bio', result.data?.userBio || '')

      router.push('/phone')
    } catch {
      alert('网络错误，请重试')
    }
  }

  return (
    <main className={styles.page}>
      {/* 内容列：移动端满宽；电脑端 max-width 460px 居中，两侧自动留白 */}
      <div className={styles.shell}>
        {/* 嫩黄绿色表单卡片：超大顶部圆角 */}
        <section className={styles.card}>
          <h1 className={styles.title}>米米宇宙</h1>
          <p className={styles.subtitle}>独属于甜玉米的宇宙</p>

          <div className={styles.form}>
            <input
              className={styles.input}
              type="text"
              value={account}
              onChange={(event) => setAccount(event.target.value)}
              placeholder="账号："
              aria-label="账号"
              autoComplete="username"
            />
            <input
              className={styles.input}
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="密码："
              aria-label="密码"
              autoComplete="current-password"
            />
          </div>

          {/* 忘记密码 / 注册：保持 a 标签与 href="#" */}
          <div className={styles.links}>
            <a className={styles.link} href="#">
              忘记密码 ▶
            </a>
            <a className={styles.link} href="#">
              注册 ▶
            </a>
          </div>

          {/* 弹性留白：将登录按钮推到卡片底部 */}
          <div className={styles.spacer} />

          <button
            className={styles.loginButton}
            type="button"
            onClick={handleLogin}
          >
            登录
          </button>
        </section>
      </div>
    </main>
  )
}
