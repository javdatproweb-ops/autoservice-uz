import { Link } from 'react-router-dom';
import { ArrowLeft, Smartphone } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { formatUzs } from '../utils/formatters';

export function TelegramMiniAppPage() {
  const { settings, services } = useAppData();

  return (
    <div
      data-testid="tma-root"
      className="min-h-screen bg-[#f2f4f7] flex flex-col max-w-md mx-auto border-x border-[#d5dce4]"
    >
      <header className="bg-[#141920] text-white p-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Smartphone className="w-4 h-4 text-[#60a5fa]" />
          <span className="font-display text-sm font-bold">
            {settings.brandName} Mini App
          </span>
        </div>
        <Link
          to="/"
          className="inline-flex items-center gap-1 text-xs text-[#93c5fd] hover:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          На сайт
        </Link>
      </header>

      <main className="p-4 space-y-4 flex-1">
        <div className="bg-white border border-[#d5dce4] rounded-xl p-4">
          <p className="text-xs text-[#4e5968]">{settings.address}</p>
          <p className="text-sm font-bold text-[#12161c] mt-1">
            Свободно постов: {settings.freeBays} из {settings.totalBays}
          </p>
        </div>

        <div className="space-y-2.5">
          {services.slice(0, 5).map((srv) => (
            <div
              key={srv.id}
              className="bg-white border border-[#d5dce4] rounded-xl p-3.5 flex items-center justify-between gap-3"
            >
              <span className="text-xs font-medium text-[#12161c]">
                {srv.title}
              </span>
              <span className="text-xs font-bold text-[#0b57d0] shrink-0">
                {formatUzs(srv.priceUzs)}
              </span>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
