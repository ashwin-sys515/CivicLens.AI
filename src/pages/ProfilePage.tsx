import React from 'react';
import { User, Issue } from '../types';
import { StatusChip } from '../components/StatusChip';
import {
  User as UserIcon,
  Award,
  ShieldCheck,
  CheckCircle2,
  TrendingUp,
  MapPin,
  Clock,
  Sparkles,
  ChevronRight,
  Flame,
  Mail,
  Phone,
  Bell,
  ShieldAlert,
  Building,
} from 'lucide-react';
import { useStore } from '../store/useStore';

export const ProfilePage: React.FC = () => {
  const {
    currentUser,
    issues,
    handleSelectIssue,
    handleSignOut,
    handleToggleRole,
  } = useStore();

  // My reports (created by this user)
  const myReports = issues.filter(
    (i) => i.createdBy === currentUser.id || i.supporters.includes(currentUser.id)
  );

  // Verified issues
  const verifiedIssues = issues.filter((i) => i.status === 'Verified' || i.status === 'Resolved');

  const badges = [
    {
      title: 'First Responder',
      desc: 'Logged 3+ urgent infrastructure defects',
      icon: Flame,
      color: 'bg-rose-100 text-rose-700',
    },
    {
      title: 'Consensus Guardian',
      desc: 'Cast 5+ accurate on-site verification votes',
      icon: ShieldCheck,
      color: 'bg-emerald-100 text-emerald-700',
    },
    {
      title: 'Pothole Patrol',
      desc: 'Helped repair > 100m of community asphalt',
      icon: Award,
      color: 'bg-blue-100 text-blue-700',
    },
    {
      title: 'Cluster Pioneer',
      desc: 'Prevented duplicate ticket spam with AI merging',
      icon: Sparkles,
      color: 'bg-indigo-100 text-indigo-700',
    },
  ];

  return (
    <div className="space-y-8 pb-12 font-sans">
      {/* Profile Header Card */}
      <div className="bg-white rounded-[24px] p-6 sm:p-8 border border-slate-100 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.05)]">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
          <div className="relative">
            <img
              src={
                currentUser.photo ||
                'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&h=200&q=80'
              }
              alt={currentUser.name}
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover border-4 border-slate-50 shadow-md"
              referrerPolicy="no-referrer"
            />
            <div className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-md">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>

          <div className="flex-1 text-center sm:text-left space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                  {currentUser.name}
                </h1>
                <p className="text-xs text-slate-500">{currentUser.email} • {currentUser.phone}</p>
              </div>

              <div className="flex items-center gap-2 self-center sm:self-start">
                <button
                  type="button"
                  onClick={handleToggleRole}
                  className="px-3.5 py-1.5 rounded-[12px] bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 transition-colors"
                >
                  Switch Role
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="px-3.5 py-1.5 rounded-[12px] bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700 transition-colors"
                >
                  Sign Out
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
                {currentUser.badge || 'Civic Guardian'}
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
                {currentUser.ward || 'Ward 4 Core'}
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700">
                Member since Aug 2026
              </span>
            </div>
          </div>
        </div>

        {/* 3 Core Profile Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8 pt-8 border-t border-slate-100">
          <div className="bg-slate-50 rounded-[18px] p-4 text-center">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
              My Reports &amp; Backed
            </span>
            <div className="text-3xl font-extrabold text-blue-600">
              {myReports.length}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">Issues Logged or Joined</p>
          </div>

          <div className="bg-slate-50 rounded-[18px] p-4 text-center">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Verified Issues
            </span>
            <div className="text-3xl font-extrabold text-emerald-600">
              {verifiedIssues.length}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">Successfully Repaved &amp; Closed</p>
          </div>

          <div className="bg-slate-50 rounded-[18px] p-4 text-center">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Community Impact Score
            </span>
            <div className="text-3xl font-extrabold text-indigo-600">
              {currentUser.impactScore || 340} pts
            </div>
            <p className="text-xs text-slate-500 mt-0.5">Top 5% Civic Contributor</p>
          </div>
        </div>
      </div>

      {/* Achievement Badges */}
      <div className="bg-white rounded-[24px] p-6 sm:p-8 border border-slate-100 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.05)] space-y-4">
        <h2 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
          <Award className="w-5 h-5 text-amber-500" />
          <span>Civic Achievement Badges</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {badges.map((b) => {
            const Icon = b.icon;
            return (
              <div
                key={b.title}
                className="p-4 rounded-[18px] bg-slate-50 border border-slate-100 flex flex-col items-center text-center space-y-2 hover:bg-slate-100/80 transition-colors"
              >
                <div className={`w-12 h-12 rounded-[14px] flex items-center justify-center ${b.color}`}>
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-xs text-slate-900">{b.title}</h3>
                <p className="text-[11px] text-slate-500 leading-snug">{b.desc}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* User Account & Ward Information */}
      <div className="bg-white rounded-[24px] p-6 sm:p-8 border border-slate-100 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.05)] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <UserIcon className="w-5 h-5 text-blue-600" />
              <span>Civic Member Profile &amp; Contact Details</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Verified credentials and communication preferences for community reports and city works
            </p>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 self-start sm:self-auto flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Verified Civic Identity</span>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-[16px] bg-slate-50 border border-slate-100">
            <div className="flex items-center gap-2 text-slate-500 mb-1">
              <UserIcon className="w-4 h-4 text-blue-600" />
              <span className="text-[11px] font-bold uppercase tracking-wider">Account Holder</span>
            </div>
            <p className="text-sm font-bold text-slate-900 truncate">{currentUser.name}</p>
            <span className="text-[11px] text-slate-500 capitalize">{currentUser.role} Account</span>
          </div>

          <div className="p-4 rounded-[16px] bg-slate-50 border border-slate-100">
            <div className="flex items-center gap-2 text-slate-500 mb-1">
              <Mail className="w-4 h-4 text-emerald-600" />
              <span className="text-[11px] font-bold uppercase tracking-wider">Primary Email</span>
            </div>
            <p className="text-sm font-bold text-slate-900 truncate">{currentUser.email}</p>
            <span className="text-[11px] text-slate-500">Official correspondence</span>
          </div>

          <div className="p-4 rounded-[16px] bg-slate-50 border border-slate-100">
            <div className="flex items-center gap-2 text-slate-500 mb-1">
              <Phone className="w-4 h-4 text-amber-600" />
              <span className="text-[11px] font-bold uppercase tracking-wider">Contact Phone</span>
            </div>
            <p className="text-sm font-bold text-slate-900 truncate">{currentUser.phone || '+1 (555) 234-5678'}</p>
            <span className="text-[11px] text-slate-500">SMS emergency updates</span>
          </div>

          <div className="p-4 rounded-[16px] bg-slate-50 border border-slate-100">
            <div className="flex items-center gap-2 text-slate-500 mb-1">
              <MapPin className="w-4 h-4 text-indigo-600" />
              <span className="text-[11px] font-bold uppercase tracking-wider">Jurisdiction / Ward</span>
            </div>
            <p className="text-sm font-bold text-slate-900 truncate">{currentUser.ward || 'Ward 4 Downtown Core'}</p>
            <span className="text-[11px] text-slate-500">Municipal voting district</span>
          </div>
        </div>
      </div>

      {/* My Reports List */}
      <div className="bg-white rounded-[24px] p-6 sm:p-8 border border-slate-100 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.05)] space-y-4">
        <h2 className="text-lg font-bold text-slate-900 tracking-tight">
          My Tracked Infrastructure Tickets
        </h2>

        <div className="space-y-3">
          {myReports.map((issue) => (
            <div
              key={issue.id}
              onClick={() => handleSelectIssue(issue)}
              className="p-4 rounded-[18px] bg-slate-50 hover:bg-blue-50/40 border border-slate-100 flex items-center justify-between gap-4 cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-14 h-12 rounded-[12px] overflow-hidden bg-slate-200 shrink-0">
                  <img
                    src={issue.image}
                    alt={issue.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <h4 className="font-bold text-xs sm:text-sm text-slate-900 truncate">
                    {issue.title}
                  </h4>
                  <p className="text-[11px] text-slate-500 truncate">
                    {issue.address} • {issue.category}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <StatusChip status={issue.status} size="sm" />
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
