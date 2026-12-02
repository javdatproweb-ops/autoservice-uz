import { Link } from 'react-router-dom';
import { Wrench } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { toTelHref } from '../utils/formatters';

export function Footer() {
  const { settings } = useAppData();

  return (
    <footer className="bg-[#141920] text-[#cbd5e1] py-10 border-t border-[#1e293b]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#0b57d0] text-white flex items-center justify-center">
              <Wrench className="w-4 h-4" />
            </div>
            <span className="font-display text-sm font-bold text-white">
              {settings.brandName}
            </span>
          </div>
          <p className="text-xs text-[#94a3b8] max-w-md">{settings.address}</p>
          <p className="text-xs text-[#94a3b8]">{settings.workHours}</p>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 text-xs">
          <a
            href={toTelHref(settings.phone)}
            className="font-semibold text-white hover:text-[#60a5fa] transition-colors"
          >
            {settings.phone}
          </a>
          <Link to="/tma" className="hover:text-white transition-colors">
            Открыть Telegram Mini App
          </Link>
          <Link to="/admin" className="hover:text-white transition-colors">
            Панель администратора
          </Link>
        </div>
      </div>
    </footer>
  );
}
