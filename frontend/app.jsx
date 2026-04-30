import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { logoutUser, fetchMe, isApiAvailable, AUTH_INVALID_EVENT } from './apiClient';
import TopNav from './components/TopNav';
import ToastViewport from './components/ToastViewport';
import { isClientRole, normalizeRole } from './utils/roles';

const PAGE_LOADERS = {
  dashboard: () => import('./pages/Dashboard'),
  news: () => import('./pages/News'),
  notifications: () => import('./pages/Notifications'),
  members: () => import('./pages/Members'),
  crm: () => import('./pages/Crm'),
  trainers: () => import('./pages/Trainers'),
  memberships: () => import('./pages/Memberships'),
  classes: () => import('./pages/Classes'),
  bookings: () => import('./pages/Bookings'),
  calendar: () => import('./pages/Calendar'),
  services: () => import('./pages/Services'),
  deals: () => import('./pages/Deals'),
  payments: () => import('./pages/Payments'),
  analytics: () => import('./pages/Analytics'),
  forecast: () => import('./pages/Forecast'),
  reports: () => import('./pages/Reports'),
  search: () => import('./pages/Search'),
  users: () => import('./pages/Users'),
  database: () => import('./pages/DatabaseAdmin'),
  settings: () => import('./pages/Settings'),
  client: () => import('./pages/Client'),
  auth: () => import('./pages/Auth'),
};

const PAGE_COMPONENTS = Object.fromEntries(
  Object.entries(PAGE_LOADERS).map(([key, loader]) => [key, lazy(loader)]),
);

const THEME_OPTIONS = [
  { id: 'light', label: 'Светлая' },
  { id: 'dark', label: 'Темная' },
];

const MENU_ITEMS = [
  { id: 'dashboard', label: 'Главная', icon: 'fas fa-chart-line' },
  { id: 'news', label: 'Новости', icon: 'fas fa-newspaper' },
  { id: 'notifications', label: 'Уведомления', icon: 'fas fa-bell' },
  { id: 'members', label: 'Клиенты', icon: 'fas fa-users' },
  { id: 'crm', label: 'CRM профили', icon: 'fas fa-address-card' },
  { id: 'trainers', label: 'Тренеры', icon: 'fas fa-person' },
  { id: 'memberships', label: 'Абонементы', icon: 'fas fa-ticket' },
  { id: 'classes', label: 'Тренировки', icon: 'fas fa-dumbbell' },
  { id: 'bookings', label: 'Бронирования', icon: 'fas fa-calendar' },
  { id: 'calendar', label: 'Календарь', icon: 'fas fa-calendar-days' },
  { id: 'services', label: 'Услуги и чек', icon: 'fas fa-receipt' },
  { id: 'deals', label: 'Сделки', icon: 'fas fa-handshake' },
  { id: 'payments', label: 'Платежи', icon: 'fas fa-credit-card' },
  { id: 'analytics', label: 'Аналитика', icon: 'fas fa-chart-bar' },
  { id: 'forecast', label: 'Прогноз спроса', icon: 'fas fa-wave-square' },
  { id: 'reports', label: 'Отчеты', icon: 'fas fa-file-csv' },
  { id: 'search', label: 'Быстрый поиск', icon: 'fas fa-magnifying-glass' },
  { id: 'users', label: 'Пользователи', icon: 'fas fa-user-shield' },
  { id: 'database', label: 'База данных', icon: 'fas fa-database' },
  { id: 'settings', label: 'Параметры', icon: 'fas fa-cog' },
  { id: 'client', label: 'Мой кабинет', icon: 'fas fa-id-badge' },
  { id: 'auth', label: 'Вход', icon: 'fas fa-user-circle' },
];

