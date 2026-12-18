import React, { useState } from 'react';
import { Issue } from '../types';
import { X, Upload, CheckCircle2, AlertCircle, Wrench } from 'lucide-react';
import repairedRoadImg from '../assets/images/repaired_pothole_road.jpg';
import fixedStreetlightImg from '../assets/images/fixed_street_light.jpg';
import securedManholeImg from '../assets/images/secured_manhole_cover.jpg';
import clearedWasteImg from '../assets/images/cleared_waste_clean.jpg';
import { useStore } from '../store/useStore';

export const ResolutionModal: React.FC = () => {
  const {
    resolvingIssue,
    setResolvingIssue,
    handleSubmitResolution,
  } = useStore();

  if (!resolvingIssue) return null;

  const getDefaultResolvedImage = () => {
    if (resolvingIssue.resolvedImage) return resolvingIssue.resolvedImage;
    if (resolvingIssue.category === 'Broken Streetlight') return fixedStreetlightImg;
    if (resolvingIssue.category === 'Garbage & Waste') return clearedWasteImg;
    if (resolvingIssue.category === 'Drainage Problem') return securedManholeImg;
    return repairedRoadImg;
  };

  const [resolvedImage, setResolvedImage] = useState(getDefaultResolvedImage());
  const [resolutionNotes, setResolutionNotes] = useState(
    resolvingIssue.resolutionNotes ||
      'Defect repaired in accordance with Municipal Pavement Standard 4B. Hot-mix asphalt applied, roller-compacted, and sealed against water seepage.'
  );
  const [assignedTo, setAssignedTo] = useState(
    resolvingIssue.assignedTo || 'Rapid Works Repair Squad #4'
  );
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [uploadError, setUploadError] = useState('');

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setUploadError('Please choose an image file.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Image must be smaller than 5 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setResolvedImage(reader.result);
        setUploadError('');
      }
    };
    reader.onerror = () => setUploadError('Could not read this image. Please try again.');
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleSubmitResolution(resolvingIssue.id, resolvedImage, resolutionNotes, assignedTo);
    setResolvingIssue(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <div
        className="relative w-full max-w-2xl bg-white rounded-[24px] shadow-2xl border border-slate-100 overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-white">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Wrench className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Log Resolution & Dispatch
              </h2>
              <p className="text-xs text-slate-500">
                Move issue to &quot;Awaiting Verification&quot; for citizen review
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setResolvingIssue(null)}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Issue Summary */}
          <div className="p-3 bg-slate-50 rounded-[16px] border border-slate-200/80 text-xs flex items-center justify-between">
            <div>
              <span className="font-bold text-slate-900 block">{resolvingIssue.title}</span>
              <span className="text-slate-500">{resolvingIssue.address} • {resolvingIssue.category}</span>
            </div>
            <span className="px-2.5 py-1 rounded-full font-bold bg-amber-100 text-amber-800 text-[11px]">
              {resolvingIssue.status}
            </span>
          </div>

          {/* Before & After Photo Comparison */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">
                1. Before (Reported)
              </label>
              <div className="aspect-[16/10] rounded-[16px] overflow-hidden bg-slate-100 border border-slate-200">
                <img
                  src={resolvingIssue.image}
                  alt="Before"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-emerald-700 mb-1.5 flex items-center justify-between">
                <span>2. After (Completed Work)</span>
                <span className="text-[10px] text-slate-400 font-normal">Preview</span>
              </label>
              <div className="aspect-[16/10] rounded-[16px] overflow-hidden bg-slate-100 border-2 border-emerald-300 relative group">
                <img
                  src={resolvedImage}
                  alt="After"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Quick preset resolution photos */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Select or Upload Resolution Photo
            </label>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {[
                {
                  label: 'Road Paved',
                  url: repairedRoadImg,
                },
                {
                  label: 'Streetlight Fixed',
                  url: fixedStreetlightImg,
                },
                {
                  label: 'Waste Cleared',
                  url: clearedWasteImg,
                },
                {
                  label: 'Manhole Secured',
                  url: securedManholeImg,
                },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setResolvedImage(preset.url)}
                  className={`flex-shrink-0 text-xs px-3 py-1.5 rounded-[12px] border transition-all ${
                    resolvedImage === preset.url
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-700 font-bold'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Custom URL Option */}
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                placeholder="Or paste custom image URL..."
                value={customImageUrl}
                onChange={(e) => setCustomImageUrl(e.target.value)}
                className="flex-1 px-3 py-1.5 text-xs rounded-[12px] border border-slate-200 bg-slate-50 focus:outline-none focus:bg-white"
              />
              <button
                type="button"
                onClick={() => {
                  if (customImageUrl.trim()) {
                    setResolvedImage(customImageUrl.trim());
                    setCustomImageUrl('');
                  }
                }}
                className="px-3 py-1.5 text-xs bg-slate-800 text-white rounded-[12px] font-medium hover:bg-slate-700"
              >
                Apply
              </button>
            </div>

            <div className="mt-2 flex items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-[12px] border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-100">
                <Upload className="h-4 w-4" />
                <span>Upload After Image</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="sr-only"
                />
              </label>
              <span className="text-[10px] text-slate-400">JPG, PNG, or WebP up to 5 MB</span>
            </div>
            {uploadError && (
              <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-rose-600">
                <AlertCircle className="h-3.5 w-3.5" />
                {uploadError}
              </p>
            )}
          </div>

          {/* Assigned Squad */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Assigned Municipal Division / Crew
            </label>
            <input
              type="text"
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              className="w-full px-4 py-2.5 rounded-[14px] bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 font-medium"
              required
            />
          </div>

          {/* Completion Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Work Completion Notes & Technical Specifications
            </label>
            <textarea
              rows={3}
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
              className="w-full px-4 py-2.5 rounded-[14px] bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              placeholder="Describe materials used, QA inspector initials, and completion date..."
              required
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setResolvingIssue(null)}
              className="px-4 py-2 rounded-[14px] text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-[14px] text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm flex items-center gap-2 transition-all"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Submit & Open Citizen Verification</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
