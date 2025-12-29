import React from 'react';
import { RouterProvider, Route, createRoutesFromElements } from 'react-router-dom';
import { createBrowserRouter } from 'react-router-dom';
import RootLayout from './components/RootLayout';
import ErrorBoundary from './components/ErrorBoundary';
import ChatWidget from './components/ChatWidget';
import Home from './pages/Home';
import Register from './pages/Register';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Orders from './pages/Orders';
import AdminDashboard from './admin/AdminDashboard';
import ProductDetail from './pages/ProductDetail';
import AdminLogin from './admin/AdminLogin';
import AdminSetup from './admin/AdminSetup';
import ResetPassword from './admin/ResetPassword';
import VerifyEmail from './admin/VerifyEmail';
import OrderConfirmation from './pages/OrderConfirmation';
import AboutUs from './pages/AboutUs';
import { AdminAuthProvider } from './context/AdminAuthContext';
import { UserProvider } from './context/UserContext';
import { AuthModalProvider } from './context/AuthModalContext';
import './App.css';

const router = createBrowserRouter(
  createRoutesFromElements(
    <>
      {/* User Routes - with RootLayout (includes navbar) */}
      <Route element={<RootLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/register" element={<Register />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/orders" element={<Orders />} />
        <Route path="/orders/:orderId" element={<OrderConfirmation />} />
        <Route path="/product/:id" element={<ProductDetail />} />
        <Route path="/about-us" element={<AboutUs />} />
      </Route>

      {/* Admin Routes - WITHOUT RootLayout (no user navbar) */}
      <Route path="/admin/setup" element={<AdminSetup />} />
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/admin/reset-password" element={<ResetPassword />} />
      <Route path="/admin/verify-email" element={<VerifyEmail />} />
      <Route path="/admin" element={<AdminDashboard />} />
    </>
  ),
  {
    future: {
      v7_relativeSplatPath: true
    }
  }
);

function App() {
  return (
    <ErrorBoundary>
      <AdminAuthProvider>
        <UserProvider>
          <AuthModalProvider>
            <ChatWidget />
            <RouterProvider router={router} />
          </AuthModalProvider>
        </UserProvider>
      </AdminAuthProvider>
    </ErrorBoundary>
  );
}

export default App;
