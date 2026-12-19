import { useState } from 'react';
import { Crosshair, Shield, Box, Gauge, CircleDot, Zap } from 'lucide-react';
import type { GameProfile } from '../types';

interface GameArtworkProps {
  game: GameProfile;
  className?: string;
}

export function GameEmblem({
  emblem,
  className = 'h-6 w-6',
}: {
  emblem: GameProfile['emblem'];
  className?: string;
}) {
  switch (emblem) {
    case 'crosshair':
      return <Crosshair className={className} strokeWidth={1.75} />;
    case 'shield':
      return <Shield className={className} strokeWidth={1.75} />;
    case 'cube':
      return <Box className={className} strokeWidth={1.75} />;
    case 'gauge':
      return <Gauge className={className} strokeWidth={1.75} />;
    case 'ball':
      return <CircleDot className={className} strokeWidth={1.75} />;
    case 'bolt':
    default:
      return <Zap className={className} strokeWidth={1.75} />;
  }
}

export function GameArtwork({ game, className = 'aspect-video w-full' }: GameArtworkProps) {
  const [failed, setFailed] = useState(false);

  if (game.coverImage && !failed) {
    return (
      <div className={`relative overflow-hidden bg-[#13161B] ${className}`}>
        <img
          src={game.coverImage}
          alt={`Portada de ${game.name}`}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0B0D10]/90 via-[#0B0D10]/20 to-transparent"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex items-center justify-between overflow-hidden bg-[#161A21] px-5 ${className}`}
    >
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.08]"
        viewBox="0 0 320 180"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <pattern id={`grid-${game.id}`} width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#F1F3F5" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="320" height="180" fill={`url(#grid-${game.id})`} />
        <circle cx="275" cy="30" r="90" fill={game.accentColor} fillOpacity="0.28" />
      </svg>
      <div className="relative flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-[#0B0D10]/80 text-[#F1F3F5]">
        <GameEmblem emblem={game.emblem} className="h-6 w-6" />
      </div>
      <span className="relative font-mono text-xs tabular-nums text-[#9AA3B0]">
        {game.targetFps} FPS · {game.resolutionScale}%
      </span>
    </div>
  );
}