const PAGE_META = {
  dashboard: { title: 'Панель управления', subtitle: 'Ключевые показатели, тренды и быстрые действия.' },
  news: { title: 'Новости клуба', subtitle: 'Анонсы, обновления сервиса и важные объявления.' },
  notifications: { title: 'Уведомления', subtitle: 'Сообщения для команды и клиентов в реальном времени.' },
  members: { title: 'Клиенты', subtitle: 'Профили, статусы и история взаимодействий.' },
  crm: { title: 'CRM профили', subtitle: 'Сегментация, коммуникации и воронка продаж.' },
  trainers: { title: 'Тренеры', subtitle: 'Команда, специализации и загрузка расписания.' },
  memberships: { title: 'Абонементы', subtitle: 'Тарифы, условия и активные подписки.' },
  classes: { title: 'Тренировки', subtitle: 'Управление группами, слотами и посещаемостью.' },
  bookings: { title: 'Бронирования', subtitle: 'Записи клиентов и контроль заполненности.' },
  calendar: { title: 'Календарь', subtitle: 'Расписание клуба по дням и залам.' },
  services: { title: 'Услуги', subtitle: 'Чек, продажи и дополнительные опции.' },
  deals: { title: 'Сделки', subtitle: 'Коммерческие предложения и этапы оплаты.' },
  payments: { title: 'Платежи', subtitle: 'Транзакции, статусы и финансовая дисциплина.' },
  analytics: { title: 'Аналитика', subtitle: 'Показатели эффективности и рост выручки.' },
  forecast: { title: 'Прогноз', subtitle: 'Оценка спроса и планирование нагрузки.' },
  reports: { title: 'Отчеты', subtitle: 'Экспорт сводок и аналитических таблиц.' },
  search: { title: 'Поиск', subtitle: 'Быстрая навигация по данным системы.' },
  users: { title: 'Пользователи', subtitle: 'Роли, права доступа и безопасность аккаунтов.' },
  database: { title: 'База данных', subtitle: 'Администрирование, выборки и контроль изменений.' },
  settings: { title: 'Параметры', subtitle: 'Конфигурация платформы и рабочих процессов.' },
  client: { title: 'Личный кабинет', subtitle: 'Персональная информация, записи и платежи.' },
  auth: { title: 'Вход и регистрация', subtitle: 'Авторизация и управление доступом.' },
};

const PAGE_TITLE_LAYOUT = {
  dashboard: { lines: ['Панель', 'управления'], accentLine: 1 },
  news: { lines: ['Новости', 'клуба'], accentLine: 1 },
  notifications: { lines: ['Уведомления'], accentLine: 0 },
  members: { lines: ['Клиенты'], accentLine: 0 },
  crm: { lines: ['CRM', 'профили'], accentLine: 1 },
  trainers: { lines: ['Тренеры'], accentLine: 0 },
  memberships: { lines: ['Абонементы'], accentLine: 0 },
  classes: { lines: ['Тренировки'], accentLine: 0 },
  bookings: { lines: ['Бронирования'], accentLine: 0 },
  calendar: { lines: ['Календарь'], accentLine: 0 },
  services: { lines: ['Услуги'], accentLine: 0 },
  deals: { lines: ['Сделки'], accentLine: 0 },
  payments: { lines: ['Платежи'], accentLine: 0 },
  analytics: { lines: ['Аналитика'], accentLine: 0 },
  forecast: { lines: ['Прогноз', 'спроса'], accentLine: 1 },
  reports: { lines: ['Отчеты'], accentLine: 0 },
  search: { lines: ['Быстрый', 'поиск'], accentLine: 1 },
  users: { lines: ['Пользователи'], accentLine: 0 },
  database: { lines: ['База', 'данных'], accentLine: 1 },
  settings: { lines: ['Параметры'], accentLine: 0 },
  client: { lines: ['Личный', 'кабинет'], accentLine: 1 },
  auth: { lines: ['Вход', 'и регистрация'], accentLine: 1 },
};

const ROLE_ACCESS = {
  dashboard: ['Администратор', 'Тренер', 'Клиент'],
  news: ['Администратор', 'Тренер', 'Клиент'],
  auth: ['Администратор', 'Тренер', 'Клиент'],
  notifications: ['Администратор', 'Тренер', 'Клиент'],
  client: ['Клиент'],
  members: ['Администратор', 'Тренер'],
  trainers: ['Администратор'],
  memberships: ['Администратор', 'Тренер'],
  classes: ['Администратор', 'Тренер'],
  bookings: ['Администратор', 'Тренер', 'Клиент'],
  calendar: ['Администратор', 'Тренер'],
  services: ['Администратор', 'Тренер', 'Клиент'],
  crm: ['Администратор', 'Тренер'],
  deals: ['Администратор', 'Тренер'],
  payments: ['Администратор', 'Тренер', 'Клиент'],
  analytics: ['Администратор', 'Тренер'],
  forecast: ['Администратор', 'Тренер'],
  reports: ['Администратор'],
  search: ['Администратор', 'Тренер'],
  settings: ['Администратор'],
  users: ['Администратор'],
  database: ['Администратор'],
};

