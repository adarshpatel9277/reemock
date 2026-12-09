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
        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
      >
        <PlayCircle className="h-4 w-4 text-rose-600" />
        <span>{open ? 'Hide Video Solution' : 'Watch Video Solution'}</span>
      </button>

      {open && (
        <div className="aspect-video w-full max-w-2xl overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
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
