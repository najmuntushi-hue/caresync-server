# CareSync API

Express and MongoDB backend for CareSync, a telehealth and specialist booking platform.

## Live
API: https://caresync-server-y88z.onrender.com
Client: https://caresync-client-gules.vercel.app

## Test Credentials
| Role | Email | Password |
|---|---|---|
| Admin | admin@caresync.com | Admin@1234 |
| Doctor | doctor@caresync.com | Doctor@1234 |
| Patient | patient@caresync.com | Patient@1234 |

## Key Features
- JWT authentication with role-based middleware (401 and 403 responses)
- Doctor search API with compound filters, sorting and server-side pagination
- Slot overlap prevention and atomic double-booking prevention
- Operator analytics using a MongoDB aggregation pipeline
- Admin doctor verification, suspension, overview and transaction audit
- Gemini AI health assistant endpoint
- SSLCommerz sandbox payment endpoints

## Local Setup
1. `npm install`
2. Create `.env` with: PORT, MONGODB_URI, JWT_SECRET, CLIENT_URL, SERVER_URL, ADMIN_EMAIL, ADMIN_PASSWORD, GEMINI_API_KEY, GEMINI_MODEL, SSLCOMMERZ_STORE_ID, SSLCOMMERZ_STORE_PASS
3. `node seed.js` to create the admin
4. `npm run dev`

## Payment
SSLCommerz sandbox integration is implemented (init, validation, success/fail/cancel handlers). When the sandbox is unreachable, set PAYMENT_MODE=demo to use a built-in sandbox payment simulation page instead. Remove PAYMENT_MODE to use the real SSLCommerz gateway with SSLCOMMERZ_STORE_ID and SSLCOMMERZ_STORE_PASS.
