# MERN E-Commerce Web App

A full-stack e-commerce starter project with:
- Frontend: React + Vite
- Backend: Node.js + Express
- Database: MongoDB + Mongoose
- Auth: JWT-based user authentication for customers, admins, and delivery partners

## Project Structure

- `frontend/`: React application
- `backend/`: Express API and MongoDB models

## Features

- Direct customer registration without OTP
- Dedicated admin login endpoint
- Delivery partner registration and login
- Product listing from MongoDB
- Add to cart and quantity updates
- Checkout with shipping address
- Order creation for logged-in users
- Admin product, order, and delivery partner management UI

## 1) Prerequisites

- Node.js 18+
- MongoDB running locally (or a cloud URI)

## 2) Setup

```bash
# install root tools (concurrently)
npm install

# install backend deps
npm install --prefix backend

# install frontend deps
npm install --prefix frontend
```

## 3) Environment Variables

Create `backend/.env` from `backend/.env.example`.

```bash
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/ecommerce_db
JWT_SECRET=replace_with_long_random_secret
FRONTEND_URLS=http://localhost:5173,http://localhost:5174
```

Local frontend development does not need a custom API URL. The Vite dev server proxies `/api` requests to the backend automatically.

## 4) Seed Products

```bash
npm run seed --prefix backend
```

This also creates an admin account (default):
- Email: `admin@novamart.com`
- Password: `admin123`

## 5) Run App

Run backend and frontend together:

```bash
npm run dev
```

Or run each separately:

```bash
npm run backend
npm run frontend
```

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:5000`
- Health API: `http://localhost:5000/api/health`

## Registration Flow

1. Enter name, email, phone number and password.
2. Click `Create Account`.
3. The app signs the user in immediately after registration.

## API Endpoints

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/admin/login`
- `POST /api/auth/delivery/register`
- `POST /api/auth/delivery/login`
- `GET /api/auth/me` (Bearer token)
- `GET /api/products`
- `GET /api/products/:id`
- `POST /api/products`
- `POST /api/orders` (Bearer token)
- `GET /api/orders/mine` (Bearer token)

## Notes

- Cart state is stored in browser localStorage.
- Checkout currently uses `Cash on Delivery` placeholder payment method.
- Use `FRONTEND_URLS` to allow more than one frontend origin (for example customer + admin app URLs).
- Netlify production builds now fail fast if the backend API URL is missing, instead of silently falling back to `localhost`.

## Deploy

### Frontend on Netlify

This repo includes a root `netlify.toml` configured for the `frontend/` Vite app. The frontend always calls `/api`, and the build writes a `_redirects` file that proxies `/api/*` to your backend and rewrites all other paths to `index.html`.

1. Push the project to GitHub.
2. In Netlify, import the repository.
3. Netlify should read `netlify.toml` automatically.
4. In Netlify environment variables, add:

```bash
NETLIFY_API_PROXY_TARGET=https://your-render-service.onrender.com/api
```

`VITE_API_BASE_URL` is also supported as a legacy fallback, but `NETLIFY_API_PROXY_TARGET` is preferred because it keeps the browser on the same origin.

5. Deploy or redeploy the site.

### Backend on Render

This repo includes a root `render.yaml` blueprint configured for the `backend/` Express API. Render web services must listen on a public host, so the server now binds to `0.0.0.0`.

1. Push the project to GitHub.
2. In Render, create a new Blueprint instance from the repository, or create a Web Service that points to `backend/`.
3. Set these environment variables if Render prompts for them:

```bash
MONGODB_URI=your_mongodb_connection_string
FRONTEND_URLS=https://your-site-name.netlify.app
JWT_SECRET=your_strong_random_secret
OPENAI_API_KEY=your_openai_api_key
GEMINI_API_KEY=your_gemini_api_key
```

4. Deploy the API and confirm the health endpoint works:

```bash
https://your-render-service.onrender.com/api/health
```

The store assistant uses the current product catalog with Gemini or OpenAI. Set `GEMINI_API_KEY` in the Render service environment to use Gemini's free tier if your project is eligible. If both keys are set, Gemini is tried first. Without a working AI key, the assistant uses catalog search. Never add keys to the frontend or repository. `GEMINI_MODEL` defaults to `gemini-3.5-flash-lite`; `OPENAI_MODEL` defaults to `gpt-6-luna`.

### Connect Both

After Render gives you the backend URL:

1. Copy the Render URL ending in `/api`
2. Put it into Netlify as `NETLIFY_API_PROXY_TARGET`
3. Redeploy the Netlify site
4. Add the final Netlify URL to Render `FRONTEND_URLS`
