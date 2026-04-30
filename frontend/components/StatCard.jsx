import React from 'react';

export default function StatCard({ title, value, change, icon, color }) {
  const colorClasses = {
    blue: 'stat-card-icon--blue',
    green: 'stat-card-icon--green',
    gold: 'stat-card-icon--gold',
    purple: 'stat-card-icon--purple',
    yellow: 'stat-card-icon--gold',
    pink: 'stat-card-icon--purple',
    indigo: 'stat-card-icon--blue',
  };

  const isPositive = change && change.startsWith('+');
  const iconClass = colorClasses[color] || colorClasses.blue;

  return (
    <div className="stat-card glass-card transition-shadow">
      <div className="stat-card-head">
        <div>
          <p className="stat-card-title">{title}</p>
          <p className="stat-card-value">{value}</p>
          {change && (
            <p className={`stat-card-change ${isPositive ? 'positive' : 'negative'}`}>
              {change}
            </p>
          )}
        </div>
        <div className={`stat-card-icon ${iconClass}`}>
          <i className={icon}></i>
        </div>
      </div>
    </div>
  );
}
