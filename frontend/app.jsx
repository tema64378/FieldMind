import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { logoutUser, fetchMe, isApiAvailable, AUTH_INVALID_EVENT } from './apiClient';
import TopNav from './components/TopNav';
import ToastViewport from './components/ToastViewport';
import FieldMindLogo from './components/FieldMindLogo';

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
      <div className="intro-loader-copy">
        <FieldMindLogo className="intro-loader-brand" showKicker kicker="Операционная система клуба" />
        <p className="intro-loader-status">Загрузка платформы</p>
      </div>
      <div className="intro-loader-track-wrap">
        <div className="intro-loader-track">
          <div className="intro-loader-word">fi</div>
          <div className="intro-loader-word intro-loader-word--stretch">eeeeeeeee</div>
          <div className="intro-loader-word">ld</div>
          <div className="intro-loader-word intro-loader-word--gap">mind</div>
          <div className="intro-loader-word">fi</div>
          <div className="intro-loader-word intro-loader-word--stretch">eeeeeeeee</div>
          <div className="intro-loader-word">ld</div>
        </div>
        <div className="intro-loader-track intro-loader-track--green" aria-hidden="true">
          <div className="intro-loader-word">fi</div>
          <div className="intro-loader-word intro-loader-word--stretch">eeeeeeeee</div>
          <div className="intro-loader-word">ld</div>
          <div className="intro-loader-word intro-loader-word--gap">mind</div>
          <div className="intro-loader-word">fi</div>
          <div className="intro-loader-word intro-loader-word--stretch">eeeeeeeee</div>
          <div className="intro-loader-word">ld</div>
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

