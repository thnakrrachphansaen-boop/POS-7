import React, {useEffect} from 'react';
import {
  ChevronRight,
  FilePlus2,
  FileText,
  Home,
  PlaySquare,
  Settings,
  Volume2,
  VolumeX,
  Film,
  Moon,
  Sun,
  QrCode,
} from 'lucide-react';
import type {MediaSettings, StoreSettings, TabId} from '../types/pos';

interface SideMenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onOpenQuickQr: () => void;
  settings: StoreSettings;
  onUpdateSettings: (next: StoreSettings) => void;
  media: MediaSettings;
  onUpdateMedia: (next: MediaSettings) => void;
  transactionCount: number;
}

export const SideMenuDrawer: React.FC<SideMenuDrawerProps> = ({
  isOpen,
  onClose,
  activeTab,
  onSelectTab,
  onOpenQuickQr,
  settings,
  onUpdateSettings,
  media,
  onUpdateMedia,
  transactionCount,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const menuItems: {
    id: TabId | 'quick-qr';
    label: string;
    desc: string;
    icon: React.ComponentType<{className?: string}>;
  }[] = [
    {
      id: 'home',
      label: 'หน้าแรก',
      desc: 'เครื่องคิดเงินและรับชำระลูกค้า',
      icon: Home,
    },
    {
      id: 'quick-qr',
      label: 'QR รับด่วน',
      desc: 'สร้าง QR เพื่อส่งให้ผู้อื่นสแกน · ไม่บันทึกรายได้ร้านค้า',
      icon: QrCode,
    },
    {
      id: 'history',
      label: 'รายได้',
      desc: `ประวัติการรับชำระ · ${transactionCount} รายการ`,
      icon: FileText,
    },
    {
      id: 'video',
      label: 'วิดีโอและภาพเคลื่อนไหว',
      desc: 'เลือกแบนเนอร์ VDO และข้อความวิ่ง',
      icon: PlaySquare,
    },
    {
      id: 'label-studio',
      label: 'สร้างกระดาษเปล่า',
      desc: 'ออกแบบใบปะหน้า ข้อความ บาร์โค้ด และ QR อิสระ',
      icon: FilePlus2,
    },
    {
      id: 'settings',
      label: 'ตั้งค่าทั้งหมด',
      desc: 'โลโก้ร้านค้า QR รับเงิน และอุปกรณ์',
      icon: Settings,
    },
  ];

  const handleNavigate = (tab: TabId) => {
    onSelectTab(tab);
    onClose();
  };

  return (
    <div
      className={`fixed inset-0 z-50 ${isOpen ? 'pointer-events-auto' : 'pointer-events-none'}`}
      aria-hidden={!isOpen}
    >
      {/* Dimmed Backdrop */}
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-black/45 backdrop-blur-[2px] transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Right Side Slide Panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="เมนูและการตั้งค่า"
        className={`absolute inset-y-0 right-0 w-[86vw] max-w-sm bg-white shadow-2xl flex flex-col pt-safe pb-safe transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="h-1.5 w-full bg-[#00B14F] shrink-0" />

        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="font-display font-bold text-lg text-[#1A1D1F] truncate">
              เมนูและการตั้งค่า
            </h2>
            {activeTab === 'history' ? (
              <p className="text-xs text-slate-500 truncate mt-0.5">{settings.storeName.trim() || 'ข้อมูลร้านค้า'}</p>
            ) : (settings.storeName.trim() || settings.driverName.trim() || settings.driverSubInfo?.trim()) ? (
              <p className="text-xs text-slate-500 truncate mt-0.5">
                {settings.storeName.trim() || settings.driverName.trim()}
                {(settings.storeName.trim() || settings.driverName.trim()) && settings.driverSubInfo?.trim() ? ' · ' : ''}
                {settings.driverSubInfo?.trim() ?? ''}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ซ่อนแถบเมนูด้านข้าง"
            className="h-10 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-display text-xs font-semibold flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
          >
            <span>ปิด</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {/* Primary Navigation Menu (Moved from Bottom Bar) */}
          <div className="space-y-2">
            <p className="px-1 font-display text-xs font-semibold text-slate-500">
              เมนูหน้าจอหลัก
            </p>
            <div className="space-y-1.5">
              {menuItems.filter((item) => item.id !== 'quick-qr' || settings.showQuickQrMenu !== false).map((item) => {
                const Icon = item.icon;
                const isActive = item.id !== 'quick-qr' && activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id === 'quick-qr') { onOpenQuickQr(); onClose(); }
                      else handleNavigate(item.id);
                    }}
                    className={`w-full px-3.5 py-3 rounded-2xl border flex items-center gap-3.5 text-left transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#EAFBF1] border-[#00B14F]/40 text-[#00883D]'
                        : 'bg-white border-slate-200 hover:bg-slate-50 text-[#1A1D1F]'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isActive ? 'bg-[#00B14F] text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-display font-bold text-sm truncate">{item.label}</p>
                      <p
                        className={`text-xs truncate mt-0.5 ${
                          isActive ? 'text-[#00883D]/85' : 'text-slate-500'
                        }`}
                      >
                        {item.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Toggles inside Slide Drawer */}
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <p className="px-1 font-display text-xs font-semibold text-slate-500">
              ตั้งค่าด่วน
            </p>

            <div className="rounded-2xl border border-slate-200 divide-y divide-slate-100 bg-white">
              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {settings.colorMode === 'dark' ? <Moon className="w-5 h-5 text-indigo-500 shrink-0" /> : <Sun className="w-5 h-5 text-amber-500 shrink-0" />}
                  <div className="min-w-0">
                    <p className="font-display font-semibold text-sm text-[#1A1D1F] truncate">โหมดกลางวัน / กลางคืน</p>
                    <p className="text-[11px] text-slate-500">{settings.colorMode === 'dark' ? 'โหมดกลางคืน' : 'โหมดกลางวัน'}</p>
                  </div>
                </div>
                <button type="button" role="switch" aria-checked={settings.colorMode === 'dark'}
                  onClick={() => onUpdateSettings({...settings, colorMode: settings.colorMode === 'dark' ? 'light' : 'dark'})}
                  className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer shrink-0 ${settings.colorMode === 'dark' ? 'bg-indigo-600' : 'bg-amber-400'}`}>
                  <div className={`w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${settings.colorMode === 'dark' ? 'translate-x-5' : 'translate-x-0'}`} />
                </button>
              </div>
              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {settings.soundEnabled ? (
                    <Volume2 className="w-5 h-5 text-[#00B14F] shrink-0" />
                  ) : (
                    <VolumeX className="w-5 h-5 text-slate-400 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="font-display font-semibold text-sm text-[#1A1D1F] truncate">
                      เสียงปุ่มกดและรับเงิน
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.soundEnabled}
                  onClick={() =>
                    onUpdateSettings({...settings, soundEnabled: !settings.soundEnabled})
                  }
                  className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
                    settings.soundEnabled ? 'bg-[#00B14F]' : 'bg-slate-300'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                      settings.soundEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Film className="w-5 h-5 text-[#00B14F] shrink-0" />
                  <div className="min-w-0">
                    <p className="font-display font-semibold text-sm text-[#1A1D1F] truncate">
                      เล่น VDO / ภาพเคลื่อนไหวอัตโนมัติ
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={media.autoplay}
                  onClick={() => onUpdateMedia({...media, autoplay: !media.autoplay})}
                  className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
                    media.autoplay ? 'bg-[#00B14F]' : 'bg-slate-300'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                      media.autoplay ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            </div>
          </div>

        {/* Drawer Footer */}
        <div className="px-5 py-3 border-t border-slate-100 bg-slate-50 text-xs text-slate-500 flex items-center justify-between gap-2 shrink-0">
          <span className="font-display font-semibold text-[#00883D] truncate">
            {settings.footerText.trim()}
          </span>
          <span className="whitespace-nowrap shrink-0">POS-7</span>
        </div>
      </aside>
    </div>
  );
};
