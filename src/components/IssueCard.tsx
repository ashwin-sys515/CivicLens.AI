import React from 'react';
import { Issue } from '../types';
import { StatusChip } from './StatusChip';
import { ThumbsUp, MapPin, Copy, Clock } from 'lucide-react';

interface IssueCardProps {
  issue: Issue;
  variant?: 'compact' | 'large';
  userLat?: number;
  userLng?: number;
  onSelect: (issue: Issue) => void;
  onSupport?: (issueId: string) => void;
  isSupported?: boolean;
}

export const IssueCard: React.FC<IssueCardProps> = ({
  issue,
  variant = 'large',
  onSelect,
  onSupport,
  isSupported = false,
}) => {
  // Approximate distance display
  const distanceText = '120m away';

  if (variant === 'compact') {
    return (
      <div
        onClick={() => onSelect(issue)}
        className="group flex-shrink-0 w-72 sm:w-80 bg-white rounded-[20px] p-4 border border-slate-100 shadow-[0_4px_16px_-4px_rgba(0,0,0,0.06)] hover:shadow-[0_8px_24px_-4px_rgba(0,0,0,0.1)] transition-all duration-200 cursor-pointer flex flex-col justify-between"
      >
        <div>
          <div className="relative h-40 w-full rounded-[18px] overflow-hidden mb-3 bg-slate-100">
            <img
              src={issue.image}
              alt={issue.title}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              loading="lazy"
              referrerPolicy="no-referrer"
            />
            <div className="absolute top-2.5 left-2.5">
              <span className="px-2.5 py-1 text-[11px] font-semibold tracking-wide bg-slate-900/80 text-white backdrop-blur-md rounded-full">
                {issue.category}
              </span>
            </div>
            <div className="absolute top-2.5 right-2.5">
              <StatusChip status={issue.status} size="sm" />
            </div>
            {issue.duplicateCount > 1 && (
              <div className="absolute bottom-2.5 right-2.5 bg-blue-600/90 text-white text-[11px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1 backdrop-blur-md">
                <Copy className="w-3 h-3" />
                {issue.duplicateCount} merged
              </div>
            )}
          </div>

          <h3 className="font-semibold text-slate-900 text-sm sm:text-base line-clamp-1 group-hover:text-blue-600 transition-colors">
            {issue.title}
          </h3>
          <p className="text-xs text-slate-500 line-clamp-2 mt-1 mb-2">
            {issue.description}
          </p>
        </div>

        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-1 truncate max-w-[150px]">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{issue.address}</span>
          </div>
          <div className="flex items-center gap-1 font-medium text-slate-700">
            <ThumbsUp className={`w-3.5 h-3.5 ${isSupported ? 'text-blue-600 fill-blue-600' : 'text-slate-400'}`} />
            <span>{issue.supporters.length}</span>
          </div>
        </div>
      </div>
    );
  }

  // Large Variant (Pinterest/Feed Grid)
  return (
    <div
      onClick={() => onSelect(issue)}
      className="group bg-white rounded-[20px] p-4 sm:p-5 border border-slate-100 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] hover:shadow-[0_12px_32px_-4px_rgba(0,0,0,0.1)] transition-all duration-200 cursor-pointer flex flex-col justify-between"
    >
      <div>
        <div className="relative aspect-[16/10] w-full rounded-[18px] overflow-hidden mb-4 bg-slate-100">
          <img
            src={issue.image}
            alt={issue.title}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
            referrerPolicy="no-referrer"
          />
          <div className="absolute top-3 left-3 flex flex-wrap gap-2">
            <span className="px-2.5 py-1 text-xs font-semibold tracking-wide bg-slate-900/80 text-white backdrop-blur-md rounded-full">
              {issue.category}
            </span>
            <StatusChip priority={issue.priority} size="sm" />
          </div>
          <div className="absolute top-3 right-3">
            <StatusChip status={issue.status} size="sm" />
          </div>

          {issue.duplicateCount > 1 && (
            <div className="absolute bottom-3 left-3 bg-blue-600/90 text-white text-xs font-medium px-2.5 py-1 rounded-full flex items-center gap-1.5 shadow-sm backdrop-blur-md">
              <Copy className="w-3.5 h-3.5" />
              <span>{issue.duplicateCount} Citizen Reports Merged</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 mb-2 text-xs font-medium text-slate-400">
          <span className="text-blue-600 font-semibold">{issue.ward}</span>
          <span>•</span>
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {new Date(issue.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
          </span>
          <span>•</span>
          <span>{distanceText}</span>
        </div>

        <h3 className="font-bold text-slate-900 text-base sm:text-lg leading-snug group-hover:text-blue-600 transition-colors mb-2">
          {issue.title}
        </h3>

        <p className="text-sm text-slate-600 line-clamp-2 mb-4 leading-relaxed">
          {issue.description}
        </p>
      </div>

      <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
        <div className="flex items-center gap-1.5 truncate max-w-[200px] text-slate-600">
          <MapPin className="w-3.5 h-3.5 text-blue-500 shrink-0" />
          <span className="truncate">{issue.address}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSupport?.(issue.id);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[12px] text-xs font-semibold transition-all ${
              isSupported
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-slate-50 text-slate-700 hover:bg-blue-50 hover:text-blue-600'
            }`}
          >
            <ThumbsUp className={`w-3.5 h-3.5 ${isSupported ? 'fill-white' : ''}`} />
            <span>{issue.supporters.length}</span>
            <span className="hidden sm:inline">Supporting</span>
          </button>
        </div>
      </div>
    </div>
  );
};
