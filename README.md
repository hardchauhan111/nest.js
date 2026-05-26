# Payment Provider Backend

NestJS + TypeScript backend for user registration, card tokenization, mock bank authorization, transaction state history, retries, idempotency, rate limiting, structured logs, and metrics.

## Run

```bash
npm install
npx prisma generate
npx prisma db push
npm run start:dev
```

Required environment variables:

```env
DATABASE_URL="mysql://root:@localhost:3306/payment_provider_db"
JWT_SECRET="replace-in-production"
ENCRYPTION_KEY="12345678901234567890123456789012"
RATE_LIMIT_PER_MINUTE=60
```

`ENCRYPTION_KEY` is converted to 32-byte AES key material. In production, store it in a secrets manager and rotate it with a versioned key strategy.

## API

Register:

```http
POST /auth/register
{
  "email": "user@example.com",
  "password": "password123"
}
```

Login:

```http
POST /auth/login
{
  "email": "user@example.com",
  "password": "password123"
}
```

Use the returned token as `Authorization: Bearer <token>`.

Add card:

```http
POST /cards
{
  "cardNumber": "4111111111111111",
  "expiryMonth": 12,
  "expiryYear": 2030,
  "cardHolderName": "Example User"
}
```

Create payment:

```http
POST /payments
Idempotency-Key: unique-client-request-key
{
  "cardToken": "card_...",
  "amount": 49.99,
  "currency": "USD"
}
```

Other endpoints:

- `GET /cards`
- `GET /payments`
- `GET /payments/:id`
- `GET /metrics`

## Database Design

- `User`: unique email, bcrypt password hash.
- `Card`: user-owned tokenized card. The API never returns PAN. Card number is encrypted, and only `last4`, expiry, token, and holder name are exposed.
- `Payment`: amount, currency, status, bank authorization fields, idempotency key, retry count, correlation ID, and final error fields.
- `PaymentStateHistory`: append-only state transitions with metadata for auditability.

State flow:

```text
INITIATED -> PROCESSING -> AUTHORIZED -> CAPTURED
                    |             |
                    v             v
                 RETRYING      FAILED
                    |
                    v
                PROCESSING
```

Only transient errors enter `RETRYING`.

## Reliability

The mock bank service simulates 100ms to 3000ms latency and returns:

- Success: 85%
- Insufficient funds: 8%
- Invalid card: 2%
- Card expired: 2%
- Network timeout: 2%
- Rate limit exceeded: 1%

Retries use exponential backoff with jitter and a maximum of 3 retries. Retryable errors are network timeout, rate limit exceeded, HTTP 5xx, and connection errors. Permanent business failures are marked `FAILED` immediately.

## Security Notes

- Passwords are hashed with bcrypt.
- Card PAN is validated with Luhn and encrypted before storage.
- Card responses expose tokens and metadata only, never PAN.
- Payments authenticate ownership by checking that the card token belongs to the caller.
- Idempotency prevents duplicate charges for repeated client requests.
- Request correlation IDs are generated or accepted from `x-correlation-id` and included in structured JSON logs.

## Tests

```bash
npm test
npm run build
```