function pageLoader(pageId, props = {}) {
  const PageComponent = PAGE_COMPONENTS[pageId] || PAGE_COMPONENTS.dashboard;
  return <PageComponent {...props} />;
}

function PageFallback() {
  return (
    <div className="page-loading glass-card">
      <div className="skeleton-card page-loading-line page-loading-line--title" />
      <div className="skeleton-card page-loading-line" />
      <div className="skeleton-card page-loading-line page-loading-line--short" />
      <div className="skeleton-card page-loading-grid">
        <div className="skeleton-card page-loading-tile" />
        <div className="skeleton-card page-loading-tile" />
        <div className="skeleton-card page-loading-tile" />
      </div>
    </div>
  );
}

function IntroLoader({ isClosing }) {
  return (
    <div className={`intro-loader ${isClosing ? 'is-closing' : ''}`} aria-hidden="true">
      <div className="intro-loader-panel">
        <div className="intro-loader-mark">FM</div>
        <div className="intro-loader-copy">
          <span className="intro-loader-kicker">Клубная CRM</span>
          <h1 className="intro-loader-title">FieldMind</h1>
          <p className="intro-loader-status">Подготавливаем рабочий кабинет</p>
        </div>
        <div className="intro-loader-modules">
          <span>Клиенты</span>
          <span>Расписание</span>
          <span>Оплаты</span>
        </div>
      </div>
      <div className="intro-loader-progress">
        <span className="intro-loader-progress-bar" />
      </div>
    </div>
  );
}

function AccessDenied({ role }) {
  return (
    <div className="glass-card p-6">
      <h2 className="text-xl font-bold text-slate-900">Нет доступа</h2>
      <p className="text-slate-400 mt-2">У роли "{role}" нет прав на просмотр этого раздела.</p>
    </div>
  );
}

function renderDisplayTitle(pageId, fallbackTitle) {
  const config = PAGE_TITLE_LAYOUT[pageId];
  if (!config) {
    return <span className="page-title-line">{fallbackTitle}</span>;
  }

  return config.lines.map((line, index) => (
    <span
      key={`${pageId}-${line}-${index}`}
      className={`page-title-line ${config.accentLine === index ? 'title-accent' : ''}`}
    >
      {line}
    </span>
  ));
}

const TOAST_COLORS = {
  info: 'info',
  success: 'success',
  warning: 'warning',
  error: 'error',
};

function detectEffectsMode() {
  if (typeof window === 'undefined') return 'full';
  const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const lowCpu = typeof navigator !== 'undefined' && typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4;
  const lowMemory = typeof navigator !== 'undefined' && typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 4;
  return prefersReducedMotion || coarsePointer || lowCpu || lowMemory ? 'lite' : 'full';
}

