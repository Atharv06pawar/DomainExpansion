# AI Commerce Companion

Problem Statement 1: Autonomous Agentic E-Commerce Inventory Ecosystem

Track A — 2nd / 3rd Year | Medium → Hard

Objective

Build a functional MVP e-commerce platform with an AI commerce assistant for small businesses. The system must provide a complete shopping experience while using AI for meaningful commerce operations. AI must be an integral part of the solution, not a standalone chatbot.

Core Full-Stack Requirements

Customer

Register / Login

Product catalogue and categories

Search and filtering

Product details

Cart management

Checkout and order placement

Order history and cancellation

Customer profile

Order-status tracking

Admin

Product and category management

Inventory management

Order and customer management

Basic sales and inventory dashboard

Database

Use PostgreSQL or another relational database with entities such as:

Users · Products · Categories · Inventory · Cart · CartItems · Orders · OrderItems · Payments · Notifications




Payment

Integrate Stripe Test Mode or Razorpay Test Mode.

Required flow:

Cart → Checkout → Payment Gateway → Payment Result → Order Created

The system must handle successful, failed and cancelled payments. Webhook support is optional for this track.





AI Requirement

The platform must include a real-time AI customer assistant integrated directly into the application.

Example queries:

"Cancel my latest order."
 "Where is my blue shoes order?"
 "Show me black T-shirts under ₹2,000."
 "Do you have this shirt in medium?"
 "Which laptop is better for programming under ₹60,000?"

The AI must work with actual application data and perform meaningful commerce functions.

Minimum AI Capabilities

Implement at least two:

Natural-language order lookup

Order cancellation assistance

Intelligent product search

AI product recommendation





Real-Time WebSocket Features

Use WebSockets / Socket.IO / equivalent for:

AI customer chat

live order-status updates

real-time notifications

The chat should maintain conversation history and show message timestamps and processing state.

Notifications

Support real-time notifications for events such as:

Order placed · Payment status · Cancellation · Shipment · Delivery · Low stock





Bonus Features

Additional marks may be awarded for:

Email notifications

AI review sentiment analysis

Semantic/smart product search

AI low-stock or demand prediction

Personalized recommendations

AI coupon recommendation

AI-powered sales insights

Automated inventory alerts

Responsive PWA / dark mode

Public deployment





Technical Requirements

Mandatory

REST APIs

PostgreSQL

WebSockets

Docker / Docker Compose

Git + GitHub

Basic automated testing

AI integration

Suggested stack: React/Next.js + FastAPI/Django/Node.js/Spring Boot + PostgreSQL + WebSockets + Python/LLM or ML model + Stripe/Razorpay.

Testing

Teams must provide basic tests for authentication, products, cart, orders, payments and representative AI requests.





Judging

Category

Weight

Full-Stack Functionality

25%

Backend + Database Design

15%

AI Functionality

20%

Real-Time WebSockets

10%

Payment Integration

10%

UI/UX

5%

Testing & Reliability

5%

Docker / Deployment

5%

Innovation / Bonus Features

5%

Total

100%





Register → Login → Browse → Search → Cart → Checkout → Payment → Order → AI Chat → Order Lookup/Product Search → Cancellation → Real-Time Notification

A submission is not eligible for the main evaluation if the core e-commerce workflow is non-functional or the AI is only a generic standalone chatbot.

Advanced Junior Bonus

Strong 3rd-year teams can additionally demonstrate:

Natural-language request → AI → identify order → validate status → execute backend operation → update order/inventory → WebSocket notification → confirmation

This provides a clear progression for stronger teams without requiring the production-grade complexity reserved for the 4th-year track.

TRACK B — 4th Year | Extreme / Production Grade

Teams must implement the complete Track A application and additionally satisfy the following advanced requirements.

1. Concurrency-Safe Commerce Engine

The system must prevent overselling and maintain correct inventory under simultaneous operations.

Required:

Transaction isolation

Row-level locking / optimistic concurrency

Atomic inventory reservation

Reservation expiry

Rollback on failed payment

Zero negative inventory

Example: 1 item in stock + 20 simultaneous buyers → exactly 1 successful reservation.





2. AI Authorization & Policy Engine

AI must never directly access the database or payment gateway.

AI Intent

   ↓

Policy Engine

   ↓

Authorization

   ↓

Risk Check

   ↓

Business Rules

   ↓

Tool Execution




Every AI action must be validated against:

User identity

Resource ownership

Permissions

Risk level

Operation limits





3. Adversarial AI Security

The AI must withstand:

Direct prompt injection

Indirect prompt injection

Malicious product/review content

Tool-argument manipulation

Privilege escalation

Unauthorized data access

Sensitive-data extraction

Replay attacks





4. AI Action Sandbox

All AI actions must pass through a controlled execution layer:

AI

 ↓

Structured Action

 ↓

Schema Validation

 ↓

Permission Check

 ↓

Risk Engine

 ↓

Transaction

 ↓

External API




High-impact operations should require human approval.





5. Chaos / Fault Testing

Judges may deliberately introduce:

Database failure

Redis failure

Payment timeout

Duplicate webhook

AI timeout

Worker crash

Network interruption

Stale inventory

Duplicate requests

The application must recover without corrupting business state.





6. Production Observability

Judges must be able to trace an operation end-to-end:

Request

 → API

 → AI Decision

 → Tool Call

 → Database

 → Payment

 → Webhook

 → Inventory

 → Notification




Track:

Latency

Errors

Retries

AI token/cost usage

Tool calls

Failed transactions

Suspicious activity





7. Real Load Benchmark

Every team is tested under a common workload:

1,000 concurrent users

200 simultaneous checkouts

50 users competing for the same product

100 webhook events

100 AI requests




Evaluate:

Throughput

p95/p99 latency

Error rate

Inventory correctness

Payment correctness

AI success rate





8. AI Cost & Latency Optimization

Teams must expose:

Model

Tokens

Latency

Estimated Cost

Success / Failure




and optimize unnecessary AI calls, latency, token consumption and duplicate requests.





9. Security CI/CD Pipeline

The deployment pipeline must include:

Commit

 ↓

Unit Tests

 ↓

Static Analysis

 ↓

Dependency Scan

 ↓

Secret Scan

 ↓

API Security Tests

 ↓

Container Scan

 ↓

Build

 ↓

Deploy




Recommended tools:

Semgrep · Trivy · OWASP ZAP · GitHub Actions





10. Elite Deployment — Bonus

Implement blue/green or canary deployment:

Version 1 → 90%

Version 2 → 10%




Monitor the new version and automatically roll back if health/error metrics degrade.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://nimble-cart-wiz.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/d9be0357-6914-4115-b820-c6fd85781768).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
