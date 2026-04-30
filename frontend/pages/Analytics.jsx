import React, { useEffect, useState } from 'react';
import { fetchAnalytics } from '../apiClient';
import { SimpleBarChart, SimpleDonutChart, SimpleLineChart } from '../components/SimpleCharts';

const fallback = {
  metrics: {
    totalMembers: 0,
    avgAttendance: 0,
    activeClasses: 0,
    retentionRate: 0,
  },
  monthlyMembers: [
    { month: 'Янв', new: 0, churn: 0, total: 0 },
    { month: 'Фев', new: 0, churn: 0, total: 0 },
    { month: 'Мар', new: 0, churn: 0, total: 0 },
    { month: 'Апр', new: 0, churn: 0, total: 0 },
    { month: 'Май', new: 0, churn: 0, total: 0 },
    { month: 'Июн', new: 0, churn: 0, total: 0 },
  ],
  classAttendance: [],
  membershipDistribution: [],
  peakHours: [],
  topServices: [],
  topTrainers: [],
  revenueByService: [],
};

export default function Analytics() {
  const [data, setData] = useState(fallback);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await fetchAnalytics();
        if (!mounted) return;
        setData({
          metrics: res.metrics || fallback.metrics,
          monthlyMembers: res.monthlyMembers?.length ? res.monthlyMembers : fallback.monthlyMembers,
          classAttendance: res.classAttendance || [],
          membershipDistribution: res.membershipDistribution || [],
          peakHours: res.peakHours || [],
          topServices: res.topServices || [],
          topTrainers: res.topTrainers || [],
          revenueByService: res.revenueByService || [],
        });
      } catch (e) {}
    })();
    return () => { mounted = false; };
  }, []);

  const membershipDistribution = data.membershipDistribution.length
    ? data.membershipDistribution
    : [
        { name: 'Премиум', value: 0, color: '#16a34a' },
        { name: 'Стандарт', value: 0, color: '#059669' },
        { name: 'Базовый', value: 0, color: '#22c55e' },
      ];

  const topServices = data.topServices.length
    ? data.topServices
    : [
        { name: 'Персональная тренировка', sales: 0 },
        { name: 'Бассейн', sales: 0 },
        { name: 'Теннисный корт', sales: 0 },
      ];

  const topTrainers = data.topTrainers.length
    ? data.topTrainers
    : [
        { name: 'Светлана Смирнова', sessions: 0 },
        { name: 'Иван Иванов', sessions: 0 },
        { name: 'Мария Кузнецова', sessions: 0 },
      ];

  const revenueByService = data.revenueByService.length
    ? data.revenueByService
    : [
        { name: 'Тренажёрный зал', revenue: 0 },
        { name: 'Персональные', revenue: 0 },
        { name: 'Группы', revenue: 0 },
      ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Аналитика</h1>
        <p className="text-slate-400 text-sm mt-2">Подробные инсайты и отчёты</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="glass-card p-4">
          <p className="text-sm text-slate-400 mb-2">Всего клиентов</p>
          <p className="text-3xl font-bold text-slate-900">{data.metrics.totalMembers}</p>
        </div>
        <div className="glass-card p-4">
          <p className="text-sm text-slate-400 mb-2">Средняя посещаемость</p>
          <p className="text-3xl font-bold text-slate-900">{data.metrics.avgAttendance}</p>
        </div>
        <div className="glass-card p-4">
          <p className="text-sm text-slate-400 mb-2">Активные тренировки</p>
          <p className="text-3xl font-bold text-slate-900">{data.metrics.activeClasses}</p>
        </div>
        <div className="glass-card p-4">
          <p className="text-sm text-slate-400 mb-2">Процент удержания</p>
          <p className="text-3xl font-bold text-slate-900">{data.metrics.retentionRate}%</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Рост членства</h2>
          <SimpleBarChart
            data={data.monthlyMembers}
            series={[
              { key: 'new', label: 'Новые клиенты', color: '#16a34a' },
              { key: 'churn', label: 'Отток', color: '#ef4444' },
            ]}
            height={300}
          />
        </div>

        <div className="glass-card p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Распределение абонементов</h2>
          <SimpleDonutChart data={membershipDistribution} totalLabel="Абонементы" />
        </div>
      </div>

      <div className="glass-card p-6">
        <h2 className="text-lg font-bold text-slate-900 mb-4">Посещаемость классов</h2>
        <SimpleBarChart
          data={data.classAttendance}
          xKey="name"
          series={[
            { key: 'attendance', label: 'Посещаемость', color: '#16a34a' },
            { key: 'capacity', label: 'Вместимость', color: '#cbd5e1' },
          ]}
          height={300}
        />
      </div>

      <div className="glass-card p-6">
        <h2 className="text-lg font-bold text-slate-900 mb-4">Пиковые часы посещаемости</h2>
        <SimpleLineChart
          data={data.peakHours}
          xKey="hour"
          series={[{ key: 'members', label: 'Посетители', color: '#16a34a' }]}
          height={300}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="glass-card p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Топ услуг</h2>
          <div className="space-y-3">
            {topServices.map((s, idx) => (
              <div key={idx} className="flex items-center justify-between">
                <span className="text-slate-400">{s.name}</span>
                <span className="text-slate-900 font-semibold">{s.sales}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="glass-card p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Топ тренеров</h2>
          <div className="space-y-3">
            {topTrainers.map((t, idx) => (
              <div key={idx} className="flex items-center justify-between">
                <span className="text-slate-400">{t.name}</span>
                <span className="text-slate-900 font-semibold">{t.sessions}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="glass-card p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Доход по услугам</h2>
          <SimpleBarChart
            data={revenueByService}
            xKey="name"
            series={[{ key: 'revenue', label: 'Выручка', color: '#16a34a' }]}
            height={220}
          />
        </div>
      </div>
    </div>
  );
}
