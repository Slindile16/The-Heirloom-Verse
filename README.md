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

## Local development

### Prerequisites

- Docker Desktop with Linux containers and Docker Compose v2 for Java services and ActiveMQ.
- Node.js 22.13 or later and npm for the storefront.
- A development PostgreSQL database with the expected application schema.
- Java 17 and Maven if building services outside Docker.

Clone the project:

```bash
git clone https://github.com/Slindile16/The-Heirloom-Verse.git
cd The-Heirloom-Verse
```

### Database configuration

The current storefront requires **both** `DATABASE_URL` and `DB_PASSWORD` in its server environment. The password is supplied separately and inserted into the connection URL by the database adapter.

The adapter expects `app.users`, `app.auth_sessions`, `app.reviews` and `app.checkouts`. A fresh-database schema migration is not yet included in this repository, so a configured development database is currently a prerequisite. Do not point development at an unrelated production database.

Keep database credentials server-side and out of browser code and Git.

### Start the backend services

From the repository root:

```bash
docker compose up --build -d --wait --wait-timeout 240 activemq product inventory order payment delivery notification
docker compose ps
```

The committed Compose configuration binds published ports to `127.0.0.1`.

### Start the storefront

In a separate terminal, with the database variables configured in that shell:

```bash
cd storefront
npm ci
npm start
```

Open [http://localhost:3000](http://localhost:3000). Local startup defaults to integrated mode and uses the Java service addresses configured in `server.mjs`.

**Current Docker storefront setup gap:** the committed storefront Dockerfile does not yet copy `postgres-db.mjs` or install the `pg` dependency, and Compose does not pass the required database variables. Run the storefront through Node as above while this packaging is being completed. The previous one-command full-stack startup is not currently a complete fresh-install path.

Stop the backend containers from the repository root:

```bash
docker compose down
```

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

The [CI workflow](.github/workflows/ci.yml) runs these checks. Syntax and build checks do not establish end-to-end correctness; an automated behavioural test suite is not yet included.

For a manual demo check, use fictional details to register, browse products, add two different eligible designs, confirm the collection discount, submit a simulated order and revisit it under My Account. In integrated mode, also check the service and broker logs for workflow events.

## Demo boundaries and next steps

- Products, prices, reviews and example contact details are fictional. Use test details only; no real payments are processed.
- Java order state and pending event retries are held in memory and do not provide durable recovery across service restarts.
- Fresh-database migrations and the Docker storefront configuration still need to be completed.
- Automated behavioural tests, screenshots, broader accessibility checks and production deployment hardening remain future work.

See the [storefront folder](storefront/) for its implementation. Some older setup notes there predate the PostgreSQL integration; use the requirements in this README for the current server.
