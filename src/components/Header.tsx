import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Clock, MapPin, Menu, Phone, ShieldCheck, Smartphone, Wrench, X } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { toTelHref } from '../utils/formatters';

export function Header() {
  const { settings } = useAppData();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isHome = location.pathname === '/';

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#d5dce4]">
      <div className="bg-[#141920] text-[#e2e8f0] text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-4 flex-wrap">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#60a5fa] shrink-0" />
              <span>{settings.address}</span>
            </span>
            <span className="hidden md:inline-flex items-center gap-1.5 text-[#cbd5e1]">
              <Clock className="w-3.5 h-3.5 text-[#60a5fa] shrink-0" />
              <span>{settings.workHours}</span>
            </span>
          </div>

          <div className="flex items-center gap-4">
            <span
              data-testid="bay-status-indicator"
              className="inline-flex items-center gap-1.5 font-medium text-white"
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  settings.freeBays > 0 ? 'bg-[#22c55e]' : 'bg-[#f59e0b]'
                }`}
              />
              Свободно постов: {settings.freeBays} из {settings.totalBays}
            </span>
            <Link
              to="/tma"
              className="inline-flex items-center gap-1 text-[#93c5fd] hover:text-white transition-colors"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Mini App</span>
            </Link>
            <Link
              to="/admin"
              data-testid="nav-admin-link"
              className="inline-flex items-center gap-1 text-[#cbd5e1] hover:text-white transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Админ-панель</span>
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-lg bg-[#0b57d0] text-white flex items-center justify-center">
            <Wrench className="w-5 h-5" />
          </div>
          <div>
            <span
              data-testid="brand-name"
              className="font-display text-base font-bold tracking-tight text-[#12161c] block leading-none"
            >
              {settings.brandName}
            </span>
            <span className="text-xs text-[#4e5968] block mt-0.5">
              Техцентр в Ташкенте
            </span>
          </div>
        </Link>

        {isHome ? (
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#12161c]">
            <a href="#calculator" className="hover:text-[#0b57d0] transition-colors">
              Калькулятор ТО
            </a>
            <a href="#services" className="hover:text-[#0b57d0] transition-colors">
              Прайс в сумах
            </a>
            <a href="#workflow" className="hover:text-[#0b57d0] transition-colors">
              Порядок ремонта
            </a>
            <a href="#booking" className="hover:text-[#0b57d0] transition-colors">
              Запись и обратная связь
            </a>
          </nav>
        ) : (
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium">
            <Link to="/" className="text-[#0b57d0] hover:underline">
              Вернуться на главную страницу СТО
            </Link>
          </nav>
        )}

        <div className="hidden sm:flex items-center gap-3">
          <a
            href={toTelHref(settings.phone)}
            data-testid="header-phone"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#12161c] hover:text-[#0b57d0] transition-colors"
          >
            <Phone className="w-4 h-4 text-[#0b57d0]" />
            <span>{settings.phone}</span>
          </a>
          {isHome ? (
            <a
              href="#booking"
              className="px-4 py-2 rounded-lg bg-[#0b57d0] hover:bg-[#0842a0] text-white text-sm font-semibold transition-colors"
            >
              Записаться в бокс
            </a>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          aria-label="Открыть меню навигации"
          className="sm:hidden p-2 rounded-lg border border-[#d5dce4] text-[#12161c]"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      <AnimatePresence>
        {mobileMenuOpen ? (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="sm:hidden overflow-hidden border-t border-[#d5dce4] bg-white px-4 py-4 space-y-3"
          >
            <a
              href={toTelHref(settings.phone)}
              className="flex items-center gap-2 text-base font-semibold text-[#12161c]"
            >
              <Phone className="w-4 h-4 text-[#0b57d0]" />
              <span>{settings.phone}</span>
            </a>
            {isHome ? (
              <div className="grid grid-cols-2 gap-2 text-sm font-medium pt-1">
                <a
                  href="#calculator"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2.5 rounded-lg bg-[#f2f4f7]"
                >
                  Калькулятор ТО
                </a>
                <a
                  href="#services"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2.5 rounded-lg bg-[#f2f4f7]"
                >
                  Прайс в сумах
                </a>
                <a
                  href="#workflow"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2.5 rounded-lg bg-[#f2f4f7]"
                >
                  Порядок ремонта
                </a>
                <a
                  href="#booking"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2.5 rounded-lg bg-[#0b57d0] text-white text-center"
                >
                  Записаться
                </a>
              </div>
            ) : (
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="block p-2.5 rounded-lg bg-[#f2f4f7] text-sm font-medium"
              >
                На главную СТО
              </Link>
            )}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
