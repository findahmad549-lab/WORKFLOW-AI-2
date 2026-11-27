import React, { useState } from 'react';
import { ExternalLink, Copy, Check, Sparkles } from 'lucide-react';

interface CreatorShowcaseCardProps {
  variant?: 'dashboard' | 'settings';
}

export const CreatorShowcaseCard: React.FC<CreatorShowcaseCardProps> = ({
  variant = 'dashboard',
}) => {
  const [copied, setCopied] = useState(false);
  const platformUrl = 'https://learnpro.ai.studio';

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(platformUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback for older Android WebViews
      const textArea = document.createElement('textarea');
      textArea.value = platformUrl;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <section
      aria-label="Creator Showcase and Official Platform"
      className={`relative overflow-hidden rounded-2xl border transition-all select-none ${
        variant === 'settings'
          ? 'bg-gradient-to-br from-indigo-950/90 via-slate-900 to-emerald-950/80 border-indigo-500/35 p-5 shadow-lg shadow-indigo-950/20'
          : 'bg-gradient-to-r from-slate-900 via-indigo-950/60 to-slate-900 dark:from-slate-900 dark:via-indigo-950/60 dark:to-slate-900 border-slate-200 dark:border-slate-800 p-5'
      }`}
    >
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
            <h3 className="text-base font-bold tracking-tight text-white">
              🚀 Explore More Apps Built By Us
            </h3>
          </div>
          <p className="text-sm text-slate-300 leading-relaxed">
            Need more smart tools and AI websites created by us? Visit our official platform for more innovative web apps and learning tools!
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <a
            href={platformUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-500 hover:from-indigo-400 hover:to-emerald-400 text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md shadow-indigo-500/20 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
          >
            <span>Visit learnpro.ai.studio ↗</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          </a>

          <button
            type="button"
            onClick={handleCopyLink}
            className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            title="Copy Official Link for Browser or APK WebView"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="text-emerald-300">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>Copy Link</span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
};
