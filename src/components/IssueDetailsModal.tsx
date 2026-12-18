import React, { useState } from 'react';
import { Issue, CitizenVerification, IssueComment, UserRole } from '../types';
import { StatusChip } from './StatusChip';
import repairedRoadImg from '../assets/images/repaired_pothole_road.jpg';
import fixedStreetlightImg from '../assets/images/fixed_street_light.jpg';
import securedManholeImg from '../assets/images/secured_manhole_cover.jpg';
import clearedWasteImg from '../assets/images/cleared_waste_clean.jpg';
import {
  X,
  MapPin,
  Clock,
  ThumbsUp,
  MessageSquare,
  ShieldCheck,
  Send,
  AlertCircle,
  Copy,
  Wrench,
  Sparkles,
} from 'lucide-react';
import { useStore } from '../store/useStore';

export const IssueDetailsModal: React.FC = () => {
  const {
    selectedIssue,
    setSelectedIssue,
    currentUser,
    currentRole,
    verifications,
    comments,
    handleSupportIssue,
    handleVerifyResolution,
    handleOpenResolution,
  } = useStore();

  const [commentText, setCommentText] = useState('');
  const [verificationFeedback, setVerificationFeedback] = useState('');
  const [selectedVote, setSelectedVote] = useState<'Yes' | 'No' | null>(null);
  const [hasSubmittedVote, setHasSubmittedVote] = useState(false);

  if (!selectedIssue) return null;

  // Check if current user already verified
  const userVerif = verifications.find((v) => v.userRef === currentUser.id);
  const yesVotes = verifications.filter((v) => v.vote === 'Yes').length;
  const noVotes = verifications.filter((v) => v.vote === 'No').length;

  const handleVoteSubmit = (vote: 'Yes' | 'No') => {
    setSelectedVote(vote);
    handleVerifyResolution(selectedIssue.id, vote, verificationFeedback || (vote === 'Yes' ? 'Verified resolved on-site' : 'Defect still remains'));
    setHasSubmittedVote(true);
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    // Temporarily implement add comment as a store action would be better,
    // but we can use the DataService and setComments from store.
    const { setComments, showToast } = useStore.getState();
    const { addComment } = require('../services/dataService');

    const newComment = {
      id: `c-${Date.now()}`,
      issueRef: selectedIssue.id,
      userId: currentUser.id,
      userName: currentUser.name,
      userRole: currentRole,
      text: commentText,
      createdAt: new Date().toISOString(),
    };

    const updated = addComment(newComment);
    setComments(updated);
    setCommentText('');
    showToast('Comment posted to community thread');
  };

  // Timeline step statuses
  const isReported = true;
  const isAIVerified = true;
  const isAssigned = ['In Progress', 'Awaiting Verification', 'Resolved', 'Verified'].includes(selectedIssue.status);
  const isWorkStarted = ['In Progress', 'Awaiting Verification', 'Resolved', 'Verified'].includes(selectedIssue.status);
  const isResolved = ['Awaiting Verification', 'Resolved', 'Verified'].includes(selectedIssue.status);
  const isVerified = selectedIssue.status === 'Verified';

  const timelineSteps = [
    { title: 'Reported', desc: 'Logged by citizen via CivicLens GPS', active: isReported },
    { title: 'AI Verified', desc: `Visual defect classified with ${selectedIssue.aiConfidence || 95}% confidence`, active: isAIVerified },
    { title: 'Assigned', desc: selectedIssue.assignedTo ? `Assigned to ${selectedIssue.assignedTo}` : 'Queued in municipal dispatch', active: isAssigned },
    { title: 'Work Started', desc: 'On-site municipal contractor dispatched', active: isWorkStarted },
    { title: 'Resolved', desc: selectedIssue.resolvedAt ? `Completed with inspection notes` : 'Awaiting works completion', active: isResolved },
    { title: 'Citizen Verification', desc: isVerified ? 'Verified by neighborhood consensus' : 'Community voting on fix validity', active: isVerified },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-sm overflow-y-auto animate-fadeIn">
      <div
        className="relative w-full max-w-4xl bg-white rounded-[24px] shadow-2xl border border-slate-100 overflow-hidden my-auto max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="sticky top-0 z-20 flex items-center justify-between px-6 py-4 bg-white/95 backdrop-blur-md border-b border-slate-100">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
              {selectedIssue.clusterId}
            </span>
            <StatusChip status={selectedIssue.status} />
            <StatusChip priority={selectedIssue.priority} />
          </div>
          <button
            type="button"
            onClick={() => setSelectedIssue(null)}
            className="p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body Scroll Area */}
        <div className="overflow-y-auto p-6 space-y-6">
          {/* Hero Image & Overview */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7">
              <div className="relative aspect-[16/10] w-full rounded-[18px] overflow-hidden bg-slate-100 shadow-inner">
                <img
                  src={selectedIssue.image}
                  alt={selectedIssue.title}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute top-3 left-3 bg-slate-950/80 backdrop-blur-md text-white text-xs font-semibold px-3 py-1 rounded-full">
                  {selectedIssue.category}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col justify-between">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight leading-snug">
                  {selectedIssue.title}
                </h1>

                <div className="flex items-center gap-2 text-xs text-slate-500 mt-2 mb-4">
                  <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span className="font-medium text-slate-700">{selectedIssue.address}</span>
                </div>

                <p className="text-sm text-slate-600 leading-relaxed bg-slate-50 p-3.5 rounded-[16px] border border-slate-100">
                  {selectedIssue.description}
                </p>

                {selectedIssue.duplicateCount > 1 && (
                  <div className="mt-3 p-3 bg-blue-50/70 border border-blue-200 rounded-[14px] flex items-center gap-2.5 text-xs text-blue-900">
                    <Copy className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>
                      <strong>AI Clustered:</strong> {selectedIssue.duplicateCount} citizen reports combined into this single actionable record.
                    </span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => handleSupportIssue(selectedIssue.id)}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-[14px] text-sm font-semibold transition-all ${
                    selectedIssue.supporters.includes(currentUser.id)
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                      : 'bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-blue-600'
                  }`}
                >
                  <ThumbsUp className={`w-4 h-4 ${selectedIssue.supporters.includes(currentUser.id) ? 'fill-white' : ''}`} />
                  <span>{selectedIssue.supporters.length} Citizen Backers</span>
                </button>

                {currentRole === 'authority' && (
                  <button
                    type="button"
                    onClick={() => handleOpenResolution(selectedIssue)}
                    className="flex items-center gap-2 py-2.5 px-4 rounded-[14px] text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-all"
                  >
                    <Wrench className="w-4 h-4" />
                    <span>Manage / Resolve</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* CITIZEN VERIFICATION SECTION (If in Awaiting Verification or Resolved) */}
          {(selectedIssue.status === 'Awaiting Verification' || selectedIssue.status === 'Resolved' || selectedIssue.status === 'Verified' || selectedIssue.resolvedImage) && (
            <div className="bg-slate-50 border-2 border-indigo-100 rounded-[20px] p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Citizen Verification Protocol
                    </h3>
                    <p className="text-xs text-slate-500">
                      Transparent validation: Citizens verify the physical repair before closure.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-xs font-semibold">
                  <span className="text-emerald-700 bg-emerald-100/80 px-2.5 py-1 rounded-full">
                    Yes: {yesVotes}
                  </span>
                  <span className="text-rose-700 bg-rose-100/80 px-2.5 py-1 rounded-full">
                    No: {noVotes}
                  </span>
                </div>
              </div>

              {/* Before & After Comparison */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <span className="text-xs font-bold text-slate-500 mb-1.5 block">
                    1. Original Reported Defect
                  </span>
                  <div className="aspect-[16/10] rounded-[16px] overflow-hidden bg-slate-200 border border-slate-200">
                    <img
                      src={selectedIssue.image}
                      alt="Before fix"
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                </div>
                <div>
                  <span className="text-xs font-bold text-indigo-600 mb-1.5 block">
                    2. Authority Completed Work
                  </span>
                  <div className="aspect-[16/10] rounded-[16px] overflow-hidden bg-slate-200 border-2 border-indigo-200">
                    <img
                      src={
                        selectedIssue.resolvedImage ||
                        (selectedIssue.category === 'Broken Streetlight'
                          ? fixedStreetlightImg
                          : selectedIssue.category === 'Garbage & Waste'
                          ? clearedWasteImg
                          : selectedIssue.category === 'Drainage Problem'
                          ? securedManholeImg
                          : repairedRoadImg)
                      }
                      alt="After fix"
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                </div>
              </div>

              {selectedIssue.resolutionNotes && (
                <div className="p-3 bg-white rounded-[14px] border border-slate-200 text-xs text-slate-700">
                  <span className="font-bold text-slate-900">Authority Notes: </span>
                  {selectedIssue.resolutionNotes}
                </div>
              )}

              {/* Citizen Voting Buttons */}
              {selectedIssue.status !== 'Verified' && (
                <div className="pt-2 border-t border-slate-200">
                  <p className="text-xs font-semibold text-slate-800 mb-2">
                    Is this infrastructure defect genuinely resolved to standard?
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      disabled={hasSubmittedVote || !!userVerif}
                      onClick={() => handleVoteSubmit('Yes')}
                      className={`flex-1 py-2.5 px-4 rounded-[14px] text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                        userVerif?.vote === 'Yes' || selectedVote === 'Yes'
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                      } ${hasSubmittedVote || userVerif ? 'opacity-90 cursor-default' : ''}`}
                    >
                      <ShieldCheck className="w-4 h-4" />
                      <span>Yes, Completely Resolved</span>
                    </button>

                    <button
                      type="button"
                      disabled={hasSubmittedVote || !!userVerif}
                      onClick={() => handleVoteSubmit('No')}
                      className={`flex-1 py-2.5 px-4 rounded-[14px] text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                        userVerif?.vote === 'No' || selectedVote === 'No'
                          ? 'bg-rose-600 text-white shadow-sm'
                          : 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                      } ${hasSubmittedVote || userVerif ? 'opacity-90 cursor-default' : ''}`}
                    >
                      <AlertCircle className="w-4 h-4" />
                      <span>No, Defect Still Exists (Reopen)</span>
                    </button>
                  </div>

                  {(hasSubmittedVote || userVerif) && (
                    <p className="text-[11px] text-indigo-700 font-semibold mt-2">
                      Thank you! Your verified vote has been recorded on the civic ledger.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Vertical Lifecycle Timeline */}
          <div className="bg-white rounded-[20px] p-5 sm:p-6 border border-slate-100 shadow-sm">
            <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-600" />
              <span>Resolution Lifecycle Timeline</span>
            </h3>

            <div className="relative pl-6 border-l-2 border-slate-200 space-y-6">
              {timelineSteps.map((step, idx) => {
                const isActive = step.active;
                return (
                  <div key={step.title} className="relative">
                    <div
                      className={`absolute -left-[31px] top-0.5 w-4 h-4 rounded-full border-2 border-white shadow-xs ${
                        isActive ? 'bg-blue-600 ring-4 ring-blue-100' : 'bg-slate-300'
                      }`}
                    />
                    <div className="flex items-center justify-between">
                      <h4 className={`text-sm font-bold ${isActive ? 'text-slate-900' : 'text-slate-400'}`}>
                        {step.title}
                      </h4>
                      {isActive && idx === timelineSteps.length - 1 && (
                        <span className="text-[10px] uppercase font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                          Current
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{step.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Community Discussion / Comments */}
          <div className="bg-white rounded-[20px] p-5 sm:p-6 border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-slate-600" />
                <span>Community Discussion ({comments.length})</span>
              </h3>
            </div>

            <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
              {comments.map((comment) => (
                <div key={comment.id} className="p-3.5 rounded-[16px] bg-slate-50 border border-slate-100 text-xs">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-slate-900 flex items-center gap-1.5">
                      {comment.userName}
                      {comment.userRole === 'authority' && (
                        <span className="bg-blue-100 text-blue-800 text-[10px] font-bold px-1.5 py-0.2 rounded-md">
                          OFFICIAL
                        </span>
                      )}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(comment.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-slate-600 leading-relaxed">{comment.text}</p>
                </div>
              ))}
            </div>

            {/* Add Comment Input */}
            <form onSubmit={handleCommentSubmit} className="flex gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Share ground reality, updates, or photos..."
                className="flex-1 px-4 py-2.5 rounded-[14px] bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              />
              <button
                type="submit"
                disabled={!commentText.trim()}
                className="px-4 py-2.5 rounded-[14px] bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 transition-all"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Post</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
