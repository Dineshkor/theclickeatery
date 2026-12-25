import { Navigate, Route, Routes } from 'react-router';
import AdminPage from './pages/AdminPage.tsx';
import MenuPage from './pages/MenuPage.tsx';
import CheckoutPage from './pages/CheckoutPage.tsx';
import OrderSentPage from './pages/OrderSentPage.tsx';
import QrGeneratorPage from './pages/QrGeneratorPage.tsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<MenuPage />} />
      <Route path="/checkout" element={<CheckoutPage />} />
      <Route path="/order-sent" element={<OrderSentPage />} />
      <Route path="/qr" element={<QrGeneratorPage />} />
      <Route path="/admin" element={<AdminPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
