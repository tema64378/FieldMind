import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import FieldMindLogo from './FieldMindLogo';

const NAV_GROUPS = [
  { id: 'overview', label: 'Обзор', items: ['dashboard', 'news', 'notifications', 'client', 'auth'] },
  { id: 'clients', label: 'Клиенты', items: ['members', 'crm', 'trainers', 'memberships', 'users'] },
  { id: 'schedule', label: 'Расписание', items: ['classes', 'bookings', 'calendar'] },
  { id: 'finance', label: 'Финансы', items: ['services', 'deals', 'payments', 'analytics', 'forecast', 'reports'] },
  { id: 'system', label: 'Система', items: ['search', 'database', 'settings'] },
];

export default function TopNav({
  currentPage,
  setCurrentPage,
  menuItems,
  session,
  onLogout,
  theme,
  onThemeChange,
  themeOptions,
  mustCompleteEmail,
  onMenuPrefetch,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState(null);
  const [isDesktop, setIsDesktop] = useState(() => (typeof window === 'undefined' ? true : window.innerWidth > 760));
  const [floatingMenuStyle, setFloatingMenuStyle] = useState(null);
  const navRef = useRef(null);
  const menuRef = useRef(null);
  const triggerRefs = useRef(new Map());

  useEffect(() => {
    setMobileOpen(false);
    setOpenGroup(null);
  }, [currentPage]);

  useEffect(() => {
    function handleOutsideClick(event) {
      const clickedInsideNav = navRef.current?.contains(event.target);
      const clickedInsideMenu = menuRef.current?.contains(event.target);
      if (!clickedInsideNav && !clickedInsideMenu) {
        setOpenGroup(null);
      }
    }

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
    };
  }, []);

  useEffect(() => {
    function handleResize() {
      setIsDesktop(window.innerWidth > 760);
    }

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const updateFloatingMenuPosition = useCallback(() => {
    if (!isDesktop || !openGroup || typeof window === 'undefined') {
      setFloatingMenuStyle(null);
      return;
    }

    const trigger = triggerRefs.current.get(openGroup);
    if (!trigger) {
      setFloatingMenuStyle(null);
      return;
    }

    const rect = trigger.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportPadding = 16;
    const menuWidth = Math.min(260, viewportWidth - viewportPadding * 2);
    const shouldAlignRight = rect.left + menuWidth > viewportWidth - viewportPadding;
    const left = shouldAlignRight
      ? Math.max(viewportPadding, rect.right - menuWidth)
      : Math.min(rect.left, viewportWidth - viewportPadding - menuWidth);

    setFloatingMenuStyle({
      top: rect.bottom + 12,
      left,
      width: menuWidth,
    });
  }, [isDesktop, openGroup]);

  useEffect(() => {
    updateFloatingMenuPosition();
  }, [updateFloatingMenuPosition]);

  useEffect(() => {
    if (!isDesktop || !openGroup) return undefined;

    const syncPosition = () => updateFloatingMenuPosition();
    window.addEventListener('resize', syncPosition);
    window.addEventListener('scroll', syncPosition, true);

    return () => {
      window.removeEventListener('resize', syncPosition);
      window.removeEventListener('scroll', syncPosition, true);
    };
  }, [isDesktop, openGroup, updateFloatingMenuPosition]);

  const groupedMenu = useMemo(() => {
    const itemsById = new Map((menuItems || []).map((item) => [item.id, item]));
    const groups = NAV_GROUPS
      .map((group) => ({
        ...group,
        entries: group.items.map((id) => itemsById.get(id)).filter(Boolean),
      }))
      .filter((group) => group.entries.length > 0);

    const assigned = new Set(groups.flatMap((group) => group.entries.map((item) => item.id)));
    const leftovers = (menuItems || []).filter((item) => !assigned.has(item.id));
    if (leftovers.length) {
      groups.push({ id: 'more', label: 'Еще', entries: leftovers });
    }
    return groups.slice(0, 5);
  }, [menuItems]);

  const profileName = useMemo(() => {
    if (!session?.name) return '';
    return session.name.trim();
  }, [session?.name]);

  const activeDropdownGroup = useMemo(
    () => groupedMenu.find((group) => group.id === openGroup && group.entries.length > 1) || null,
    [groupedMenu, openGroup],
  );

  return (
    <header className="top-header">
      <div className="top-header-panel glass">
        <div className="top-header-inner">
          <div className="top-brand-block">
            <button
              type="button"
              className="mobile-menu-toggle"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Открыть меню"
            >
              <i className={`fas ${mobileOpen ? 'fa-xmark' : 'fa-bars'}`} />
            </button>
            <FieldMindLogo
              className="top-brand-logo"
              showKicker
              showSubtitle
              kicker="Операционная система клуба"
              subtitle="операционная система клуба"
            />
          </div>

          <div className="top-actions top-actions--header">
            <nav ref={navRef} className={`top-nav glass ${mobileOpen ? 'is-open' : ''}`}>
              {groupedMenu.map((group, index) => {
                const isActiveGroup = group.entries.some((item) => item.id === currentPage);
                const isOpen = openGroup === group.id;
                const hasDropdown = group.entries.length > 1;
                const shouldAlignRight = index >= groupedMenu.length - 2;
                return (
                  <div
                    key={group.id}
                    className={`nav-group ${isOpen ? 'is-open' : ''} ${isActiveGroup ? 'is-active' : ''} ${shouldAlignRight ? 'nav-group--align-right' : ''}`}
                  >
                    <button
                      type="button"
                      className="nav-group-trigger"
                      ref={(node) => {
                        if (node) {
                          triggerRefs.current.set(group.id, node);
                        } else {
                          triggerRefs.current.delete(group.id);
                        }
                      }}
                      onClick={() => {
                        if (!hasDropdown && group.entries[0]) {
                          setCurrentPage(group.entries[0].id);
                          setOpenGroup(null);
                          return;
                        }
                        setOpenGroup((prev) => (prev === group.id ? null : group.id));
                      }}
                      aria-expanded={isOpen}
                    >
                      <span className="nav-group-label">{group.label}</span>
                      {hasDropdown && (
                        <span className="nav-group-plus">+</span>
                      )}
                    </button>

                    {hasDropdown && !isDesktop && (
                      <div className="nav-group-menu">
                        {group.entries.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            className={`nav-group-item ${currentPage === item.id ? 'active' : ''}`}
                            onClick={() => {
                              setCurrentPage(item.id);
                              setOpenGroup(null);
                            }}
                            onMouseEnter={() => onMenuPrefetch?.(item.id)}
                            onFocus={() => onMenuPrefetch?.(item.id)}
                          >
                            <i className={item.icon} />
                            <span>{item.label}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>

            <div className="top-utility">
              <button
                type="button"
                className={`theme-switch ${theme === 'dark' ? 'is-dark' : ''}`}
                onClick={() => onThemeChange(theme === 'dark' ? 'light' : 'dark')}
                aria-label="Переключить тему"
              >
                <span className="theme-switch-track">
                  <i className="fas fa-sun theme-icon theme-icon--sun" />
                  <i className="fas fa-moon theme-icon theme-icon--moon" />
                </span>
                <span className="theme-switch-thumb" />
              </button>

            {session ? (
              <>
                <div className="profile-pill">
                  <span className="profile-avatar">
                    {profileName ? profileName.slice(0, 1).toUpperCase() : 'U'}
                  </span>
                  <div className="profile-text">
                    <span className="profile-name">{profileName}</span>
                  </div>
                </div>
                <button type="button" className="action-btn danger" onClick={onLogout}>
                  <i className="fas fa-right-from-bracket" />
                  Выйти
                </button>
              </>
            ) : (
              <button
                type="button"
                className="action-btn"
                onClick={() => setCurrentPage('auth')}
              >
                <i className="fas fa-right-to-bracket" />
                Войти
              </button>
            )}
            </div>
          </div>
        </div>
      </div>

      {isDesktop && activeDropdownGroup && floatingMenuStyle && typeof document !== 'undefined' && createPortal(
        <div
          ref={menuRef}
          className="nav-group-menu nav-group-menu--floating is-open"
          style={floatingMenuStyle}
        >
          {activeDropdownGroup.entries.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-group-item ${currentPage === item.id ? 'active' : ''}`}
              onClick={() => {
                setCurrentPage(item.id);
                setOpenGroup(null);
              }}
              onMouseEnter={() => onMenuPrefetch?.(item.id)}
              onFocus={() => onMenuPrefetch?.(item.id)}
            >
              <i className={item.icon} />
              <span>{item.label}</span>
            </button>
          ))}
        </div>,
        document.body,
      )}

      {mustCompleteEmail && (
        <div className="attention-banner">
          <i className="fas fa-circle-exclamation" />
          Для завершения регистрации через VK укажите актуальный email.
        </div>
      )}
    </header>
  );
}
