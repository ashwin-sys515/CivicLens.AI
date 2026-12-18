import React from 'react';

interface MetricCardProps {
  icon: React.ReactNode;
  number: string | number;
  subtitle: string;
  trend?: {
    value: string;
    isPositive: boolean;
  };
  highlightColor?: 'blue' | 'emerald' | 'amber' | 'rose' | 'purple';
}

export const MetricCard: React.FC<MetricCardProps> = ({
  icon,
  number,
  subtitle,
  trend,
  highlightColor = 'blue',
}) => {
  const iconBgMap = {
    blue: 'bg-blue-50 text-blue-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    rose: 'bg-rose-50 text-rose-600',
    purple: 'bg-purple-50 text-purple-600',
  };

  return (
    <div className="bg-white rounded-[20px] p-5 md:p-6 border border-slate-100 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] transition-all duration-200 hover:shadow-[0_8px_30px_-4px_rgba(0,0,0,0.08)] hover:-translate-y-0.5 flex flex-col justify-between">
      <div className="flex items-center justify-between mb-3">
        <div className={`w-11 h-11 rounded-[14px] flex items-center justify-center ${iconBgMap[highlightColor]}`}>
          {icon}
        </div>
        {trend && (
          <span
            className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
              trend.isPositive
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-rose-50 text-rose-700'
            }`}
          >
            {trend.value}
          </span>
        )}
      </div>
      <div>
        <div className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 font-sans">
          {number}
        </div>
        <p className="text-xs sm:text-sm font-medium text-slate-500 mt-1">{subtitle}</p>
      </div>
    </div>
  );
};
