import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { ArchiveView } from '../types/archive';

interface HeaderProps {
  activeView: ArchiveView;
  onSelectView: (view: ArchiveView) => void;
  onQuickImport: () => void;
}

const NAV_ITEMS: { id: ArchiveView; label: string }[] = [
  { id: 'gallery', label: '典藏總覽' },
  { id: 'ledger', label: '歷年名錄' },
  { id: 'import', label: '批次匯入' },
  { id: 'analytics', label: '統計年表' },
];

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onSelectView,
  onQuickImport,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (view: ArchiveView) => {
    onSelectView(view);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FBF9F5]/95 backdrop-blur-sm border-b border-[#E4DDD0]">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('gallery')}
          className="text-left font-editorial text-base sm:text-lg font-semibold tracking-tight text-[#1C1917] hover:text-[#1E3A8A] transition-colors whitespace-nowrap shrink-0 truncate max-w-[240px] sm:max-w-[420px] lg:max-w-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] rounded"
          title="宜蘭縣員山鄉七賢國民小學榮譽事蹟數位典藏館"
        >
          宜蘭縣員山鄉七賢國民小學榮譽事蹟數位典藏館
        </button>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label="主導覽列"
          className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#57534E]"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`relative py-5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] rounded ${
                  isActive
                    ? 'text-[#1E3A8A] font-semibold'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#1E3A8A]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary CTA */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onQuickImport}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-medium text-white bg-[#1E3A8A] hover:bg-[#172D6B] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1E3A8A]"
          >
            匯入典藏資料
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? '關閉選單' : '開啟選單'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden p-2.5 text-[#1C1917] hover:bg-[#EFEAE0] rounded-md transition-colors"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#E4DDD0] bg-[#FBF9F5] px-4 py-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full text-left px-3 py-2.5 text-sm rounded-md transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#1E3A8A]/10 text-[#1E3A8A] font-semibold'
                    : 'text-[#44403C] hover:bg-[#F3EFE6]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <div className="pt-2 border-t border-[#E4DDD0]">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onQuickImport();
              }}
              className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#1E3A8A] rounded-md"
            >
              匯入典藏資料
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
