import React, { useEffect, useState } from 'react';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { fetchAnalytics } from '../apiClient';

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
  const membershipPalette = [
    'var(--chart-line-c)',
    'var(--chart-line-b)',
    'var(--chart-line-d)',
    'var(--chart-line-e)',
    'var(--chart-line-f)',
  ];
  const chartStroke = 'var(--chart-axis)';
  const chartGrid = 'var(--chart-grid)';
  const tooltipStyle = {
    backgroundColor: 'var(--chart-tooltip-bg)',
    border: '1px solid var(--chart-tooltip-border)',
    borderRadius: '12px',
    color: 'var(--text-primary)',
  };
  const legendStyle = { color: 'var(--text-secondary)' };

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
    ? data.membershipDistribution.map((item, index) => ({
        ...item,
        color: item.color || membershipPalette[index % membershipPalette.length],
      }))
    : [
        { name: 'Премиум', value: 0, color: membershipPalette[0] },
        { name: 'Стандарт', value: 0, color: membershipPalette[1] },
        { name: 'Базовый', value: 0, color: membershipPalette[2] },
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
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data.monthlyMembers}>
              <CartesianGrid strokeDasharray="3 3" stroke={chartGrid} />
              <XAxis dataKey="month" stroke={chartStroke} />
              <YAxis stroke={chartStroke} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={legendStyle} />
              <Bar dataKey="new" name="Новые клиенты" fill="var(--chart-line-c)" radius={[8, 8, 0, 0]} />
              <Bar dataKey="churn" name="Отток" fill="var(--chart-line-e)" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="glass-card p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Распределение абонементов</h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={membershipDistribution} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={2} dataKey="value">
                {membershipDistribution.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color || membershipPalette[0]} />
                ))}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-4 space-y-2">
            {membershipDistribution.map((item, index) => (
              <div key={index} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color || membershipPalette[0] }}></div>
                  <span className="text-gray-600">{item.name}</span>
                </div>
                <span className="font-medium text-gray-900">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="glass-card p-6">
        <h2 className="text-lg font-bold text-slate-900 mb-4">Посещаемость классов</h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data.classAttendance}>
            <CartesianGrid strokeDasharray="3 3" stroke={chartGrid} />
            <XAxis dataKey="name" stroke={chartStroke} />
            <YAxis stroke={chartStroke} />
            <Tooltip contentStyle={tooltipStyle} />
            <Legend wrapperStyle={legendStyle} />
            <Bar dataKey="attendance" name="Посещаемость" fill="var(--chart-line-c)" radius={[8, 8, 0, 0]} />
            <Bar dataKey="capacity" name="Вместимость" fill="var(--panel-border)" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="glass-card p-6">
        <h2 className="text-lg font-bold text-slate-900 mb-4">Пиковые часы посещаемости</h2>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={data.peakHours}>
            <CartesianGrid strokeDasharray="3 3" stroke={chartGrid} />
            <XAxis dataKey="hour" stroke={chartStroke} />
            <YAxis stroke={chartStroke} />
            <Tooltip contentStyle={tooltipStyle} />
            <Line
              type="monotone"
              dataKey="members"
              stroke="var(--chart-line-b)"
              strokeWidth={2}
              dot={{ fill: 'var(--chart-line-b)', r: 4 }}
            />
          </LineChart>
        </ResponsiveContainer>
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
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={revenueByService}>
              <CartesianGrid strokeDasharray="3 3" stroke={chartGrid} />
              <XAxis dataKey="name" stroke={chartStroke} />
              <YAxis stroke={chartStroke} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="revenue" fill="var(--chart-line-a)" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
