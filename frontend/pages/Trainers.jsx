import React, { useMemo, useState, useEffect } from 'react';
import { fetchTrainers, createTrainer, updateTrainer, deleteTrainer, isApiAvailable, fetchMembers, fetchClasses, fetchBookings } from '../apiClient';
import { notify } from '../utils/toast';

function formatTrainerName(name) {
  return String(name || '')
    .replace(/([а-яё])([А-ЯЁ])/g, '$1 $2')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim();
}

function trainerSpecialty(trainer) {
  return trainer.specialty || trainer.specialization || trainer.category || 'Специализация не указана';
}

function trainerExperience(trainer) {
  const value = trainer.experience ?? trainer.years ?? '';
  if (value === '' || value === null || value === undefined) return 'Не указан';
  const text = String(value);
  return text.includes('лет') || text.includes('год') ? text : `${text} лет`;
}

function trainerMembers(trainer) {
  return Number(trainer.members ?? trainer.activeClients ?? trainer.clients ?? 0);
}

function trainerInitials(name) {
  const parts = formatTrainerName(name).split(' ').filter(Boolean);
  if (!parts.length) return 'T';
  return parts.slice(0, 2).map((part) => part[0]).join('').toUpperCase();
}

export default function Trainers() {
  const [trainers, setTrainers] = useState([]);
  const [members, setMembers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [clientsModalTrainer, setClientsModalTrainer] = useState(null);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', specialty: '', experience: '', members: 0, rating: 5 });
  const [useApi, setUseApi] = useState(false);
  const [storageMode, setStorageMode] = useState('checking');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      const ok = await isApiAvailable();
      if (!mounted) return;
      setUseApi(ok);
      setStorageMode(ok ? 'api' : 'local');
      if (ok) {
        try {
          const [data, memberData, classData, bookingData] = await Promise.all([
            fetchTrainers(),
            fetchMembers().catch(() => []),
            fetchClasses().catch(() => []),
            fetchBookings().catch(() => []),
          ]);
          if (!mounted) return;
          setTrainers(data);
          setMembers(memberData || []);
          setClasses(classData || []);
          setBookings(bookingData || []);
          setLoading(false);
          return;
        } catch (e) {
          if (!mounted) return;
          setTrainers([]);
          setLoading(false);
          notify('Не удалось загрузить тренеров.', 'error');
          return;
        }
      }
      const saved = localStorage.getItem('trainers');
      const savedMembers = localStorage.getItem('members');
      const savedClasses = localStorage.getItem('classes');
      const savedBookings = localStorage.getItem('bookings');
      if (saved) setTrainers(JSON.parse(saved));
      else {
        const init = [
          { id: 1, name: 'Светлана Смирнова', email: 'svetlana.smirnova@mail.ru', phone: '+7 (915) 200-01-01', specialty: 'Йога', experience: '8 лет', members: 24, rating: 4.8 },
          { id: 2, name: 'Иван Иванов', email: 'ivan.ivanov@mail.ru', phone: '+7 (915) 200-02-02', specialty: 'Кроссфит', experience: '6 лет', members: 32, rating: 4.9 },
        ];
        setTrainers(init);
        localStorage.setItem('trainers', JSON.stringify(init));
      }
      if (savedMembers) setMembers(JSON.parse(savedMembers));
      if (savedClasses) setClasses(JSON.parse(savedClasses));
      if (savedBookings) setBookings(JSON.parse(savedBookings));
      setLoading(false);
    })();
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (storageMode === 'local' && !loading) {
      localStorage.setItem('trainers', JSON.stringify(trainers));
    }
  }, [trainers, storageMode, loading]);

  const normalizedTrainers = useMemo(
    () => trainers.map((trainer) => ({
      ...trainer,
      displayName: formatTrainerName(trainer.name),
      displaySpecialty: trainerSpecialty(trainer),
      displayExperience: trainerExperience(trainer),
      displayMembers: trainerMembers(trainer),
    })),
    [trainers],
  );

  const specialties = useMemo(() => {
    const values = normalizedTrainers.map((trainer) => trainer.displaySpecialty).filter(Boolean);
    return Array.from(new Set(values)).sort((a, b) => a.localeCompare(b, 'ru'));
  }, [normalizedTrainers]);

  const filtered = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return normalizedTrainers.filter((trainer) => {
      const matchesSearch =
        !q
        || trainer.displayName.toLowerCase().includes(q)
        || String(trainer.email || '').toLowerCase().includes(q)
        || trainer.displaySpecialty.toLowerCase().includes(q);
      const matchesSpecialty = specialtyFilter === 'all' || trainer.displaySpecialty === specialtyFilter;
      return matchesSearch && matchesSpecialty;
    });
  }, [normalizedTrainers, searchTerm, specialtyFilter]);

  const totalActiveClients = normalizedTrainers.reduce((sum, trainer) => sum + trainer.displayMembers, 0);
  const averageExperience = normalizedTrainers.length
    ? Math.round(
      normalizedTrainers.reduce((sum, trainer) => sum + (parseInt(trainer.displayExperience, 10) || 0), 0)
      / normalizedTrainers.length,
    )
    : 0;

  const clientsForSelectedTrainer = useMemo(() => {
    if (!clientsModalTrainer) return [];
    const trainerName = String(clientsModalTrainer.displayName || clientsModalTrainer.name || '').toLowerCase();
    const trainerId = String(clientsModalTrainer.id || '');
    const trainerClassNames = new Set(
      classes
        .filter((item) => (
          String(item.trainerId || '') === trainerId
          || String(item.trainerName || item.trainer || '').toLowerCase() === trainerName
        ))
        .map((item) => String(item.name || '').toLowerCase())
        .filter(Boolean),
    );
    const bookedClientNames = new Set(
      bookings
        .filter((booking) => trainerClassNames.has(String(booking.className || booking.class || '').toLowerCase()))
        .map((booking) => String(booking.member || '').toLowerCase())
        .filter(Boolean),
    );
    const explicitClients = members.filter((member) => {
      const linkedTrainer =
        String(member.trainerId || '') === trainerId
        || String(member.trainerName || member.trainer || member.coach || '').toLowerCase() === trainerName;
      const booked = bookedClientNames.has(String(member.name || '').toLowerCase());
      return linkedTrainer || booked;
    });
    if (explicitClients.length) return explicitClients;
    return members.slice(0, Math.min(clientsModalTrainer.displayMembers || 0, 8));
  }, [bookings, classes, clientsModalTrainer, members]);

  function openAdd() { setEditing(null); setForm({ name: '', email: '', phone: '', specialty: '', experience: '', members: 0, rating: 5 }); setIsModalOpen(true); }
  function openEdit(t) {
    setEditing(t.id);
    setForm({
      name: t.displayName || formatTrainerName(t.name),
      email: t.email || '',
      phone: t.phone || '',
      specialty: t.displaySpecialty || trainerSpecialty(t),
      experience: t.experience ?? t.years ?? '',
      members: t.displayMembers ?? trainerMembers(t),
      rating: t.rating || 5,
    });
    setIsModalOpen(true);
  }

  async function save() {
    if (!form.name || !form.email) return alert('Введите имя и email');
    if (useApi) {
      try {
        if (editing) {
          const updated = await updateTrainer(editing, form);
          setTrainers(prev => prev.map(p => p.id === editing ? updated : p));
        } else {
          const created = await createTrainer(form);
          setTrainers(prev => [created, ...prev]);
        }
        setIsModalOpen(false);
      } catch (e) {
        notify('Сохранение не выполнено.', 'error');
      }
    } else {
      if (editing) setTrainers(prev => prev.map(p => p.id === editing ? { ...p, ...form } : p));
      else setTrainers(prev => [{ id: Date.now(), ...form }, ...prev]);
      setIsModalOpen(false);
    }
  }

  async function remove(id) {
    if (!confirm('Удалить тренера?')) return;
    if (useApi) {
      try { await deleteTrainer(id); setTrainers(prev => prev.filter(p => p.id !== id)); }
      catch (e) { notify('Удаление не выполнено.', 'error'); }
    } else setTrainers(prev => prev.filter(p => p.id !== id));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Тренеры</h1>
          <p className="text-gray-600 text-sm">
            Всего: {trainers.length} • После фильтра: {filtered.length}
          </p>
        </div>
        <button onClick={openAdd} className="action-btn">
          <i className="fas fa-plus" />
          Добавить тренера
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-card p-4">
          <p className="text-sm text-slate-400">Специализаций</p>
          <p className="text-3xl font-bold text-slate-900 mt-2">{specialties.length}</p>
        </div>
        <div className="glass-card p-4">
          <p className="text-sm text-slate-400">Активные клиенты</p>
          <p className="text-3xl font-bold text-slate-900 mt-2">{totalActiveClients}</p>
        </div>
        <div className="glass-card p-4">
          <p className="text-sm text-slate-400">Средний опыт</p>
          <p className="text-3xl font-bold text-slate-900 mt-2">{averageExperience} лет</p>
        </div>
      </div>

      <div className="glass-card p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <label className="news-search md:col-span-2">
            <i className="fas fa-search" />
            <input
              type="text"
              placeholder="Поиск по имени, email или специализации"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </label>
          <select
            value={specialtyFilter}
            onChange={(e) => setSpecialtyFilter(e.target.value)}
            className="px-3 py-2 border rounded bg-white/5 text-slate-900"
          >
            <option value="all">Все специализации</option>
            {specialties.map((specialty) => (
              <option key={specialty} value={specialty}>{specialty}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="glass-card overflow-hidden table-shell">
        {loading ? (
          <div className="p-5 space-y-2">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="skeleton-card rounded-xl p-5" />
            ))}
          </div>
        ) : filtered.length ? (
          <div className="overflow-auto">
            <table className="w-full table-comfortable">
              <thead>
                <tr>
                  <th>Тренер</th>
                  <th>Email</th>
                  <th>Телефон</th>
                  <th>Опыт</th>
                  <th>Клиенты</th>
                  <th className="text-right">Действия</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((trainer) => (
                  <tr key={trainer.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0">
                          {trainerInitials(trainer.displayName)}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">{trainer.displayName || 'Без имени'}</p>
                          <p className="text-sm text-slate-400">{trainer.displaySpecialty}</p>
                        </div>
                      </div>
                    </td>
                    <td>{trainer.email || '—'}</td>
                    <td>{trainer.phone || '—'}</td>
                    <td>{trainer.displayExperience}</td>
                    <td>
                      <span className="status-badge status-info">{trainer.displayMembers}</span>
                    </td>
                    <td className="text-right">
                      <div className="inline-flex gap-1">
                        <button onClick={() => openEdit(trainer)} className="action-btn" title="Редактировать">
                          <i className="fas fa-pen" />
                          Изменить
                        </button>
                        <button onClick={() => setClientsModalTrainer(trainer)} className="action-btn" title="Клиенты тренера">
                          <i className="fas fa-users" />
                          Клиенты
                        </button>
                        <button onClick={() => remove(trainer.id)} className="action-btn danger" title="Удалить">
                          <i className="fas fa-trash" />
                          Удалить
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-slate-500">По текущим фильтрам тренеры не найдены.</div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="glass-card p-6 w-full max-w-lg">
            <h3 className="text-lg font-bold mb-4">{editing ? 'Редактировать тренера' : 'Добавить тренера'}</h3>
            <div className="grid gap-3">
              <input className="px-3 py-2 border rounded bg-white/5 text-slate-200" placeholder="Имя" value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
              <input className="px-3 py-2 border rounded bg-white/5 text-slate-200" placeholder="Email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
              <input className="px-3 py-2 border rounded bg-white/5 text-slate-200" placeholder="Телефон" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} />
              <input className="px-3 py-2 border rounded bg-white/5 text-slate-200" placeholder="Специальность" value={form.specialty} onChange={e => setForm({...form, specialty: e.target.value})} />
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => setIsModalOpen(false)} className="px-4 py-2 border rounded text-slate-200">Отмена</button>
              <button onClick={save} className="action-btn">Сохранить</button>
            </div>
          </div>
        </div>
      )}
      {clientsModalTrainer && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="glass-card p-6 w-full max-w-3xl">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h3 className="text-lg font-bold">Клиенты тренера</h3>
                <p className="text-sm text-slate-400 mt-1">
                  {clientsModalTrainer.displayName} • {clientsModalTrainer.displaySpecialty}
                </p>
              </div>
              <button onClick={() => setClientsModalTrainer(null)} className="action-btn">Закрыть</button>
            </div>
            {clientsForSelectedTrainer.length ? (
              <div className="overflow-auto table-shell rounded-xl">
                <table className="w-full table-comfortable">
                  <thead>
                    <tr>
                      <th>Клиент</th>
                      <th>Email</th>
                      <th>Телефон</th>
                      <th>Абонемент</th>
                      <th>Статус</th>
                    </tr>
                  </thead>
                  <tbody>
                    {clientsForSelectedTrainer.map((member) => (
                      <tr key={member.id || member.email || member.name}>
                        <td className="font-bold text-slate-900">{member.name}</td>
                        <td>{member.email || '—'}</td>
                        <td>{member.phone || '—'}</td>
                        <td>{member.membership || '—'}</td>
                        <td><span className="status-badge status-info">{member.status || 'Активный'}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-6 rounded-xl border border-white/10 bg-white/5 text-slate-500">
                В базе пока нет клиентов, связанных с этим тренером через тренировки или профиль клиента.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
