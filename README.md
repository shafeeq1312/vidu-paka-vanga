# Estate360 AI — Member 4 Module
## AI Interior Design Studio & Property Enquiry Management

Standalone MERN stack module built with **JavaScript**, **React + Vite**, **fetch API**, **Node.js**, **Express.js**, and **MongoDB**.

> **Scope Note:** This module contains **only** Member 4's allocated features (AI Interior Design Studio, My Designs Collection, Property Enquiry Form, Property Visit Requests, Sent/Received Enquiry Dashboard, and Notifications). It intentionally does **not** include Authentication, Admin Dashboard, Property Listing Management, Property Search, Maps, or 360° Viewers.

---

## Project Structure

```text
member4-module/
├── .env.example
├── README.md
├── backend/
│   ├── config/
│   │   ├── db.js
│   │   └── env.js
│   ├── controllers/
│   │   ├── aiController.js
│   │   ├── enquiryController.js
│   │   └── notificationController.js
│   ├── middleware/
│   │   ├── authContext.js
│   │   ├── errorHandler.js
│   │   ├── uploadMiddleware.js
│   │   └── validators.js
│   ├── models/
│   │   ├── Enquiry.js
│   │   ├── InteriorDesign.js
│   │   └── Notification.js
│   ├── routes/
│   │   ├── aiRoutes.js
│   │   ├── enquiryRoutes.js
│   │   └── notificationRoutes.js
│   ├── services/
│   │   ├── aiImageService.js
│   │   └── mockData.js
│   ├── package.json
│   └── server.js
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── index.css
        ├── main.jsx
        ├── components/
        │   ├── FullscreenModal.jsx
        │   ├── ImageCompareSlider.jsx
        │   ├── Navbar.jsx
        │   ├── StatusBadge.jsx
        │   └── Toast.jsx
        ├── data/
        │   └── studioOptions.js
        ├── hooks/
        │   ├── usePersona.js
        │   └── useToast.js
        ├── pages/
        │   ├── DesignStudioPage.jsx
        │   ├── EnquiriesPage.jsx
        │   └── MyDesignsPage.jsx
        └── services/
            └── api.js
```

---

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Check backend, MongoDB, and AI provider status |
| `POST` | `/api/ai/interior-preview` | Upload room photo & generate AI design (or explicit Demo Mode preview) |
| `GET` | `/api/ai/designs` | List saved designs for the current user |
| `DELETE` | `/api/ai/designs/:id` | Delete a saved design |
| `POST` | `/api/properties/:id/enquiries` | Submit property enquiry or visit request |
| `GET` | `/api/enquiries/sent` | View sent enquiries (with owner contact gated by status) |
| `GET` | `/api/enquiries/received` | View received enquiries for the property owner |
| `GET` | `/api/enquiries/:id` | Fetch a single enquiry (sender or recipient only) |
| `PATCH` | `/api/enquiries/:id/status` | Update status, accept/reject visit, and send response note |
| `GET` | `/api/notifications` | Fetch notifications & unread count |
| `PATCH` | `/api/notifications/:id/read` | Mark one notification as read |
| `PATCH` | `/api/notifications/read-all` | Mark all notifications as read |

---

## Setup & Run Locally

### 1. Environment Variables
Copy `.env.example` to `.env` inside `member4-module/`:

```bash
cp .env.example .env
```

Key settings:
- `MONGODB_URI`: Local MongoDB URI (default: `mongodb://127.0.0.1:27017/estate360_member4`)
- `AI_PROVIDER`: `cloudflare`, `gemini`, `openai`, `stability`, or `demo`
- `CLOUDFLARE_ACCOUNT_ID` & `CLOUDFLARE_API_TOKEN`: Used when `AI_PROVIDER=cloudflare` (free daily Neurons, no credit card needed)
- `CLOUDFLARE_IMAGE_MODEL`: Defaults to `@cf/black-forest-labs/flux-2-klein-4b`
- `GEMINI_API_KEY`: Required when `AI_PROVIDER=gemini` (get one at https://aistudio.google.com/apikey)
- `GEMINI_IMAGE_MODEL`: Defaults to `gemini-2.5-flash-image`
- `OPENAI_API_KEY`: Required only when `AI_PROVIDER=openai`
- `STABILITY_API_KEY`: Required only when `AI_PROVIDER=stability`

> **Important:** API keys stay strictly on the backend. When no live AI key is configured, the app never fakes an AI response — live AI mode returns a clear `503` message, and users can explicitly choose **Demo Mode** to preview clearly labelled sample visualizations.

### 2. Start MongoDB
Ensure MongoDB is running locally on `127.0.0.1:27017`.

### 3. Install & Run Backend
```bash
cd member4-module/backend
npm install
npm run dev
```
Runs on `http://localhost:5000`.

### 4. Install & Run Frontend
```bash
cd member4-module/frontend
npm install
npm run dev
```
Runs on `http://localhost:5173` (with Vite proxy forwarding `/api` and `/uploads` to port `5000`).

---

## Testing Both Buyer & Owner Flows (Standalone Mode)
Until Member 1's Authentication module is integrated, `backend/middleware/authContext.js` reads optional `x-dev-user-id` / `x-dev-user-role` headers. On the **Enquiries** page, use the **Preview as** dropdown to switch between:
- **Buyer View (`Aarav Sharma`)** — send enquiries, request visits, track replies, cancel pending enquiries.
- **Owner View (`Priya Menon`)** — inspect notifications, accept/reject visit requests, update status, and send response notes.
