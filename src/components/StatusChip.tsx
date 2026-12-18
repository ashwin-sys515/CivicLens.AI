import React from 'react';
import { IssueStatus, IssuePriority } from '../types';

interface StatusChipProps {
  status?: IssueStatus;
  priority?: IssuePriority;
  size?: 'sm' | 'md';
}

export const StatusChip: React.FC<StatusChipProps> = ({ status, priority, size = 'md' }) => {
  const sizeClasses = size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-xs font-semibold';

  if (status) {
    let colorClasses = 'bg-slate-100 text-slate-700 border border-slate-200';
    let dotColor = 'bg-slate-400';

    switch (status) {
      case 'Reported':
        colorClasses = 'bg-blue-50 text-blue-700 border border-blue-200';
        dotColor = 'bg-blue-500';
        break;
      case 'In Progress':
        colorClasses = 'bg-amber-50 text-amber-700 border border-amber-200';
        dotColor = 'bg-amber-500 animate-pulse';
        break;
      case 'Awaiting Verification':
        colorClasses = 'bg-indigo-50 text-indigo-700 border border-indigo-200';
        dotColor = 'bg-indigo-500';
        break;
      case 'Resolved':
        colorClasses = 'bg-emerald-50 text-emerald-700 border border-emerald-200';
        dotColor = 'bg-emerald-500';
        break;
      case 'Verified':
        colorClasses = 'bg-purple-50 text-purple-700 border border-purple-200';
        dotColor = 'bg-purple-500';
        break;
      case 'Reopened':
        colorClasses = 'bg-rose-50 text-rose-700 border border-rose-200';
        dotColor = 'bg-rose-500';
        break;
    }

    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full font-medium whitespace-nowrap ${sizeClasses} ${colorClasses}`}
      >
        <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
        {status}
      </span>
    );
  }

  if (priority) {
    let colorClasses = 'bg-slate-100 text-slate-700';
    switch (priority) {
      case 'Critical':
        colorClasses = 'bg-rose-100 text-rose-800 border border-rose-200';
        break;
      case 'High':
        colorClasses = 'bg-amber-100 text-amber-800 border border-amber-200';
        break;
      case 'Medium':
        colorClasses = 'bg-yellow-100 text-yellow-800 border border-yellow-200';
        break;
      case 'Low':
        colorClasses = 'bg-emerald-100 text-emerald-800 border border-emerald-200';
        break;
    }

    return (
      <span
        className={`inline-flex items-center rounded-full font-medium whitespace-nowrap ${sizeClasses} ${colorClasses}`}
      >
        {priority}
      </span>
    );
  }

  return null;
};
