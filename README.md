# Shree Kedarnath Mahakali Mandir Jirnodhar

A Marathi and English ledger for temple construction, with an orange-and-white interface. The language picker remembers your preference on the current browser.

## Run locally

Install Node.js 24 and MongoDB. Use `npm.cmd` on Windows if PowerShell blocks `npm.ps1`.

```powershell
npm.cmd install
New-Item -ItemType Directory -Force mongo-data
mongod --dbpath "$PWD\mongo-data" --replSet rs0 --bind_ip 127.0.0.1 --port 27018
```

Leave MongoDB running. In a second terminal at the project root:

```powershell
node backend/config/init-replica.js
Copy-Item backend/.env.example backend/.env
```

Set your admin email and a password of at least 12 characters in `backend/.env`. For `JWT_SECRET`, generate a random value with `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"`. The administrator is created on first successful startup. Change an existing password from Settings.

```powershell
npm.cmd run dev
```

Open http://localhost:5173 and sign in. In Settings, enter the temple name, opening balances, UPI ID and static UPI QR image. Verify the amount in GPay before recording GPay collections.

To serve the built frontend through Express, run `npm.cmd run build`, then `npm.cmd start`, and open http://127.0.0.1:3001. For MongoDB Atlas, set `MONGODB_URI` in `backend/.env` to your Atlas Drivers connection string. Add `/temple_expenses` before the query string, or use another existing database name explicitly. The backend defaults to `temple_expenses` when the URI omits a database name. `MONGO_URI` is also accepted if `MONGODB_URI` is unset. The npm scripts load the environment file for you. The API uses MongoDB transactions to serialize changes and prevent any payment-method balance from going negative on the ledger. Report periods follow India calendar dates, and weeks start on Monday.

Run `npm.cmd test` for the ledger and API tests. Set `MONGO_TEST_URI` to a replica-set connection string using a database whose name starts with `temple_test_` to enable the integration test. The test creates and removes only a randomly named derivative of that database.

