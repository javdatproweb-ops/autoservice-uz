import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Clock, Search, ShieldCheck } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { SERVICE_CATEGORY_LABELS } from '../data/initialData';
import type { ServiceCategory } from '../types/domain';
import { formatUzs } from '../utils/formatters';

interface ServicesSectionProps {
  onPickServiceForBooking: (serviceTitle: string) => void;
}

const CATEGORIES: Array<ServiceCategory | 'all'> = [
  'all',
  'maintenance',
  'diagnostics',
  'suspension',
  'engine',
  'brakes',
  'tires',
];

export function ServicesSection({
  onPickServiceForBooking,
}: ServicesSectionProps) {
  const { services } = useAppData();
  const [activeCategory, setActiveCategory] = useState<ServiceCategory | 'all'>(
    'all',
  );
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return services.filter((srv) => {
      const categoryOk =
        activeCategory === 'all' || srv.category === activeCategory;
      if (!categoryOk) return false;
      if (!q) return true;
      return (
        srv.title.toLowerCase().includes(q) ||
        srv.popularModels.toLowerCase().includes(q) ||
        srv.description.toLowerCase().includes(q)
      );
    });
  }, [services, activeCategory, searchQuery]);

  function handleSelectService(title: string) {
    onPickServiceForBooking(title);
    document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <section
      id="services"
      className="py-12 sm:py-16 border-b border-[#d5dce4] bg-white"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#12161c]">
              Прайс-лист на слесарные работы и диагностику
            </h2>
            <p className="text-sm sm:text-base text-[#4e5968] mt-2 max-w-[65ch]">
              Все расценки указаны в узбекских сумах. Перед началом ремонта мастер приемщик печатает лист согласования с точной суммой.
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-[#4e5968] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Поиск по услуге или модели..."
              aria-label="Поиск по услугам автосервиса"
              className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-[#d5dce4] bg-[#f8fafc] text-sm text-[#12161c] focus:outline-none focus:border-[#0b57d0]"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 mb-8">
          {CATEGORIES.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`relative px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'text-white'
                    : 'bg-[#f2f4f7] text-[#12161c] hover:bg-[#e5e9f0]'
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="service-category-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-[#141920]"
                  />
                ) : null}
                <span className="relative z-10">
                  {SERVICE_CATEGORY_LABELS[cat]}
                </span>
              </button>
            );
          })}
        </div>

        {filteredServices.length === 0 ? (
          <div className="border border-[#d5dce4] rounded-xl p-8 text-center bg-[#f8fafc]">
            <p className="text-base font-semibold text-[#12161c]">
              По вашему запросу работы не найдены
            </p>
            <p className="text-sm text-[#4e5968] mt-1">
              Сбросьте фильтр или напишите симптом дежурному ИИ-ассистенту в правом нижнем углу экрана.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory('all');
                setSearchQuery('');
              }}
              className="mt-4 px-4 py-2 rounded-lg bg-[#0b57d0] text-white text-sm font-semibold cursor-pointer"
            >
              Показать все услуги
            </button>
          </div>
        ) : (
          <motion.div
            layout
            className="grid grid-cols-1 md:grid-cols-2 gap-4"
            data-testid="services-grid"
          >
            <AnimatePresence mode="popLayout">
              {filteredServices.map((srv) => (
                <motion.article
                  layout
                  key={srv.id}
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.2 }}
                  data-testid={`service-card-${srv.id}`}
                  className="border border-[#d5dce4] rounded-xl p-5 bg-[#fcfdfe] flex flex-col justify-between gap-4 hover:border-[#0b57d0] transition-colors"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <span className="inline-block px-2.5 py-1 rounded bg-[#eef2f6] text-[#4e5968] text-xs font-semibold">
                        {SERVICE_CATEGORY_LABELS[srv.category]}
                      </span>
                      <span
                        data-testid={`service-price-${srv.id}`}
                        className="text-lg sm:text-xl font-bold text-[#0b57d0] shrink-0"
                      >
                        {formatUzs(srv.priceUzs)}
                      </span>
                    </div>

                    <h3 className="text-base sm:text-lg font-semibold text-[#12161c] font-sans tracking-normal">
                      {srv.title}
                    </h3>

                    <p className="text-sm text-[#4e5968] leading-relaxed">
                      {srv.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#e5eaf0] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#4e5968]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#0b57d0]" />
                        {srv.durationMinutes} мин
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#15803d]" />
                        Гарантия {srv.warrantyMonths} мес.
                      </span>
                      <span className="text-[#12161c] font-medium">
                        {srv.popularModels}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSelectService(srv.title)}
                      className="px-3.5 py-2 rounded-lg bg-[#f2f4f7] hover:bg-[#0b57d0] hover:text-white text-[#12161c] text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Записаться на работу
                    </button>
                  </div>
                </motion.article>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </section>
  );
}
