import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import '@fontsource/marcellus/latin-400.css';
import '@fontsource-variable/hanken-grotesk';
import './base.css';
import { captureAttribution } from './lib/api';
import { SiteLayout } from './site/Layout';
import { Home } from './site/Home';
import { Product } from './site/Product';
import { Service } from './site/Service';
import { Checkout } from './site/Checkout';
import { OrderPage } from './site/OrderPage';
import { Demo } from './site/Demo';
import { Shop } from './site/Shop';
import { About } from './site/About';
import { Article, Journal } from './site/Journal';

const CaseStudy = lazy(() => import('./site/CaseStudy').then((m) => ({ default: m.CaseStudy })));
const Crm = lazy(() => import('./crm/Crm'));
captureAttribution();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename="/lumenhaus">
      <Routes>
        <Route element={<SiteLayout />}>
          <Route index element={<Home />} />
          <Route path="halo" element={<Product />} />
          <Route path="shop" element={<Shop />} />
          <Route path="shop/:sku" element={<Product />} />
          <Route path="about" element={<About />} />
          <Route path="journal" element={<Journal />} />
          <Route path="journal/:slug" element={<Article />} />
          <Route path="services/:service" element={<Service />} />
          <Route path="checkout" element={<Checkout />} />
          <Route path="order/:id" element={<OrderPage />} />
          <Route path="demo" element={<Demo />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
        <Route path="case-study" element={<Suspense fallback={<div className="boot" />}><CaseStudy /></Suspense>} />
        <Route path="crm/*" element={<Suspense fallback={<div className="boot crm-boot">Opening Switchboard</div>}><Crm /></Suspense>} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
