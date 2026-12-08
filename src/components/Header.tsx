import { Globe, Menu, Mic, MicOff, ShieldCheck, ShoppingBag } from 'lucide-react';
import type { AppUser, LanguageCode } from '../types/livestock';
import { getTranslation, LANGUAGE_OPTIONS } from '../data/translations';
import { APP_LOGO_IMAGE } from '../data/starterListings';

export type AppView = 'browse' | 'sell' | 'addresses' | 'payments' | 'orders' | 'admin';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  cartCount: number;
  onOpenCart: () => void;
  onOpenMenuDrawer: () => void;
  user: AppUser | null;
  isAdmin: boolean;
  onOpenAuth: () => void;
  onSignOut: () => void;
  lang: LanguageCode;
  onChangeLang: (lang: LanguageCode) => void;
  isListening: boolean;
  onToggleVoice: () => void;
}

export function Header({
  activeView,
  onNavigate,
  cartCount,
  onOpenCart,
  onOpenMenuDrawer,
  user,
  isAdmin,
  onOpenAuth,
  onSignOut,
  lang,
  onChangeLang,
  isListening,
  onToggleVoice,
}: HeaderProps) {
  const t = getTranslation(lang);
  const userLabel = user?.phone
    ? user.phone
    : user?.displayName?.split(' ')[0] || user?.email?.split('@')[0] || 'Account';

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-sm border-b border-stone-200">
      <div className="max-w-[1280px] mx-auto px-2.5 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-1.5 sm:gap-4">
        {/* Left Cluster: 3-Line Menu + Language Selector + Hindi Logo */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onOpenMenuDrawer}
            aria-label="Open all settings and menu"
            className="p-1.5 sm:p-2 rounded-lg border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-800 cursor-pointer shrink-0"
          >
            <Menu className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          {/* Language Selector right next to 3-line menu (Default Hindi, All Languages) */}
          <label className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-1 sm:py-1.5 bg-[#FDF2FA] border border-[#F3CBEB] rounded-lg text-[11px] sm:text-xs font-semibold text-[#9F2089] shrink-0">
            <Globe className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
            <select
              aria-label="Select Language"
              value={lang}
              onChange={(e) => onChangeLang(e.target.value as LanguageCode)}
              className="bg-transparent focus:outline-none cursor-pointer pr-0.5 text-[11px] sm:text-xs font-semibold text-[#9F2089] max-w-[62px] sm:max-w-none"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code} className="text-stone-900">
                  {opt.shortLabel}
                </option>
              ))}
            </select>
          </label>

          {/* Hindi Brand Logo + Small Motivation Line */}
          <button
            type="button"
            onClick={() => onNavigate('browse')}
            className="inline-flex items-center gap-1.5 sm:gap-2 whitespace-nowrap min-w-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#9F2089] text-left"
          >
            <img
              src={APP_LOGO_IMAGE}
              alt="पशुहाट लोगो"
              referrerPolicy="no-referrer"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg object-cover border border-amber-300 shrink-0"
            />
            <div className="leading-tight min-w-0">
              <span className="font-display text-base sm:text-xl font-bold tracking-tight text-[#9F2089] block truncate">
                {t.brandHindi}
              </span>
              <span className="hidden sm:block text-[10px] font-medium text-stone-500">
                {t.logoMotivation}
              </span>
            </div>
          </button>
        </div>

        {/* Center Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-5 text-xs font-semibold text-stone-600">
          {[
            { id: 'browse' as AppView, label: t.navBrowse },
            { id: 'sell' as AppView, label: t.navSell },
            { id: 'payments' as AppView, label: t.navPayments },
            { id: 'addresses' as AppView, label: t.navAddresses },
            { id: 'orders' as AppView, label: t.navOrders },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                activeView === item.id
                  ? 'text-[#9F2089] border-[#9F2089]'
                  : 'border-transparent hover:text-stone-900'
              }`}
            >
              {item.label}
            </button>
          ))}

          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                activeView === 'admin'
                  ? 'text-[#9F2089] border-[#9F2089]'
                  : 'text-[#9F2089] border-transparent hover:border-[#9F2089]/50'
              }`}
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{t.navAdmin}</span>
            </button>
          )}
        </nav>

        {/* Right Cluster: Live Voice Mic + Admin badge + Bag + Auth */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleVoice}
            aria-label={isListening ? 'Stop voice search' : 'Tap to speak and search'}
            title={lang === 'en' ? 'Tap once & speak to search' : 'एक बार टैप कर बोलकर सर्च करें'}
            className={`p-1.5 sm:p-2 rounded-lg border transition-colors cursor-pointer shrink-0 ${
              isListening
                ? 'bg-red-600 text-white border-red-600'
                : 'bg-[#FDF2FA] text-[#9F2089] border-[#F3CBEB] hover:bg-[#FAE6F6]'
            }`}
          >
            {isListening ? (
              <MicOff className="w-4 h-4" />
            ) : (
              <Mic className="w-4 h-4" />
            )}
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              aria-label="Open Admin Console"
              className="lg:hidden p-1.5 sm:p-2 text-[#9F2089] bg-[#FDF2FA] border border-[#F3CBEB] rounded-lg cursor-pointer shrink-0"
            >
              <ShieldCheck className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-1 px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold text-[#9F2089] bg-[#FDF2FA] border border-[#F3CBEB] rounded-lg tabular-nums whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
            <span>({cartCount})</span>
          </button>

          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              title={`Signed in as ${userLabel}. Click to sign out.`}
              className="inline-flex items-center px-2 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-semibold text-[#9F2089] bg-[#FDF2FA] border border-[#F3CBEB] rounded-lg hover:bg-[#FAE6F6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="hidden sm:inline">{userLabel} · </span>
              <span>{t.signOut}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center px-2.5 sm:px-4 py-1.5 text-[11px] sm:text-xs font-semibold text-white bg-[#9F2089] rounded-lg hover:bg-[#841972] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.signIn}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
