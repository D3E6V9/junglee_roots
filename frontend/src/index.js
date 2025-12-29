import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
// Setup lazy-loading defaults for images to improve mobile performance
import './setupLazyImages';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
