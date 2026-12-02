import { Route, Routes } from 'react-router-dom';
import { AppDataProvider } from './context/AppDataContext';
import { HomePage } from './pages/HomePage';
import { AdminPage } from './pages/AdminPage';
import { TelegramMiniAppPage } from './pages/TelegramMiniAppPage';

export default function App() {
  return (
    <AppDataProvider>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/tma" element={<TelegramMiniAppPage />} />
      </Routes>
    </AppDataProvider>
  );
}
