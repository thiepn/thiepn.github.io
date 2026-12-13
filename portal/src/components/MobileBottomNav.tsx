import { Bookmark, Compass, Grid2x2, Layers } from 'lucide-react';
import { useHub } from '../context/HubContext';
import { PORTAL_TRANSLATIONS } from '../i18n/portalTranslations';
import type { PrimarySection } from '../types/hub';

export function MobileBottomNav() {
  const { route, locale, navigate } = useHub();
  const pt = PORTAL_TRANSLATIONS[locale];

  const items: Array<{
    key: string;
    label: string;
    path: string;
    icon: React.ReactNode;
    matches: (s: PrimarySection) => boolean;
  }> = [
    {
      key: 'portal',
      label: pt.lenses.portal,
      path: '/',
      icon: <Compass className="w-4 h-4" aria-hidden="true" />,
      matches: (s) => s === 'gateway',
    },
    {
      key: 'boards',
      label: pt.lenses.boards,
      path: '/boards',
      icon: <Bookmark className="w-4 h-4" aria-hidden="true" />,
      matches: (s) => s === 'boards',
    },
    {
      key: 'desk',
      label: pt.lenses.desk,
      path: '/today',
      icon: <Layers className="w-4 h-4" aria-hidden="true" />,
      matches: (s) => s === 'workspace' || s === 'organize',
    },
    {
      key: 'suite',
      label: pt.lenses.suite,
      path: '/apps',
      icon: <Grid2x2 className="w-4 h-4" aria-hidden="true" />,
      matches: (s) => s === 'directory',
    },
  ];

  return (
    <nav
      aria-label="Mobile lens navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-30 h-[58px] bg-white/95 dark:bg-[#161B22]/95 backdrop-blur-sm border-t border-[#E2E6ED] dark:border-[#262F3D]"
    >
      <div className="grid grid-cols-4 h-full max-w-lg mx-auto">
        {items.map((item) => {
          const active = item.matches(route.section);
          return (
            <a
              key={item.key}
              href={item.path}
              onClick={(e) => {
                e.preventDefault();
                navigate(item.path);
              }}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[11px] font-medium transition-colors ${
                active
                  ? 'text-[#2563EB] dark:text-[#60A5FA]'
                  : 'text-[#475569] dark:text-[#94A3B8]'
              }`}
            >
              {item.icon}
              <span className="truncate max-w-[82px]">{item.label}</span>
            </a>
          );
        })}
      </div>
    </nav>
  );
}
