import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { AppDataProvider } from './context/AppDataContext';
import { HomePage } from './pages/HomePage';

const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })),
);
const TelegramMiniAppPage = lazy(() =>
  import('./pages/TelegramMiniAppPage').then((m) => ({
    default: m.TelegramMiniAppPage,
  })),
);

export default function App() {
  return (
    <AppDataProvider>
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center bg-[#f2f4f7] text-sm font-medium text-[#4e5968]">
            Загрузка модуля техцентра...
          </div>
        }
      >
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/tma" element={<TelegramMiniAppPage />} />
        </Routes>
      </Suspense>
    </AppDataProvider>
  );
}
