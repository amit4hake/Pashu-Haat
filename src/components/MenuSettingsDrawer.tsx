import {
  Building2,
  Globe,
  Home,
  LogIn,
  LogOut,
  MapPin,
  MessageCircle,
  Package,
  PlusCircle,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { AppUser, LanguageCode } from '../types/livestock';
import { getTranslation, LANGUAGE_OPTIONS } from '../data/translations';
import { APP_LOGO_IMAGE } from '../data/starterListings';
import type { AppView } from './Header';

interface MenuSettingsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  user: AppUser | null;
  isAdmin: boolean;
  onOpenAuth: () => void;
  onSignOut: () => void;
  lang: LanguageCode;
  onChangeLang: (lang: LanguageCode) => void;
  freeDeliveryOnly: boolean;
  onToggleFreeDeliveryOnly: () => void;
}

export function MenuSettingsDrawer({
  isOpen,
  onClose,
  activeView,
  onNavigate,
  user,
  isAdmin,
  onOpenAuth,
  onSignOut,
  lang,
  onChangeLang,
  freeDeliveryOnly,
  onToggleFreeDeliveryOnly,
}: MenuSettingsDrawerProps) {
  if (!isOpen) return null;

  const t = getTranslation(lang);
  const isHindi = lang !== 'en';

  const go = (view: AppView) => {
    onNavigate(view);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-start bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-label="Menu and Settings"
    >
      <div className="w-full max-w-sm bg-white h-full flex flex-col shadow-2xl">
        {/* Header with Hindi Logo + Motivation */}
        <div className="p-5 border-b border-stone-200 flex items-center justify-between gap-3 bg-[#FFFBF2]">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={APP_LOGO_IMAGE}
              alt="पशुहाट"
              referrerPolicy="no-referrer"
              className="w-11 h-11 rounded-xl object-cover border border-amber-300 shrink-0"
            />
            <div className="min-w-0">
              <p className="font-display text-lg font-bold text-[#9F2089] leading-tight">
                {t.brandHindi}
              </p>
              <p className="text-[11px] text-stone-600 truncate">{t.logoMotivation}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings menu"
            className="p-2 text-stone-500 hover:text-stone-900 rounded-lg cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Account Card */}
          <div className="p-4 rounded-xl bg-[#FDF2FA] border border-[#F3CBEB]">
            {user ? (
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#9F2089] truncate">
                    {user.displayName}
                  </p>
                  <p className="text-xs font-mono text-stone-700 truncate mt-0.5">
                    {user.phone ? `+91 ${user.phone}` : user.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSignOut();
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#9F2089] bg-white border border-[#F3CBEB] rounded-lg cursor-pointer shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{t.signOut}</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-stone-900">
                    {isHindi ? 'अपना खाता लॉगिन करें' : 'Sign in to PashuHaat'}
                  </p>
                  <p className="text-[11px] text-stone-600">
                    {isHindi ? '10-अंक मोबाइल OTP या Google' : '10-digit Mobile OTP or Google'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAuth();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#9F2089] rounded-lg cursor-pointer shrink-0"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{t.signIn}</span>
                </button>
              </div>
            )}
          </div>

          {/* All Navigation & Essential Settings */}
          <div>
            <p className="text-xs font-semibold text-stone-500 mb-2.5 flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{isHindi ? 'सभी मुख्य सेवाएं और सेटिंग्स' : 'All Services & Settings'}</span>
            </p>
            <div className="space-y-1.5">
              {[
                { id: 'browse' as AppView, label: t.navBrowse, icon: Home },
                { id: 'sell' as AppView, label: t.navSell, icon: PlusCircle },
                { id: 'payments' as AppView, label: t.navPayments, icon: Building2 },
                { id: 'addresses' as AppView, label: t.navAddresses, icon: MapPin },
                { id: 'orders' as AppView, label: t.navOrders, icon: Package },
              ].map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => go(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#9F2089] text-white'
                        : 'text-stone-800 hover:bg-stone-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => go('admin')}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                    activeView === 'admin'
                      ? 'bg-[#9F2089] text-white'
                      : 'bg-[#FDF2FA] text-[#9F2089] border border-[#F3CBEB]'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>{t.navAdmin} (9241287617)</span>
                </button>
              )}
            </div>
          </div>

          {/* Language Settings (All Languages, Default Hindi) */}
          <div>
            <p className="text-xs font-semibold text-stone-500 mb-2.5 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5" />
              <span>{isHindi ? 'भाषा चुनें (सभी भाषाएं)' : 'Select Language (All Languages)'}</span>
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => onChangeLang(opt.code)}
                  className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition-colors cursor-pointer truncate ${
                    lang === opt.code
                      ? 'bg-[#9F2089] text-white border-[#9F2089]'
                      : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Marketplace Preferences */}
          <div className="space-y-3 pt-2 border-t border-stone-200">
            <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#F8F7FA] border border-stone-200 cursor-pointer">
              <div>
                <p className="text-xs font-semibold text-stone-900">
                  {isHindi ? 'केवल मुफ्त डिलीवरी पशु दिखाएं' : 'Free Delivery Only Filter'}
                </p>
                <p className="text-[11px] text-stone-500">
                  {isHindi ? 'दूरी सीमा वाले ऑफर प्राथमिकता से देखें' : 'Prioritize animals with free radius delivery'}
                </p>
              </div>
              <input
                type="checkbox"
                checked={freeDeliveryOnly}
                onChange={onToggleFreeDeliveryOnly}
                className="w-4 h-4 accent-[#038D63]"
              />
            </label>

            <a
              href="https://wa.me/919241287617"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[#038D63] hover:bg-emerald-100 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <MessageCircle className="w-4 h-4 shrink-0" />
                <div>
                  <p className="text-xs font-semibold">
                    {isHindi ? 'व्हाट्सएप सहायता केंद्र' : 'WhatsApp Help & Support'}
                  </p>
                  <p className="text-[11px] font-mono">+91 9241287617</p>
                </div>
              </div>
              <span className="text-xs font-semibold">Chat</span>
            </a>

            <div className="p-3.5 rounded-xl bg-[#F8F7FA] border border-stone-200 text-xs space-y-1">
              <p className="font-bold text-[#9F2089]">pashutaalmel.Com</p>
              <p className="font-semibold text-stone-900">A K Yadav</p>
              <p className="text-[11px] text-stone-600 leading-relaxed">
                Village-Ghongheya, Laxmanpur, Block-Benipur, Darbhanga, Bihar, Pin - 847201
              </p>
              <p className="text-[11px] text-stone-700 break-words">
                Business Query:{' '}
                <a href="mailto:amitjiydv4sindia@gmail.com" className="text-[#9F2089] underline">
                  amitjiydv4sindia@gmail.com
                </a>
              </p>
              <p className="text-[11px] font-mono text-stone-800">Mobile: 9241287617</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
