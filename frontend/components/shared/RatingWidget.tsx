'use client';
import { useState } from 'react';
import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

interface RatingWidgetProps {
  onRate: (rating: number) => void;
  currentRating?: number;
  className?: string;
}

export function RatingWidget({ onRate, currentRating, className }: RatingWidgetProps) {
  const [hovered, setHovered] = useState(0);
  const [rated, setRated] = useState(currentRating || 0);

  const handleRate = (r: number) => {
    setRated(r);
    onRate(r);
  };

  return (
    <div className={cn('flex items-center gap-1', className)} role="group" aria-label="Rate this result">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          onClick={() => handleRate(star)}
          onMouseEnter={() => setHovered(star)}
          onMouseLeave={() => setHovered(0)}
          aria-label={`Rate ${star} star${star !== 1 ? 's' : ''}`}
          className="transition-transform hover:scale-110"
        >
          <Star
            size={16}
            className={cn(
              'transition-colors',
              (hovered || rated) >= star ? 'fill-warning text-warning' : 'text-border'
            )}
          />
        </button>
      ))}
    </div>
  );
}
