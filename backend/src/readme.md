# 💰 Ledger Banking Backend

A backend banking system built with **Node.js, Express.js, MongoDB, and Mongoose** that follows **Ledger Accounting Principles**. Instead of storing account balances directly, every financial operation creates immutable ledger entries, and balances are calculated dynamically.

This project was built to learn backend architecture, MongoDB transactions, authentication, authorization, and financial system design.

---

# 🚀 Features

- User Registration & Login
- JWT Authentication
- Password Hashing using bcrypt
- Account Creation
- Deposit Money
- Withdraw Money
- Transfer Money
- Dynamic Balance Calculation
- MongoDB Transactions
- Ledger-Based Accounting
- Authorization Checks
- Account Status Validation

---

# 🛠 Tech Stack

- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT
- bcrypt
- Cookie Parser

---

# 📂 Project Structure

```
backend/
│
├── config/
│     database.js
│
├── controllers/
│     auth.controller.js
│     account.controller.js
│     transaction.controller.js
│
├── middleware/
│     auth.middleware.js
│
├── models/
│     user.model.js
│     account.model.js
│     transaction.model.js
│     ledger.model.js
│
├── routes/
│     auth.routes.js
│     account.routes.js
│     transaction.routes.js
│
├── services/
│
└── server.js
```

---

# 🏗 Architecture

```
                User
                  │
                  │ One User
                  │
                  ▼
              Accounts
                  │
                  │
                  ▼
           Transactions
                  │
                  │
                  ▼
              Ledger Entries
                  │
                  ▼
        Balance Calculation
```

---

# 📚 Database Models

## User

Stores authentication details.

```
name
email
password
```

Password is hashed before saving.

---

## Account

Stores account information.

```
user
status
currency
```

Notice:

**Balance is NOT stored.**

---

## Transaction

Represents every financial operation.

Types

```
TRANSFER
DEPOSIT
WITHDRAW
```

Fields

```
type
fromAccount
toAccount
amount
status
idempotencyKey
```

---

## Ledger

The ledger is the source of truth.

Types

```
DEBIT
CREDIT
```

Example

Deposit ₹1000

```
Account A

CREDIT 1000
```

Withdraw ₹300

```
Account A

DEBIT 300
```

Transfer ₹500

```
Account A

DEBIT 500

Account B

CREDIT 500
```

---

# 💡 Why Balance Isn't Stored

Instead of

```
balance = 1000
```

Balance is calculated every time.

```
Balance =
Total CREDIT
-
Total DEBIT
```

Using

```js
account.getBalance()
```

Advantages

- No duplicate balance
- No synchronization issues
- Complete transaction history
- Easy auditing
- Ledger becomes source of truth

---

# 🔐 Authentication Flow

```
Register
      │
      ▼
Hash Password
      │
      ▼
Save User
      │
      ▼
Login
      │
      ▼
Compare Password
      │
      ▼
Generate JWT
      │
      ▼
Auth Middleware
      │
      ▼
req.user
```

---

# 🏦 Account Flow

```
User

↓

POST /accounts

↓

Create Account

↓

Return Account
```

---

# 💵 Deposit Flow

```
User

↓

POST /accounts/deposit

↓

Validate Input

↓

Check Account Ownership

↓

Check Account Status

↓

Create Transaction

↓

Create CREDIT Ledger

↓

Commit MongoDB Transaction

↓

Success
```

---

# 💸 Withdraw Flow

```
User

↓

POST /accounts/withdraw

↓

Validate Input

↓

Check Ownership

↓

Check ACTIVE Status

↓

Calculate Balance

↓

Enough Balance?

↓

YES

↓

Create Transaction

↓

Create DEBIT Ledger

↓

Commit Transaction

↓

Success
```

---

# 🔄 Transfer Flow

```
User

↓

POST /transactions

↓

Validate Request

↓

Check Ownership

↓

Check Receiver

↓

Check Balance

↓

Create Transaction

↓

Debit Sender

↓

Credit Receiver

↓

Commit

↓

Success
```

---

# ⚙ MongoDB Transaction Flow

```
Start Session

↓

Start Transaction

↓

Create Transaction

↓

Create Ledger Entry

↓

Commit

↓

End Session
```

If anything fails

```
Abort Transaction
```

Everything rolls back.

---

# 📊 Balance Calculation

```
Ledger

CREDIT 1000

DEBIT 300

CREDIT 500

DEBIT 200

Balance

=

1500

-

500

=

1000
```

---

# 🔒 Security Features

