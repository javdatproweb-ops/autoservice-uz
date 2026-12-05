import { motion } from 'motion/react';
import { Award, CheckCircle2, Navigation, Star } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { formatUzs } from '../utils/formatters';

const MASTERS = [
  {
    name: 'Бахтияр Рахимов',
    role: 'Старший диагност-автоэлектрик и специалист по гибридам',
    experience: 'Стаж 14 лет',
    specialization: 'BYD Song Plus DM-i, Chazor, Chevrolet Tracker 2, Onix',
    detail:
      'Профильная диагностика высоковольтных батарей, блоков управления двигателем, ремонт CAN-шины и калибровка радаров.',
  },
  {
    name: 'Шерзод Усманов',
    role: 'Мастер агрегатного участка (АКПП и двигатели)',
    experience: 'Стаж 11 лет',
    specialization: 'АКПП GM 6T30 / 6T40, Aisin, моторы B15D2 под ГБО',
    detail:
      'Аппаратное обслуживание автоматических трансмиссий, регулировка тепловых зазоров клапанов микрометром и эндоскопия цилиндров.',
  },
  {
    name: 'Тимур Юлдашев',
    role: 'Мастер стенда 3D развал-схождения и подвески',
    experience: 'Стаж 9 лет',
    specialization: 'Стенд Hunter HawkEye Elite, геометрия шасси до R22',
    detail:
      'Точная настройка углов установки колес с учетом развесовки, дефектовка сайлентблоков и рулевых реек.',
  },
];

const REVIEWS = [
  {
    author: 'Сардор М.',
    car: 'Chevrolet Cobalt 2023 (ГБО метан)',
    work: 'Регулировка клапанов и чистка форсунок',
    paidUzs: 970000,
    text: 'На холодную плавали обороты. Оставил машину утром, через 4 часа забрал с распечаткой зазоров по каждому цилиндру. Мотор работает ровно, цена в сумах совпала один в один с предварительным расчетом.',
  },
  {
    author: 'Дильшод А.',
    car: 'BYD Song Plus DM-i',
    work: 'Плановое ТО и компьютерная диагностика батареи',
    paidUzs: 1010000,
    text: 'Понравилось, что разрешают стоять рядом с подъемником в чистой ремзоне. Проверили состояние всех ячеек ВВБ сканером, поменяли масло 0W-20 и салонные фильтры за 50 минут.',
  },
  {
    author: 'Рустам К.',
    car: 'Kia K5 2.5',
    work: 'Замена передних колодок и 3D развал-схождение',
    paidUzs: 400000,
    text: 'Записался через Telegram Mini App на 15:00, заехал на пост минута в минуту без живой очереди. Направляющие суппортов вычистили и смазали, выдали гарантийный лист на 12 месяцев.',
  },
];

export function MastersAndReviewsSection() {
  const { settings } = useAppData();

  return (
    <section className="py-12 sm:py-16 border-b border-[#d5dce4] bg-[#f2f4f7]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        {/* Мастера техцентра */}
        <div>
          <div className="max-w-2xl mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#12161c]">
              Команда профильных мастеров СТО
            </h2>
            <p className="text-sm sm:text-base text-[#4e5968] mt-2">
              За каждым постом закреплен профильный механик с персональной ответственностью в заказ-наряде.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {MASTERS.map((master, idx) => (
              <motion.article
                key={master.name}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.25, delay: idx * 0.06 }}
                className="bg-white border border-[#d5dce4] rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#e8f0fe] text-[#0842a0] text-xs font-semibold">
                      <Award className="w-3.5 h-3.5" />
                      {master.experience}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-[#12161c] font-sans tracking-normal">
                    {master.name}
                  </h3>
                  <p className="text-xs font-semibold text-[#0b57d0]">
                    {master.role}
                  </p>
                  <p className="text-sm text-[#4e5968] leading-relaxed">
                    {master.detail}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#e5eaf0] text-xs text-[#12161c]">
                  <span className="text-[#4e5968] block mb-0.5">
                    Специализация по маркам:
                  </span>
                  <span className="font-semibold">{master.specialization}</span>
                </div>
              </motion.article>
            ))}
          </div>
        </div>

        {/* Отзывы клиентов Ташкента с реальными чеками в сумах */}
        <div>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#12161c]">
                Закрытые заказ-наряды и отзывы владельцев
              </h2>
              <p className="text-sm sm:text-base text-[#4e5968] mt-2">
                Примеры реальных обращений с итоговой суммой по кассе в сумах.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href="https://yandex.uz/maps/?text=Ташкент+проспект+Бунёдкор+42А"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-[#d5dce4] text-xs font-semibold text-[#12161c] hover:border-[#0b57d0] transition-colors"
              >
                <Navigation className="w-3.5 h-3.5 text-[#0b57d0]" />
                Маршрут в Яндекс Go
              </a>
              <a
                href="https://2gis.uz/tashkent/search/Бунёдкор%2042А"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-[#d5dce4] text-xs font-semibold text-[#12161c] hover:border-[#0b57d0] transition-colors"
              >
                <Navigation className="w-3.5 h-3.5 text-[#15803d]" />
                Открыть в 2GIS Ташкент
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {REVIEWS.map((rev) => (
              <article
                key={rev.author}
                className="bg-white border border-[#d5dce4] rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-[#12161c]">
                      {rev.author}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-[#eab308]">
                      <Star className="w-3.5 h-3.5 fill-current" />
                      <Star className="w-3.5 h-3.5 fill-current" />
                      <Star className="w-3.5 h-3.5 fill-current" />
                      <Star className="w-3.5 h-3.5 fill-current" />
                      <Star className="w-3.5 h-3.5 fill-current" />
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-[#0b57d0]">
                    {rev.car}
                  </p>
                  <p className="text-sm text-[#4e5968] leading-relaxed">
                    «{rev.text}»
                  </p>
                </div>

                <div className="pt-3 border-t border-[#e5eaf0] flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1 text-[#15803d] font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {rev.work}
                  </span>
                  <span className="font-bold text-[#12161c] shrink-0">
                    {formatUzs(rev.paidUzs)}
                  </span>
                </div>
              </article>
            ))}
          </div>

          <p className="mt-5 text-xs text-[#4e5968]">
            Ориентир заезда в боксы: {settings.address}. Бесплатная охраняемая парковка для клиентов СТО.
          </p>
        </div>
      </div>
    </section>
  );
}
