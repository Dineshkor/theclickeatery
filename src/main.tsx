import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import '@fontsource/josefin-sans/700.css';
import '@fontsource/karla/400.css';
import '@fontsource/karla/500.css';
import '@fontsource/karla/700.css';
// Fraunces (@fontsource-variable/fraunces) is declared with a Latin-only @font-face in
// index.css, because the package CSS entry points also bundle latin-ext and vietnamese faces.
import './index.css';
import App from './App.tsx';
import { OrderProvider } from './state/OrderContext.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <OrderProvider>
        <App />
      </OrderProvider>
    </BrowserRouter>
  </StrictMode>,
);
