# CEMS frontend

React and Vite frontend for the Calibration Equipment Management System.

## Run with the API

The default `.env` uses the real backend API at `/api`. Vite proxies those requests to `http://localhost:3000`.

1. Start PostgreSQL and configure the backend `.env` using the backend API guide.
2. From `D:\CEMS\project-backend`, run `npm install` once and then `npm start`.
3. From this folder, run `npm install` once and then `npm run dev`.
4. Open the Vite URL shown in the terminal. Create the first account; it becomes the admin.

Admins can create staff accounts from **Staff accounts**. Staff can work in Instruments, Repairs, Suppliers, Alerts, and History. The Dashboard and account management are admin-only.

If the backend is on another address, set `VITE_API_PROXY` before starting Vite. `VITE_API_BASE_URL` defaults to `/api` and should match the backend route prefix.

## Sample data mode

Set `VITE_API_MODE=mock` in `.env` to use browser-only sample data. Restart Vite after changing `.env`.

## Build

Run `npm run build`.