function App() {
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [effectsMode] = useState(() => detectEffectsMode());
  const [showIntro, setShowIntro] = useState(() => {
    if (typeof window === 'undefined') return true;
    if (detectEffectsMode() === 'lite') return false;
    try {
      return sessionStorage.getItem('fieldmind_intro_seen_v2') !== '1';
    } catch (e) {
      return true;
    }
  });
  const [introClosing, setIntroClosing] = useState(false);
  const [session, setSession] = useState(() => {
    try {
      const raw = localStorage.getItem('auth_session');
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  });
  const [theme, setTheme] = useState(() => {
    try {
      const savedTheme = localStorage.getItem('theme');
      if (savedTheme === 'light' || savedTheme === 'dark') return savedTheme;
      const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      return prefersDark ? 'dark' : 'light';
    } catch (e) {
      return 'light';
    }
  });
  const [isOnline, setIsOnline] = useState(() => {
    if (typeof navigator === 'undefined') return true;
    return navigator.onLine;
  });
  const [apiAvailable, setApiAvailable] = useState(false);
  const [toasts, setToasts] = useState([]);
  const toastTimersRef = useRef(new Map());
  const toastSeenRef = useRef(new Map());

  const pushToast = useCallback((message, type = 'info') => {
    if (!message) return;
    const safeType = TOAST_COLORS[type] ? type : 'info';
    const text = String(message);
    const dedupeKey = `${safeType}:${text}`;
    const now = Date.now();
    const lastShownAt = toastSeenRef.current.get(dedupeKey) || 0;
    if (now - lastShownAt < 10000) return;
    toastSeenRef.current.set(dedupeKey, now);

    const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;

    setToasts((prev) => {
      const next = prev.filter((item) => !(item.message === text && item.type === safeType));
      next.push({ id, message: text, type: safeType });
      return next.slice(-2);
    });

    const timeoutId = window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
      toastTimersRef.current.delete(id);
    }, safeType === 'error' ? 2600 : 3200);

    toastTimersRef.current.set(id, timeoutId);
  }, []);

  const dismissToast = useCallback((id) => {
    const timeoutId = toastTimersRef.current.get(id);
    if (timeoutId) {
      window.clearTimeout(timeoutId);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    return () => {
      for (const timeoutId of toastTimersRef.current.values()) {
        window.clearTimeout(timeoutId);
      }
      toastTimersRef.current.clear();
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const ok = await isApiAvailable();
      if (!mounted) return;
      setApiAvailable(ok);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const nativeAlert = window.alert.bind(window);
    window.__sportProToast = (message, type = 'info') => {
      pushToast(message, type);
    };

    window.alert = (message) => {
      pushToast(message, 'info');
    };

    return () => {
      window.alert = nativeAlert;
      delete window.__sportProToast;
    };
  }, [pushToast]);

  useEffect(() => {
    if (!apiAvailable || !session) return;
    let token = null;
    try {
      token = localStorage.getItem('auth_token');
    } catch (e) {}
    if (token) return;
    try {
      localStorage.removeItem('auth_session');
    } catch (e) {}
    setSession(null);
    setCurrentPage('auth');
    pushToast('После обновления backend нужно войти заново.', 'warning');
  }, [apiAvailable, session, pushToast]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    function handleAuthInvalid() {
      setSession(null);
      setCurrentPage('auth');
      pushToast('Сессия устарела. Выполните вход заново.', 'warning');
    }
    window.addEventListener(AUTH_INVALID_EVENT, handleAuthInvalid);
    return () => window.removeEventListener(AUTH_INVALID_EVENT, handleAuthInvalid);
  }, [pushToast]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    function handleOnline() {
      setIsOnline(true);
      pushToast('Подключение восстановлено.', 'success');
    }

    function handleOffline() {
      setIsOnline(false);
      pushToast('Нет подключения к интернету. Работаем в локальном режиме.', 'warning');
    }

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [pushToast]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('theme', theme);
    } catch (e) {}
  }, [theme]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    if (!showIntro) return undefined;

    const root = document.documentElement;
    root.classList.add('intro-active');

    const startClosingTimer = window.setTimeout(() => {
      setIntroClosing(true);
    }, 1200);

    const finishTimer = window.setTimeout(() => {
      setShowIntro(false);
      root.classList.remove('intro-active');
      try {
        sessionStorage.setItem('fieldmind_intro_seen_v2', '1');
      } catch (e) {}
    }, 1800);

    return () => {
      window.clearTimeout(startClosingTimer);
      window.clearTimeout(finishTimer);
      root.classList.remove('intro-active');
    };
  }, [showIntro]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    if (effectsMode === 'lite') {
      document.documentElement.classList.add('no-custom-cursor');
      return () => {
        document.documentElement.classList.remove('no-custom-cursor');
      };
    }

    const root = document.documentElement;
    const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches;
    if (coarsePointer) {
      root.classList.add('no-custom-cursor');
      return undefined;
    }

    let rafId = 0;
    let targetX = window.innerWidth * 0.5;
    let targetY = window.innerHeight * 0.35;
    let currentX = targetX;
    let currentY = targetY;
    let targetScroll = 0;
    let currentScroll = 0;
    let frameActive = false;

    function updateScrollTarget() {
      const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      targetScroll = Math.min(Math.max(window.scrollY / maxScroll, 0), 1);
    }

    function scheduleFrame() {
      if (frameActive) return;
      frameActive = true;
      rafId = window.requestAnimationFrame(tick);
    }

    function tick() {
      currentX += (targetX - currentX) * 0.32;
      currentY += (targetY - currentY) * 0.32;
      currentScroll += (targetScroll - currentScroll) * 0.14;
      root.style.setProperty('--pointer-x', `${currentX}px`);
      root.style.setProperty('--pointer-y', `${currentY}px`);
      root.style.setProperty('--scroll-progress', currentScroll.toFixed(4));
      root.style.setProperty('--blob-shift-x', `${(-window.innerWidth * 0.26 * currentScroll)}px`);
      root.style.setProperty('--blob-shift-y', `${(-window.innerHeight * 0.34 * currentScroll)}px`);
      root.style.setProperty('--blob-rotate', `${-12 * currentScroll}deg`);

      const settled =
        Math.abs(targetX - currentX) < 0.2
        && Math.abs(targetY - currentY) < 0.2
        && Math.abs(targetScroll - currentScroll) < 0.001;

      if (settled) {
        frameActive = false;
        rafId = 0;
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    }

    function handlePointerMove(event) {
      targetX = event.clientX;
      targetY = event.clientY;
      scheduleFrame();
    }

    function handleScroll() {
      updateScrollTarget();
      scheduleFrame();
    }

    function handleResize() {
      updateScrollTarget();
      scheduleFrame();
    }

    function handlePointerOver(event) {
      const target = event.target instanceof Element ? event.target.closest('button, a, input, select, textarea, [role="button"]') : null;
      root.classList.toggle('cursor-link', Boolean(target));
    }

    function handlePointerLeave() {
      root.classList.remove('cursor-link');
    }

    updateScrollTarget();
    scheduleFrame();
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize);
    document.addEventListener('pointerover', handlePointerOver);
    document.addEventListener('pointerleave', handlePointerLeave);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('pointerover', handlePointerOver);
      document.removeEventListener('pointerleave', handlePointerLeave);
      root.classList.remove('cursor-link');
    };
  }, [effectsMode]);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (session) return;
    let hasToken = false;
    try {
      hasToken = Boolean(localStorage.getItem('auth_token'));
    } catch (e) {}
    if (!hasToken) return;
    let mounted = true;
    (async () => {
      try {
        const res = await fetchMe();
        if (!mounted) return;
        const nextSession = { ...res.user, loginAt: new Date().toISOString() };
        setSession(nextSession);
        try {
          localStorage.setItem('auth_session', JSON.stringify(nextSession));
        } catch (e) {}
      } catch (e) {}
    })();
    return () => {
      mounted = false;
    };
  }, [session]);

  const visibleItems = useMemo(() => {
    if (!session) {
      return MENU_ITEMS.filter((item) => item.id === 'news' || item.id === 'auth');
    }
    const role = normalizeRole(session);
    return MENU_ITEMS.filter((item) => ROLE_ACCESS[item.id]?.includes(role));
  }, [session]);

  useEffect(() => {
    if (visibleItems.length === 0) return;
    const exists = visibleItems.some((item) => item.id === currentPage);
    if (!exists) {
      setCurrentPage(visibleItems[0].id);
    }
  }, [currentPage, visibleItems]);

  const prefetchPage = useCallback((pageId) => {
    const loader = PAGE_LOADERS[pageId];
    if (loader) {
      void loader();
    }
  }, []);

  useEffect(() => {
    if (effectsMode === 'lite') return undefined;
    const scheduler = window.requestIdleCallback || ((cb) => window.setTimeout(cb, 700));
    const cancelScheduler = window.cancelIdleCallback || window.clearTimeout;
    const taskId = scheduler(() => {
      ['news', 'auth', 'dashboard'].forEach(prefetchPage);
    });
    return () => cancelScheduler(taskId);
  }, [effectsMode, prefetchPage]);

  useEffect(() => {
    if (!session) return;
    if (effectsMode === 'lite') return;
    const scheduler = window.requestIdleCallback || ((cb) => window.setTimeout(cb, 900));
    const cancelScheduler = window.cancelIdleCallback || window.clearTimeout;
    const taskId = scheduler(() => {
      if (isClientRole(session)) {
        ['client', 'bookings', 'payments', 'news'].forEach(prefetchPage);
        return;
      }
      ['members', 'bookings', 'payments', 'analytics'].forEach(prefetchPage);
    });
    return () => cancelScheduler(taskId);
  }, [effectsMode, session, prefetchPage]);

  const currentRole = normalizeRole(session);
  const isAllowed = currentPage === 'news' || (session && ROLE_ACCESS[currentPage]?.includes(currentRole));

  const renderPage = () => {
    if (!session && currentPage !== 'auth' && currentPage !== 'news') {
      return pageLoader('auth', { session, setSession });
    }

    if (session && currentPage !== 'news' && !isAllowed) {
      return <AccessDenied role={currentRole || session.role} />;
    }

    switch (currentPage) {
      case 'dashboard':
        return isClientRole(session)
          ? pageLoader('client', { onNavigate: setCurrentPage })
          : pageLoader('dashboard', { onNavigate: setCurrentPage });
      case 'auth':
        return pageLoader('auth', { session, setSession, onNavigate: setCurrentPage });
      case 'client':
        return pageLoader('client', { session, onNavigate: setCurrentPage });
      default:
        return pageLoader(currentPage, { session, onNavigate: setCurrentPage });
    }
  };

  function handleLogout() {
    (async () => {
      try {
        await logoutUser();
      } catch (e) {}
      try {
        localStorage.removeItem('auth_session');
      } catch (e) {}
      try {
        localStorage.removeItem('auth_token');
      } catch (e) {}
      setSession(null);
      setCurrentPage('news');
      pushToast('Сессия завершена.', 'info');
    })();
  }

  const pageMeta = PAGE_META[currentPage] || PAGE_META.dashboard;
  const richEffects = effectsMode === 'full';

  return (
    <>
      {showIntro && <IntroLoader isClosing={introClosing} />}
      <div className={`site-shell site-shell--${currentPage} site-shell--effects-${effectsMode}`}>
      <div className="site-background" aria-hidden="true">
        <div className="site-background-grid" />
        <div className="site-background-blob">
          <div className="site-background-blob-core">
            <span className="blob-highlight blob-highlight--one" />
            <span className="blob-highlight blob-highlight--two" />
            <span className="blob-highlight blob-highlight--three" />
            <span className="blob-shadow" />
          </div>
        </div>
        {richEffects ? <div className="site-background-glow" /> : null}
      </div>
      {richEffects ? <div className="site-glow site-glow--one" /> : null}
      {richEffects ? <div className="site-glow site-glow--two" /> : null}
      {currentPage !== 'auth' && (
        <TopNav
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          menuItems={visibleItems}
          session={session}
          onLogout={handleLogout}
          theme={theme}
          themeOptions={THEME_OPTIONS}
          onThemeChange={setTheme}
          onMenuPrefetch={prefetchPage}
        />
      )}
      <div className="site-content">
        {currentPage !== 'auth' && (
          <header className="page-intro glass-card reveal-up">
            <div className="page-intro-copy">
              <span className="page-kicker">Платформа FieldMind</span>
              <h1 className="page-title">{renderDisplayTitle(currentPage, pageMeta.title)}</h1>
              <p className="page-subtitle">{pageMeta.subtitle}</p>
            </div>
            <div className="page-intro-meta">
              <div className="intro-meta-line">
                <span>{new Date().toLocaleDateString('ru-RU', { day: '2-digit', month: 'long', year: 'numeric' })}</span>
              </div>
            </div>
          </header>
        )}

        {!isOnline && (
          <div className="network-banner">
            <i className="fas fa-wifi" />
            Соединение потеряно. Некоторые функции временно недоступны.
          </div>
        )}

        <main className="site-main">
          <div key={currentPage} className="page-content page-fade">
            <Suspense fallback={<PageFallback />}>
              {renderPage()}
            </Suspense>
          </div>
        </main>
      </div>

      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
      </div>
    </>
  );
}

export default App;
