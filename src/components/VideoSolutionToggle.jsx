'use client';

import { useState } from 'react';
import { PlayCircle } from 'lucide-react';
import { getYouTubeEmbedUrl } from '@/lib/youtube';

export default function VideoSolutionToggle({ url }) {
  const [open, setOpen] = useState(false);
  const embedUrl = getYouTubeEmbedUrl(url);

  if (!embedUrl) return null;

  return (
    <div className="mt-3 space-y-2">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20"
      >
        <PlayCircle className="h-4 w-4 text-rose-400" />
        <span>{open ? 'Hide Video Solution' : 'Watch Video Solution'}</span>
      </button>

      {open && (
        <div className="aspect-video w-full max-w-2xl overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
          <iframe
            src={embedUrl}
            title="Question Video Solution"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="h-full w-full"
          />
        </div>
      )}
    </div>
  );
}
