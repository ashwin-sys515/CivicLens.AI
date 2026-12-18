import React, { useState } from 'react';
import { Issue, User } from '../types';
import { IssueCard } from '../components/IssueCard';
import { InteractiveMap } from '../components/InteractiveMap';
import { StatusChip } from '../components/StatusChip';
import {
  Search,
  Bell,
  Sparkles,
  MapPin,
  Clock,
  PlusCircle,
  ThumbsUp,
  ShieldCheck,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import { useStore } from '../store/useStore';

export const CitizenHomePage: React.FC = () => {
  const {
    currentUser,
    issues,
    setCurrentTab,
    handleSelectIssue,
    handleSupportIssue,
  } = useStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [showNotificationToast, setShowNotificationToast] = useState(false);

  // Filter issues by search
  const filteredIssues = issues.filter(
    (issue) =>
      issue.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      issue.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      issue.address.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Nearby issues (unresolved or critical)
  const nearbyIssues = issues.slice(0, 5);

  // Recent activity logs
  const recentActivities = [
    {
      id: 'act-1',
      title: 'Road crew #3 dispatched to Westbound Expressway',
      time: '18 minutes ago',
      type: 'dispatch',
      tag: 'In Progress',
    },
    {
      id: 'act-2',
      title: 'Oakwood Academy Streetlights repaired & awaiting citizen vote',
      time: '1 hour ago',
      type: 'resolution',
      tag: 'Awaiting Verification',
    },
    {
      id: 'act-3',
      title: 'Greenwood & 14th Sidewalk Ramp repair verified by community',
      time: '3 hours ago',
      type: 'verified',
      tag: 'Verified',
    },
    {
      id: 'act-4',
      title: '14 citizen duplicate reports merged into Pothole #402',
      time: '5 hours ago',
      type: 'ai',
      tag: 'AI Clustered',
    },
  ];

  return (
    <div className="space-y-8 pb-12 font-sans">
      {/* Citizen Header Greeting & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Good day, {currentUser.name.split(' ')[0]} 👋
            </h1>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              Citizen Level 3
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Ward 4 Downtown Core • 6 issues active in your neighborhood
          </p>
        </div>

        {/* Search Bar & Notification Bell */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-72">
            <input
              type="text"
              placeholder="Search reports, wards, streets..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-[16px] bg-white border border-slate-200 text-xs text-slate-900 shadow-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowNotificationToast(!showNotificationToast)}
              className="p-2.5 rounded-[14px] bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 shadow-xs relative transition-colors"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              <span className="w-2 h-2 rounded-full bg-blue-600 absolute top-2 right-2 ring-2 ring-white" />
            </button>

            {showNotificationToast && (
              <div className="absolute right-0 mt-2 w-72 bg-white rounded-[18px] p-4 shadow-xl border border-slate-100 z-50 animate-fadeIn">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                  <span className="text-xs font-bold text-slate-900">Notifications</span>
                  <span className="text-[10px] text-blue-600 font-semibold">Mark read</span>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="p-2 rounded-[12px] bg-blue-50/70 text-slate-800">
                    <p className="font-bold text-blue-900">Work Completed</p>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      Oakwood Streetlight fix needs your verification vote.
                    </p>
                  </div>
                  <div className="p-2 rounded-[12px] bg-slate-50 text-slate-800">
                    <p className="font-bold text-slate-900">Cluster Updated</p>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      Your report received 6 new citizen supporters.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Quick Report CTA */}
          <button
            type="button"
            onClick={() => setCurrentTab('report')}
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-[14px] bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all hover:-translate-y-0.5"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Report Defect</span>
          </button>
        </div>
      </div>

      {/* NEARBY ISSUES (Horizontal Scrollable Cards) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">
              Nearby Issues
            </h2>
            <p className="text-xs text-slate-500">
              Live infrastructure tickets in your immediate walking radius
            </p>
          </div>
          <span className="text-xs font-semibold text-blue-600 cursor-pointer">
            View All ({issues.length})
          </span>
        </div>

        <div className="flex gap-4 overflow-x-auto pb-3 pt-1 scrollbar-thin">
          {nearbyIssues.map((issue) => (
            <IssueCard
              key={issue.id}
              issue={issue}
              variant="compact"
              onSelect={handleSelectIssue}
              onSupport={handleSupportIssue}
              isSupported={issue.supporters.includes(currentUser.id)}
            />
          ))}
        </div>
      </section>

      {/* COMMUNITY HOTSPOTS (Interactive Map with colored pins) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <MapPin className="w-5 h-5 text-blue-600" />
              <span>Community Hotspots</span>
            </h2>
            <p className="text-xs text-slate-500">
              Interactive GIS grid: Pins colored by severity (Red = Critical, Orange = High, Yellow = Medium, Green = Low)
            </p>
          </div>
        </div>

        <div className="rounded-[20px] overflow-hidden border border-slate-200 shadow-sm">
          <InteractiveMap
            issues={filteredIssues}
            onSelectIssue={handleSelectIssue}
            height="h-96"
          />
        </div>
      </section>

      {/* RECENT ACTIVITY TIMELINE CARDS */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <Clock className="w-5 h-5 text-slate-600" />
            <span>Recent Community Activity</span>
          </h2>
          <span className="text-xs text-slate-400 font-medium">Live sync</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-s2 lg:grid-cols-4 gap-4">
          {recentActivities.map((act) => (
            <div
              key={act.id}
              className="bg-white rounded-[20px] p-4 border border-slate-100 shadow-[0_4px_16px_-4px_rgba(0,0,0,0.04)] flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    {act.tag}
                  </span>
                  <span className="text-[10px] text-slate-400">{act.time}</span>
                </div>
                <p className="text-xs font-semibold text-slate-800 leading-snug">
                  {act.title}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-50 mt-3 flex items-center gap-1.5 text-[11px] font-semibold text-blue-600">
                <span>View Timeline</span>
                <ChevronRight className="w-3 h-3" />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
