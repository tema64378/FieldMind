import React, { useEffect, useMemo, useState } from 'react';
import { isApiAvailable, registerUser, loginUser, logoutUser } from '../apiClient';
import { isClientRole } from '../utils/roles';

const DEFAULT_USERS = [
  { id: 1, name: 'Администратор', email: 'admin@sportcomplex.com', phone: '+7 (495) 123-45-67', role: 'Администратор', password: 'admin123' },
  { id: 2, name: 'Тренер Мария', email: 'coach.maria@sportcomplex.com', phone: '+7 (910) 555-22-11', role: 'Тренер', password: 'coach123' },
];

function loadUsers() {
  try {
    const raw = localStorage.getItem('auth_users');
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return DEFAULT_USERS;
}

function saveUsers(users) {
  try { localStorage.setItem('auth_users', JSON.stringify(users)); } catch (e) {}
}

function loadSession() {
  try {
    const raw = localStorage.getItem('auth_session');
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return null;
}

function saveSession(user) {
  try { localStorage.setItem('auth_session', JSON.stringify(user)); } catch (e) {}
}

function clearSession() {
  try { localStorage.removeItem('auth_session'); } catch (e) {}
}

export default function Auth({ session, setSession, onNavigate }) {
  const [activeTab, setActiveTab] = useState('login');
  const [users, setUsers] = useState([]);
  const [message, setMessage] = useState('');
  const [useApi, setUseApi] = useState(false);

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [registerForm, setRegisterForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });

  useEffect(() => {
    const stored = loadUsers();
    setUsers(stored);
    saveUsers(stored);
    setSession(loadSession());
    (async () => {
      const ok = await isApiAvailable();
      setUseApi(ok);
    })();
  }, []);

  useEffect(() => { saveUsers(users); }, [users]);

  const existingEmails = useMemo(() => new Set(users.map(u => u.email.toLowerCase())), [users]);
  const backTarget = session ? (isClientRole(session) ? 'client' : 'dashboard') : 'news';

  function openWorkspaceFor(user) {
    onNavigate?.(isClientRole(user) ? 'client' : 'dashboard');
  }

  async function handleLogin() {
    setMessage('');
    if (useApi) {
      try {
        const res = await loginUser({ email: loginForm.email, password: loginForm.password });
        const user = res.user;
        try { localStorage.setItem('auth_token', res.token); } catch (e) {}
        const nextSession = { ...user, loginAt: new Date().toISOString() };
        setSession(nextSession);
        saveSession(nextSession);
        setMessage(`Добро пожаловать, ${user.name}!`);
        openWorkspaceFor(nextSession);
        return;
      } catch (e) {
        setMessage('Неверная почта или пароль.');
        return;
      }
    }
    const user = users.find(u => u.email.toLowerCase() === loginForm.email.toLowerCase() && u.password === loginForm.password);
    if (!user) return setMessage('Неверная почта или пароль.');
    const nextSession = { id: user.id, name: user.name, role: user.role, email: user.email, loginAt: new Date().toISOString() };
    setSession(nextSession);
    saveSession(nextSession);
    setMessage(`Добро пожаловать, ${user.name}!`);
    openWorkspaceFor(nextSession);
  }

  async function handleRegister() {
    setMessage('');
    if (!registerForm.name.trim() || !registerForm.email.trim() || !registerForm.password.trim()) {
      setMessage('Заполните имя, email и пароль.');
      return;
    }
    if (registerForm.password !== registerForm.confirm) {
      setMessage('Пароли не совпадают.');
      return;
    }
    if (useApi) {
      try {
        const res = await registerUser({
          name: registerForm.name,
          email: registerForm.email,
          phone: registerForm.phone,
          password: registerForm.password,
        });
        try { localStorage.setItem('auth_token', res.token); } catch (e) {}
        const nextSession = { ...res.user, loginAt: new Date().toISOString() };
        setSession(nextSession);
        saveSession(nextSession);
        setActiveTab('login');
        setRegisterForm({ name: '', email: '', phone: '', password: '', confirm: '' });
        setMessage('Регистрация успешна. Вы вошли в систему.');
        openWorkspaceFor(nextSession);
        return;
      } catch (e) {
        setMessage('Пользователь с таким email уже существует.');
        return;
      }
    }
    if (existingEmails.has(registerForm.email.toLowerCase())) return setMessage('Пользователь с таким email уже существует.');
    const newUser = { id: Date.now(), name: registerForm.name, email: registerForm.email, phone: registerForm.phone, role: 'Клиент', password: registerForm.password };
    const nextUsers = [newUser, ...users];
    const nextSession = { id: newUser.id, name: newUser.name, role: newUser.role, email: newUser.email, loginAt: new Date().toISOString() };
    setUsers(nextUsers);
    setActiveTab('login');
    setRegisterForm({ name: '', email: '', phone: '', password: '', confirm: '' });
    setSession(nextSession);
    saveSession(nextSession);
    setMessage('Регистрация успешна. Вы вошли в систему.');
    openWorkspaceFor(nextSession);
  }

  function handleLogout() {
    (async () => {
      try { if (useApi) await logoutUser(); } catch (e) {}
      try { localStorage.removeItem('auth_token'); } catch (e) {}
      clearSession();
      setSession(null);
      setMessage('Сессия завершена.');
    })();
  }

  const isPositiveMessage = message.includes('успешно') || message.includes('Добро') || message.includes('выполнен');

  return (
    <div className="auth-shell">
      <div className="auth-stage">
        <button type="button" className="auth-back" onClick={() => onNavigate?.(backTarget)}>
          <i className="fas fa-arrow-left" />
          Назад
        </button>

        <div className="auth-scene auth-scene--left" aria-hidden="true">
          <span className="auth-shape auth-shape--orange" />
          <span className="auth-shape auth-shape--blue" />
          <span className="auth-shape auth-shape--green" />
          <span className="auth-column auth-column--one" />
          <span className="auth-column auth-column--two" />
          <span className="auth-column auth-column--three" />
        </div>

        <div className="auth-card-shell">
          <div className="auth-card">
            <div className="auth-card-main">
              <div className="auth-card-head">
                <span className="auth-kicker">FieldMind access</span>
                <h2 className="auth-card-title">
                  {activeTab === 'login' ? 'Вход в FieldMind' : 'Новый аккаунт'}
                </h2>
                <p className="auth-card-description">
                  {activeTab === 'login'
                    ? 'Единый кабинет для клиентов, тренеров и администраторов клуба.'
                    : 'Создайте клиентский профиль и получите доступ к расписанию, записям и оплатам.'}
                </p>
              </div>

              <div className="auth-switch">
                {['login', 'register'].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={`auth-switch-btn ${activeTab === tab ? 'is-active' : ''}`}
                  >
                    <span>{tab === 'login' ? 'Вход' : 'Регистрация'}</span>
                  </button>
                ))}
              </div>

              {activeTab === 'login' && (
                <div className="auth-form">
                  <label className="auth-field">
                    <span>Email</span>
                    <input
                      type="email"
                      value={loginForm.email}
                      onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                      placeholder="admin@sportcomplex.com"
                    />
                  </label>

                  <label className="auth-field">
                    <span>Пароль</span>
                    <input
                      type="password"
                      value={loginForm.password}
                      onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                      placeholder="••••••••"
                    />
                  </label>

                  <button type="button" onClick={handleLogin} className="auth-submit">
                    <span>Войти в систему</span>
                  </button>

                </div>
              )}

              {activeTab === 'register' && (
                <div className="auth-form">
                  <div className="auth-form-grid">
                    <label className="auth-field">
                      <span>Имя</span>
                      <input
                        value={registerForm.name}
                        onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })}
                        placeholder="Иван Петров"
                      />
                    </label>

                    <label className="auth-field">
                      <span>Телефон</span>
                      <input
                        value={registerForm.phone}
                        onChange={(e) => setRegisterForm({ ...registerForm, phone: e.target.value })}
                        placeholder="+7 (900) 000-00-00"
                      />
                    </label>
                  </div>

                  <label className="auth-field">
                    <span>Email</span>
                    <input
                      type="email"
                      value={registerForm.email}
                      onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
                      placeholder="ваша@почта.com"
                    />
                  </label>

                  <div className="auth-form-grid">
                    <label className="auth-field">
                      <span>Пароль</span>
                      <input
                        type="password"
                        value={registerForm.password}
                        onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
                        placeholder="Пароль"
                      />
                    </label>

                    <label className="auth-field">
                      <span>Подтверждение</span>
                      <input
                        type="password"
                        value={registerForm.confirm}
                        onChange={(e) => setRegisterForm({ ...registerForm, confirm: e.target.value })}
                        placeholder="Повтор"
                      />
                    </label>
                  </div>

                  <div className="auth-note">
                    Новые пользователи получают роль <strong>Клиент</strong>.
                  </div>

                  <button type="button" onClick={handleRegister} className="auth-submit">
                    <span>Создать аккаунт</span>
                  </button>
                </div>
              )}

              {message && (
                <div className={`auth-message ${isPositiveMessage ? 'is-success' : 'is-error'}`}>
                  {message}
                </div>
              )}

              {session && (
                <div className="auth-session-inline">
                  <div className="auth-session-inline-copy">
                    <span className="auth-session-inline-kicker">Текущая сессия</span>
                    <strong>{session.name}</strong>
                    <em>{session.email}</em>
                  </div>
                  <button type="button" onClick={handleLogout} className="auth-danger">
                    <span>Выйти</span>
                  </button>
                </div>
              )}

              {!useApi && session && (
                <div className="auth-side-note">
                  Сервер временно недоступен. Данные будут доступны после восстановления соединения.
                </div>
              )}
            </div>

            <footer className="auth-footer">
              <div className="auth-footer-cta">
                <span>Нужна демонстрация?</span>
                <button type="button" className="auth-footer-demo" onClick={() => setActiveTab('register')}>
                  <span>Запросить демо</span>
                </button>
              </div>

              <div className="auth-footer-grid">
                <div className="auth-footer-col">
                  <span>Где мы</span>
                  <strong>FieldMind</strong>
                  <p>г. Москва, Спортивный проезд, 14</p>
                </div>
                <div className="auth-footer-col">
                  <span>Контакты</span>
                  <a href="mailto:admin@fieldmind.ru">admin@fieldmind.ru</a>
                  <a href="tel:+74951234567">+7 (495) 123-45-67</a>
                </div>
                <div className="auth-footer-col">
                  <span>Каналы связи</span>
                  <a href="https://t.me" target="_blank" rel="noreferrer">Telegram</a>
                </div>
              </div>
            </footer>
          </div>
        </div>

        <div className="auth-scene auth-scene--right" aria-hidden="true">
          <span className="auth-shape auth-shape--blue auth-shape--tall" />
          <span className="auth-shape auth-shape--green auth-shape--small" />
          <span className="auth-shape auth-shape--orange auth-shape--wide" />
          <span className="auth-column auth-column--four" />
          <span className="auth-column auth-column--five" />
          <span className="auth-column auth-column--six" />
        </div>
      </div>
    </div>
  );
}
