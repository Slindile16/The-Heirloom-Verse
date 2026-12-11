# The Heirloom Verse

A fictional jewellery storefront combining a custom web experience with Java microservices, REST integration and asynchronous order processing.

**[Explore the hosted portfolio demo](https://heirloom-verse-demo.vercel.app/)**

**Status:** Portfolio demo under continued development. Payments and deliveries are simulated; this is not a production store. The hosted demo and the local ShopLink integration use different checkout paths.

## Overview

The Heirloom Verse presents rings, earrings, necklaces, bracelets and coordinated jewellery sets through a browsable catalogue, shopping bag and account experience. It builds on the ShopLink service architecture to explore how a storefront connects product selection, stock checks, orders, payment simulation and delivery events.

Included in [Slindile Mbali Mthimunye's software engineering portfolio](https://github.com/Slindile16).

## Features

- Browse jewellery categories and filter available designs.
- Choose product options and manage quantities in a shopping bag.
- Apply a 20% collection offer to qualifying items when two different eligible designs are selected.
- Register, sign in and view account order history.
- Read and submit visitor reviews.
- Submit a simulated checkout and view its order details.
- Access Help information and fictional store contact details.

Feature availability depends on the deployment mode and backend configuration.

## Technology

| Layer | Technologies |
| --- | --- |
| Storefront | HTML, CSS, JavaScript |
| Web server | Node.js, native HTTP server, PostgreSQL client (`pg`) |
| Application data | PostgreSQL/Supabase for accounts, sessions, reviews and checkout records |
| Backend services | Java 17, Spring Boot, Spring Web, Spring JMS |
| Messaging | ActiveMQ Classic |
| Build and development | Maven, npm, Docker Compose |
| Hosting configuration | Vercel; a separate Render catalogue-preview configuration |

## Architecture

The Node.js server serves the storefront and provides a same-origin API gateway. In integrated mode, it calls the Java services over HTTP; the backend uses ActiveMQ events to move the order workflow between services.

```text
Browser -> Node.js storefront / API gateway -> PostgreSQL
                       |
                       +-> Product, Inventory and Order services (REST)
                                          |
                                       ActiveMQ
                                          |
                             Payment, Delivery and Notification services
```

| Component | Local port | Responsibility |
| --- | --- | --- |
| [storefront](storefront/) | 3000 | Catalogue, accounts, reviews, shopping bag and checkout gateway |
| [product-service](product-service/) | 8080 | Product catalogue |
| [order-service](order-service/) | 8081 | Order creation, pricing and workflow state |
| [inventory-service](inventory-service/) | 8082 | Stock checks and reservations |
| [payment-service](payment-service/) | 8083 | Simulated payment processing |
| [delivery-service](delivery-service/) | 8084 | Simulated delivery records |
| [notification-service](notification-service/) | 8085 | Notification records from workflow events |
| [common](common/) | - | Shared catalogue, event types and messaging configuration |
| ActiveMQ | 61616 / 8161 | Broker connections / development console |

### Hosted demo versus integrated mode

- **Hosted Vercel demo:** by default, the server records simulated orders in PostgreSQL and calculates prices and discounts from its server-side catalogue. This path does not exercise the Java payment/delivery workflow.
- **Integrated mode:** checkout calls the Java services and uses ActiveMQ for the payment, order-status and delivery workflow. This requires the backend services and database configuration.
- A static catalogue preview cannot provide the server-backed account, review and checkout features.

## Engineering highlights

- Separates storefront presentation from service integration through a same-origin gateway.
- Validates checkout input and uses server-side catalogue data for hosted-demo pricing.
- Uses checkout request keys and payload hashes to detect duplicate or conflicting submissions.
- Implements password hashing and cookie-based account sessions on the server.
- Uses shared JSON event types, transacted JMS listener sessions and bounded message redelivery.
- Includes process-local retry handling for pending order event publications.

## Run locally

Install Docker Desktop with Linux containers and Docker Compose v2, then run:

```bash
git clone https://github.com/Slindile16/The-Heirloom-Verse.git
cd The-Heirloom-Verse
docker compose up --build -d --wait --wait-timeout 300
```

Open [http://localhost:3000](http://localhost:3000). The first build downloads images and Java/npm dependencies and can take several minutes. No Supabase account, external database or manual SQL setup is required for this local demo.

Compose starts PostgreSQL, creates the application schema on a new database volume, starts ActiveMQ and the Java services, then starts the storefront after its dependencies are healthy. The storefront image installs its locked npm dependencies and includes the database adapter.

### Database and local data

The local PostgreSQL service is reachable only inside the Compose network. Its development database/user are `heirloom`; Compose supplies the matching development password to the database and storefront. An optional `LOCAL_DB_PASSWORD` environment variable overrides the local-only default before the first startup. Use separate credentials for any hosted deployment.

The schema lives in [database/001_app_schema.sql](database/001_app_schema.sql) and defines the private `app.users`, `app.auth_sessions`, `app.reviews` and `app.checkouts` tables. PostgreSQL applies it automatically on the first startup of a new volume. It can be reapplied without deleting existing records; future schema changes need explicit migrations.

Accounts, reviews and checkout records persist in the PostgreSQL volume across `docker compose down` and restart. Java order/inventory state remains in memory, so an older integrated order may no longer be available after Java services restart.

### Stop and troubleshoot

```bash
docker compose ps
docker compose logs --tail=100 storefront postgres
docker compose down
```

`down` keeps database data. If port 3000 or a Java service port is already occupied, stop the conflicting local process before starting. Ensure Docker has enough memory for six Java services, ActiveMQ and PostgreSQL.

For a **disposable demo reset only**, `docker compose down -v` deletes this Compose project's local volumes, including test accounts and reviews. The next startup creates a fresh schema. Do not use a volume reset to upgrade data you want to keep.

### Develop the storefront outside Docker (optional)

Node.js 22.13 or later is required. Install dependencies in `storefront/` with `npm ci`. The Node process needs server-side `DATABASE_URL` and `DB_PASSWORD` values for a database containing the application schema. The Compose database intentionally has no published host port; host-based development requires a separately reachable development PostgreSQL instance or an explicit local port override.

The default local checkout path also needs the Java services. Database credentials must stay out of browser code and Git. The full Docker setup above is the recommended fresh-clone path.

## Checks and verification

Storefront JavaScript syntax checks:

```bash
npm --prefix storefront run check
```

Java build and Compose validation:

```bash
mvn -B clean package
docker compose config --quiet
```

With the Docker stack healthy, run the behavioural smoke check:

```bash
docker compose exec -T storefront npm run smoke
```

It uses fictional test data to exercise registration, logout/login, reviews, checkout, duplicate-request protection, order history and asynchronous payment/delivery completion. Run it only against a development stack; it leaves a test account and order behind.

The [CI workflow](.github/workflows/ci.yml) runs the syntax/build checks, starts a fresh stack, reapplies the schema to check repeatability and runs the smoke check. It then removes its disposable containers and volumes.

For a manual demo check, use fictional details to register, browse products, add two different eligible designs, confirm the collection discount, submit a simulated order and revisit it under My Account. In integrated mode, also check the service and broker logs for workflow events.

## Demo boundaries and next steps

- Products, prices, reviews and example contact details are fictional. Use test details only; no real payments are processed.
- Java order state and pending event retries are held in memory and do not provide durable recovery across service restarts.
- The bootstrap SQL creates a fresh database; future database changes need versioned upgrade migrations.
- The smoke check covers the core integration path; broader behavioural coverage, screenshots, accessibility checks and production deployment hardening remain future work.

See the [storefront guide](storefront/README.md) for its implementation and development commands.