## Password Hashing

Passwords are hashed using bcrypt before storing.

---

## JWT Authentication

Every protected route requires authentication.

---

## Authorization

Users can only access their own accounts.

Instead of

```js
findById(accountId)
```

Use

```js
findOne({
    _id: accountId,
    user: req.user._id
})
```

---

## Active Account Validation

Only ACTIVE accounts can perform transactions.

---

## Amount Validation

Reject

```
0

Negative Amount
```

---

## Self Transfer Validation

Prevent

```
fromAccount == toAccount
```

---

## Idempotency

Every transaction has

```
idempotencyKey
```

to prevent duplicate processing.

---

# 🌐 API Endpoints

## Authentication

### Register

```
POST /api/auth/register
```

### Login

```
POST /api/auth/login
```

### Logout

```
POST /api/auth/logout
```

---

## Accounts

### Create Account

```
POST /api/accounts
```

---

### Get Accounts

```
GET /api/accounts
```

---

### Get Balance

```
GET /api/accounts/balance/:accountId
```

---

### Deposit

```
POST /api/accounts/deposit
```

Body

```json
{
    "accountId":"...",
    "amount":1000
}
```

---

### Withdraw

```
POST /api/accounts/withdraw
```

Body

```json
{
    "accountId":"...",
    "amount":500
}
```

---

## Transactions

### Transfer

```
POST /api/transactions
```

Body

```json
{
    "type":"TRANSFER",
    "fromAccount":"...",
    "toAccount":"...",
    "amount":500,
    "idempotencyKey":"abc123"
}
```

---

# 🧪 Testing Flow

1. Register User
2. Login
3. Create Account
4. Deposit Money
5. Check Balance
6. Withdraw Money
7. Check Balance
8. Create Second User
9. Create Second Account
10. Transfer Money
11. Verify Both Balances
12. Test Security Cases

---

# 🐞 Problems Faced During Development

## 1. User Could Spend Another User's Money

### Problem

Only checking

```js
findById(accountId)
```

allowed any valid account ID to be used.

### Solution

Added ownership validation.

```js
findOne({
    _id: accountId,
    user: req.user._id
})
```

---

## 2. Deposit/Withdraw Validation Conflict

### Problem

Transfer validation required both

```
fromAccount

toAccount
```

but deposit and withdraw only need one account.

### Solution

Handled validation according to the transaction type.

---

## 3. Session Cleanup

### Problem

MongoDB session wasn't always closed.

### Solution

Used

```js
finally {
    session.endSession();
}
```

---

## 4. Missing Success Response

Forgot to return a response after committing the transaction.

---

## 5. Invalid Amount

Added validation to reject zero or negative amounts.

---

## 6. Frozen Accounts

Added checks so only ACTIVE accounts can perform transactions.

---

# 📖 Concepts Learned

- Express Routing
- MVC Architecture
- JWT Authentication
- Authentication vs Authorization
- Password Hashing
- MongoDB Transactions
- Mongoose Sessions
- Aggregation Pipeline
- Ledger Accounting
- REST API Design
- Atomic Database Operations
- Database References
- Error Handling

---

# 🚀 Future Improvements

- Transaction History API
- Account Statement API
- Pagination
- Search & Filters
- Email Notifications
- Swagger/OpenAPI Documentation
- Unit Tests
- Integration Tests
- Rate Limiting
- Refresh Tokens
- Admin Dashboard

---

# 🎯 Key Takeaways

- Ledger is the **single source of truth**.
- Account balances are **calculated**, not stored.
- Every money movement creates a **Transaction** and one or more **Ledger** entries.
- MongoDB transactions ensure all financial operations are atomic.
- Authentication verifies identity, while authorization ensures users only access their own resources.
- Incremental development helped add deposit and withdraw functionality without breaking the existing transfer flow.

---

## 👨‍💻 Author

Built as a learning project to understand backend system design, secure API development, and ledger-based financial architectures.

MIT License © 2026 Hasnain Raza

This project is licensed under the MIT License. You are free to use, modify, and distribute this software with proper attribution. See the LICENSE file for details.

## ⚙️ Environment Variables

Create a `.env` file in the project root and configure the following variables:

```env
PORT=3000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
EMAIL_USER=your_email@example.com
CLIENT_ID=""
CLIEND_SECRET=""
REFRESH_TOKEN=""
```

A sample configuration is provided in `.env.example`.

> **Note:** Never commit your actual `.env` file to version control. Keep it listed in `.gitignore`.
