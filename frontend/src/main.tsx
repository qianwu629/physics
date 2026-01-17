import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// React 19 + R3F 9.x - 暂时禁用 StrictMode 以避免双重渲染问题
ReactDOM.createRoot(document.getElementById('root')!).render(
  <App />
);
