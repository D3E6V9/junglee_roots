import React from 'react';
import { Outlet } from 'react-router-dom';
import EcommerceNavbar from './EcommerceNavbar';

function RootLayout() {
  return (
    <>
      <EcommerceNavbar />
      <Outlet />
    </>
  );
}

export default RootLayout;