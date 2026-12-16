# Real-Time Chat — Frontend (React + Vite)

React 19 + Vite frontend for the Laravel real-time 1-to-1 chat application.

## Features

- **Auth & Route Guards**: Register, login, and logout using Sanctum Bearer tokens (`localStorage`).
- **Real-Time Messaging**: Receives live messages on private Pusher channels via `laravel-echo` + `pusher-js`.
- **Presence**: 2-minute heartbeat and 30-second user list refresh for online / last-seen status.
- **Rich Chat Room**: Emoji picker, image previews, file uploads & downloads (max 10MB), read/delivery ticks, and message deletion.

## Tech Stack

- React `19` & Vite `7`
- React Router DOM `7`
- Axios
- Formik + Yup
- Laravel Echo + Pusher JS

## Quick Setup

1. Go to the frontend folder and install packages:
   ```bash
   cd whatssapp-front
   npm install
   ```
2. Check `.env` and make sure the backend is running at `http://127.0.0.1:8000`:
   ```env
   VITE_PUSHER_APP_KEY=your_pusher_key
   VITE_PUSHER_APP_CLUSTER=ap2
   VITE_API_URL=http://127.0.0.1:8000
   ```
   *(API base URL and Echo auth endpoint are configured in `src/Common/Api.jsx` and `src/utils/echo.js`.)*
3. Start the dev server:
   ```bash
   npm run dev
   ```
   App runs at `http://localhost:5173`.

## Scripts

- `npm run dev` — Start Vite dev server
- `npm run build` — Build for production
- `npm run preview` — Preview production build
- `npm run lint` — Run ESLint

## Project Structure

```text
whatssapp-front/src/
├── Common/
│   ├── Api.jsx                 # Axios client (Bearer token + API helpers)
│   ├── AuthMiddleware.jsx      # Protects /chat route
│   └── ProtectedMiddleware.jsx # Redirects logged-in users away from /login & /register
├── Components/
│   ├── Chat/
│   │   ├── ChatApp.jsx         # Main chat container, Echo listener, heartbeat
│   │   ├── ChatRoom.jsx        # Messages, file upload, emoji picker, delete
│   │   └── UserList.jsx        # Sidebar user list & online status
│   ├── Login.jsx               # Login form (Formik + Yup)
│   └── Register.jsx            # Registration form (Formik + Yup)
├── utils/
│   └── echo.js                 # Laravel Echo + Pusher config
├── route.jsx                   # Route definitions
└── main.jsx                    # App entry point
```
