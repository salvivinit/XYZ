import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { MotionConfig } from 'framer-motion';
import '@fontsource-variable/fraunces';
import '@fontsource-variable/inter';
import './styles/index.css';
import App from './App.jsx';
import { UIProvider } from './context/UIContext';
import { SiteProvider } from './context/SiteContext';
import { AuthProvider } from './context/AuthContext';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HelmetProvider><BrowserRouter><MotionConfig reducedMotion="user">
      <UIProvider><SiteProvider><AuthProvider><App /></AuthProvider></SiteProvider></UIProvider>
    </MotionConfig></BrowserRouter></HelmetProvider>
  </React.StrictMode>,
);