function App() {
  const [currentPage, setCurrentPage] = useState(() => {
    try {
      const raw = localStorage.getItem('auth_session');
      return raw ? 'dashboard' : 'auth';
    } catch (e) {
      return 'auth';
    }
  });
  const [showIntro, setShowIntro] = useState(true);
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

  const pushToast = useCallback((message, type = 'info') => {
    if (!message) return;
    const safeType = TOAST_COLORS[type] ? type : 'info';
    const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;

    setToasts((prev) => {
      const next = [...prev, { id, message: String(message), type: safeType }];
      return next.slice(-4);
    });

    const timeoutId = window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
      toastTimersRef.current.delete(id);
    }, 3600);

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

    const root = document.documentElement;
    root.classList.add('intro-active');

    const startClosingTimer = window.setTimeout(() => {
      setIntroClosing(true);
    }, 2600);

    const finishTimer = window.setTimeout(() => {
      setShowIntro(false);
      root.classList.remove('intro-active');
    }, 3400);

    return () => {
      window.clearTimeout(startClosingTimer);
      window.clearTimeout(finishTimer);
      root.classList.remove('intro-active');
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const root = document.documentElement;
    let targetScroll = 0;
    let currentScroll = 0;
    let rafId = 0;

    function updateScrollTarget() {
      const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      targetScroll = Math.min(Math.max(window.scrollY / maxScroll, 0), 1);
    }

    function tick() {
      currentScroll += (targetScroll - currentScroll) * 0.14;
      const wave = Math.sin(currentScroll * Math.PI * 4.2);
      const waveSecondary = Math.sin(currentScroll * Math.PI * 8.4 + 0.7);

      root.style.setProperty('--scroll-progress', currentScroll.toFixed(4));
      root.style.setProperty('--blob-shift-x', `${(-window.innerWidth * 0.26 * currentScroll)}px`);
      root.style.setProperty('--blob-shift-y', `${(-window.innerHeight * 0.34 * currentScroll)}px`);
      root.style.setProperty('--blob-rotate', `${-12 * currentScroll}deg`);
      root.style.setProperty('--blob-scale', (1 - currentScroll * 0.34).toFixed(4));
      root.style.setProperty('--blob-wobble-x', `${wave * (34 + currentScroll * 72)}px`);
      root.style.setProperty('--blob-wobble-y', `${waveSecondary * (8 + currentScroll * 22)}px`);
      root.style.setProperty('--blob-split', `${24 + currentScroll * 96}px`);
      rafId = window.requestAnimationFrame(tick);
    }

    updateScrollTarget();
    rafId = window.requestAnimationFrame(tick);
    window.addEventListener('scroll', updateScrollTarget, { passive: true });
    window.addEventListener('resize', updateScrollTarget);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', updateScrollTarget);
      window.removeEventListener('resize', updateScrollTarget);
    };
  }, []);

  useEffect(() => {
    const url = new URL(window.location.href);
    const vkToken = url.searchParams.get('vk_token');
    if (vkToken) {
      try {
        localStorage.setItem('auth_token', vkToken);
      } catch (e) {}
      url.searchParams.delete('vk_token');
      window.history.replaceState({}, '', url.toString());
    }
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

  const mustCompleteEmail = Boolean(
    session
      && (session.needsEmail
      || (typeof session.email === 'string' && session.email.toLowerCase().endsWith('@vk.local'))
      || (typeof session.email === 'string' && session.email.toLowerCase() === 'vk_demo@vk.com')),
  );

  useEffect(() => {
    if (mustCompleteEmail && currentPage !== 'auth') {
      setCurrentPage('auth');
    }
  }, [mustCompleteEmail, currentPage]);

  const visibleItems = useMemo(() => {
    if (!session) {
      return MENU_ITEMS.filter((item) => item.id === 'news' || item.id === 'auth');
    }
    if (mustCompleteEmail) {
      return MENU_ITEMS.filter((item) => item.id === 'auth');
    }
    return MENU_ITEMS.filter((item) => ROLE_ACCESS[item.id]?.includes(session.role));
  }, [session, mustCompleteEmail]);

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
    ['news', 'auth', 'dashboard'].forEach(prefetchPage);
  }, [prefetchPage]);

  useEffect(() => {
    if (!session) return;
    if (session.role === 'Клиент') {
      ['client', 'bookings', 'payments', 'news'].forEach(prefetchPage);
      return;
    }
    ['members', 'bookings', 'payments', 'analytics'].forEach(prefetchPage);
  }, [session, prefetchPage]);

  const isAllowed = currentPage === 'news' || (session && ROLE_ACCESS[currentPage]?.includes(session.role));

  const renderPage = () => {
    if (!session && currentPage !== 'auth' && currentPage !== 'news') {
      return pageLoader('auth', { session, setSession });
    }

    if (mustCompleteEmail && currentPage !== 'auth') {
      return pageLoader('auth', { session, setSession });
    }

    if (session && currentPage !== 'news' && !isAllowed) {
      return <AccessDenied role={session.role} />;
    }

    switch (currentPage) {
      case 'dashboard':
        return session?.role === 'Клиент'
          ? pageLoader('client', { onNavigate: setCurrentPage })
          : pageLoader('dashboard', { onNavigate: setCurrentPage });
      case 'auth':
        return pageLoader('auth', { session, setSession, onNavigate: setCurrentPage });
      case 'client':
        return pageLoader('client', { onNavigate: setCurrentPage });
      default:
        return pageLoader(currentPage);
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

  return (
    <>
      {showIntro && <IntroLoader isClosing={introClosing} />}
      <svg className="blob-filter-defs" aria-hidden="true" focusable="false">
        <defs>
          <filter id="site-blob-goo">
            <feGaussianBlur in="SourceGraphic" stdDeviation="18" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="
                1 0 0 0 0
                0 1 0 0 0
                0 0 1 0 0
                0 0 0 28 -14
              "
              result="goo"
            />
            <feBlend in="SourceGraphic" in2="goo" />
          </filter>
        </defs>
      </svg>
      <div className={`site-shell site-shell--${currentPage}`}>
      <div className="site-background" aria-hidden="true">
        <div className="site-background-grid" />
        <div className="site-background-blob">
          <div className="blob-goo">
            <span className="blob-node blob-node--primary" />
            <span className="blob-node blob-node--secondary" />
            <span className="blob-node blob-node--tertiary" />
            <span className="blob-node blob-node--bridge" />
            <span className="blob-node blob-node--shard" />
          </div>
          <span className="blob-spec blob-spec--one" />
          <span className="blob-spec blob-spec--two" />
          <span className="blob-shadow" />
        </div>
        <div className="site-background-glow" />
      </div>
      <div className="cursor-wrp" aria-hidden="true">
        <div className="cursor-border" />
        <div className="cursor-dot" />
      </div>
      <div className="site-glow site-glow--one" />
      <div className="site-glow site-glow--two" />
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
          mustCompleteEmail={mustCompleteEmail}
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
                <span>{apiAvailable ? 'Rust API / MySQL' : 'Локальный режим'}</span>
              </div>
            </div>
          </header>
        )}

        {!isOnline && (
          <div className="network-banner">
            <i className="fas fa-wifi" />
            Соединение потеряно. Некоторые функции API временно недоступны.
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
