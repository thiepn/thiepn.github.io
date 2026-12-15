import { luminance } from '../studio/model';
import { useState } from 'react';
import { getFaviconUrl } from '../utils/presets';

interface SiteFaviconProps {
  url: string;
  name: string;
  badge?: string;
  color?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function SiteFavicon({ url, name, badge, color, size = 'md' }: SiteFaviconProps) {
  const [loaded, setLoaded] = useState('');
  if(color && !/^#[a-f0-9]{6}$/i.test(color)) color=undefined;
  const faviconUrl = color ? null : getFaviconUrl(url);

  const initials = (badge?.trim() || name.trim().slice(0, 2)).toUpperCase();

  const sizeClass =
    size === 'sm'
      ? 'w-6 h-6 text-[10px] rounded-md'
      : size === 'lg'
      ? 'w-10 h-10 text-xs rounded-xl'
      : 'w-8 h-8 text-[11px] rounded-lg';

  const imgSizeClass =
    size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-6 h-6' : 'w-5 h-5';

  return (
    <span
      className={`${sizeClass} relative inline-flex items-center justify-center shrink-0 border border-[#E2E6ED] dark:border-[#262F3D] bg-[#F7F9FC] dark:bg-[#1C2330] text-[#0F172A] dark:text-[#F1F5F9] font-mono font-semibold overflow-hidden select-none`}
      style={color ? {backgroundColor:color,color:luminance(color)<.179?'white':'#000'}:undefined}
      aria-hidden="true"
    >
      {(!faviconUrl || loaded !== faviconUrl) && <span>{initials}</span>}
      {faviconUrl && (
        <img
          src={faviconUrl}
          alt=""
          width={size === 'lg' ? 24 : size === 'sm' ? 16 : 20}
          height={size === 'lg' ? 24 : size === 'sm' ? 16 : 20}
          loading="lazy"
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(faviconUrl)}
          className={`${imgSizeClass} absolute object-contain ${loaded === faviconUrl ? "opacity-100" : "opacity-0"}`}
        />

      )}
    </span>
  );
}
