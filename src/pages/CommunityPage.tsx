import React, { useState } from 'react';
import { Issue, User, IssuePriority, IssueStatus } from '../types';
import { IssueCard } from '../components/IssueCard';
import {
  Filter,
  Search,
  SlidersHorizontal,
  PlusCircle,
  Sparkles,
  Layers,
} from 'lucide-react';
import { useStore } from '../store/useStore';

export const CommunityPage: React.FC = () => {
  const {
    currentUser,
    issues,
    setCurrentTab,
    handleSelectIssue,
    handleSupportIssue,
  } = useStore();

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [selectedPriority, setSelectedPriority] = useState<string>('All');
  const [selectedDistance, setSelectedDistance] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const categories = [
    'All',
    'Pothole',
    'Garbage & Waste',
    'Waterlogging & Flooding',
    'Broken Streetlight',
    'Damaged Road & Sidewalk',
    'Drainage Problem',
  ];

  const statuses: ('All' | IssueStatus)[] = [
    'All',
    'Reported',
    'In Progress',
    'Awaiting Verification',
    'Resolved',
    'Verified',
  ];

  const priorities: ('All' | IssuePriority)[] = [
    'All',
    'Critical',
    'High',
    'Medium',
    'Low',
  ];

  const distances = ['All', '< 500m', '< 1km', '< 5km'];

  const filteredIssues = issues.filter((issue) => {
    if (selectedCategory !== 'All' && !issue.category.toLowerCase().includes(selectedCategory.toLowerCase())) {
      return false;
    }
    if (selectedStatus !== 'All' && issue.status !== selectedStatus) {
      return false;
    }
    if (selectedPriority !== 'All' && issue.priority !== selectedPriority) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matches =
        issue.title.toLowerCase().includes(q) ||
        issue.description.toLowerCase().includes(q) ||
        issue.address.toLowerCase().includes(q) ||
        issue.ward.toLowerCase().includes(q);
      if (!matches) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6 pb-12 font-sans">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Community Issues Hub
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Pinterest-style live feed of verified infrastructure tickets &amp; cluster updates
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCurrentTab('report')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[14px] bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all self-start sm:self-auto"
        >
          <PlusCircle className="w-4 h-4" />
          <span>New Report</span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white rounded-[20px] p-4 sm:p-5 border border-slate-100 shadow-[0_4px_16px_-4px_rgba(0,0,0,0.04)] space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Search bar */}
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="Search by keywords, street address, or ward..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-[14px] bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          </div>

          {/* Quick Clear filters */}
          {(selectedCategory !== 'All' ||
            selectedStatus !== 'All' ||
            selectedPriority !== 'All' ||
            selectedDistance !== 'All' ||
            searchQuery) && (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setSelectedStatus('All');
                setSelectedPriority('All');
                setSelectedDistance('All');
                setSearchQuery('');
              }}
              className="text-xs font-semibold text-rose-600 hover:text-rose-700 self-center px-2 py-1"
            >
              Reset Filters
            </button>
          )}
        </div>

        {/* Dropdown / Tag Filters */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-1.5 text-slate-400 mr-2 font-semibold">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters:</span>
          </div>

          {/* Category Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                  selectedCategory === cat
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Secondary Filters (Status, Priority, Distance) */}
        <div className="grid grid-cols-3 gap-3 pt-1 text-xs">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">
              Status
            </label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-3 py-1.5 rounded-[12px] bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none"
            >
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">
              Priority
            </label>
            <select
              value={selectedPriority}
              onChange={(e) => setSelectedPriority(e.target.value)}
              className="w-full px-3 py-1.5 rounded-[12px] bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none"
            >
              {priorities.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">
              Distance
            </label>
            <select
              value={selectedDistance}
              onChange={(e) => setSelectedDistance(e.target.value)}
              className="w-full px-3 py-1.5 rounded-[12px] bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none"
            >
              {distances.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Pinterest-Style Responsive Grid */}
      {filteredIssues.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredIssues.map((issue) => (
            <IssueCard
              key={issue.id}
              issue={issue}
              variant="large"
              onSelect={handleSelectIssue}
              onSupport={handleSupportIssue}
              isSupported={issue.supporters.includes(currentUser.id)}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-[24px] p-12 text-center border border-slate-100 space-y-3">
          <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
            <Filter className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-slate-800 text-base">No issues match filters</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Try adjusting your search terms or resetting filters to see all community reports.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setSelectedStatus('All');
              setSelectedPriority('All');
              setSearchQuery('');
            }}
            className="px-4 py-2 rounded-[12px] bg-slate-100 text-xs font-semibold text-slate-700 hover:bg-slate-200"
          >
            Clear Filters
          </button>
        </div>
      )}
    </div>
  );
};
