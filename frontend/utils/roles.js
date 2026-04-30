const ROLE_ALIASES = {
  admin: 'Администратор',
  administrator: 'Администратор',
  администратор: 'Администратор',
  trainer: 'Тренер',
  coach: 'Тренер',
  тренер: 'Тренер',
  client: 'Клиент',
  customer: 'Клиент',
  member: 'Клиент',
  user: 'Клиент',
  клиент: 'Клиент',
};

export function normalizeRole(sessionOrRole) {
  const rawRole = typeof sessionOrRole === 'string'
    ? sessionOrRole
    : sessionOrRole?.role || sessionOrRole?.user?.role || sessionOrRole?.account?.role || '';
  const key = String(rawRole || '').trim().toLowerCase();
  return ROLE_ALIASES[key] || String(rawRole || '').trim();
}

export function isClientRole(sessionOrRole) {
  return normalizeRole(sessionOrRole) === 'Клиент';
}
