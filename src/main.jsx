import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './app/auth';
import { DataProvider } from './app/data';
import { ToastProvider } from './app/toast';
import { ModalProvider } from './app/modal';
import { ThemeProvider } from './app/theme';
import './styles.css';
ReactDOM.createRoot(document.getElementById('root')).render(<React.StrictMode>
      <ThemeProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
        <ToastProvider>
          <AuthProvider>
            <DataProvider>
              <ModalProvider>
                <App />
              </ModalProvider>
            </DataProvider>
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
      </ThemeProvider>
  </React.StrictMode>);
