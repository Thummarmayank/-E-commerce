# MERN E-Commerce Web App

A full-stack e-commerce starter project with:
- Frontend: React + Vite
- Backend: Node.js + Express
- Database: MongoDB + Mongoose
- Auth: JWT-based user authentication with email OTP registration

## Project Structure

- `frontend/`: React application
- `backend/`: Express API and MongoDB models

## Features

- User registration with email verification code
- Dedicated admin login endpoint
- Product listing from MongoDB
- Add to cart and quantity updates
- Checkout with shipping address
- Order creation for logged-in users
- Admin product and order management UI

## 1) Prerequisites

- Node.js 18+
- MongoDB running locally (or a cloud URI)
- Resend API key for sending verification emails on free Render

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

Create `backend/.env` from `backend/.env.example`:

```bash
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/ecommerce_db
JWT_SECRET=replace_with_long_random_secret
FRONTEND_URLS=http://localhost:5173,http://localhost:5174
RESEND_API_KEY=re_xxxxxxxxx
MAIL_FROM=onboarding@resend.dev
MAIL_FROM_NAME=Nova Mart
```

Create `frontend/.env` from `frontend/.env.example`:

```bash
VITE_API_BASE_URL=http://localhost:5000/api
```

For production deploys, use these templates:

- `backend/.env.production.example`
- `frontend/.env.production.example`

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
2. Click `Send Verification Code`.
3. Enter the 6-digit code received by email.
4. Click `Verify Code & Create Account`.

If email delivery is not configured in local development, the backend logs the verification code to the server console instead of sending an email.

## API Endpoints

- `POST /api/auth/register/request-otp`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/admin/login`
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
- `MAIL_FROM=onboarding@resend.dev` is good for quick testing. To send to recipients other than the email address on your Resend account, verify your own domain in Resend and change `MAIL_FROM` to that domain.

## Deploy

### Frontend on Netlify

This repo includes a root `netlify.toml` configured for the `frontend/` Vite app. Netlify supports single-page app rewrites with a `200` rewrite to `index.html`, which is included here for React Router compatibility.

1. Push the project to GitHub.
2. In Netlify, import the repository.
3. Netlify should read `netlify.toml` automatically.
4. In Netlify environment variables, add:

```bash
VITE_API_BASE_URL=https://your-render-service.onrender.com/api
```

5. Deploy the site.

### Backend on Render

This repo includes a root `render.yaml` blueprint configured for the `backend/` Express API. Render web services must listen on a public host, so the server now binds to `0.0.0.0`.

1. Push the project to GitHub.
2. In Render, create a new Blueprint instance from the repository, or create a Web Service that points to `backend/`.
3. Set these environment variables if Render prompts for them:

```bash
MONGODB_URI=your_mongodb_connection_string
FRONTEND_URLS=https://your-site-name.netlify.app
JWT_SECRET=your_strong_random_secret
RESEND_API_KEY=re_xxxxxxxxx
MAIL_FROM=onboarding@resend.dev
MAIL_FROM_NAME=Nova Mart
```

4. Deploy the API and confirm the health endpoint works:

```bash
https://your-render-service.onrender.com/api/health
```

### Connect Both

After Render gives you the backend URL:

1. Copy the Render URL ending in `/api`
2. Put it into Netlify as `VITE_API_BASE_URL`
3. Redeploy the Netlify site
4. Add the final Netlify URL to Render `FRONTEND_URLS`
