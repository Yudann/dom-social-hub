# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- Cafe customers ordering from a table through a QR code and digital menu.
- Kitchen staff preparing food orders.
- Bar staff preparing beverage orders.
- Cashiers monitoring orders and confirming payments.
- Owners/administrators managing the cafe operation and business data.

## Product Purpose

Dom Social Hub Management System is a web-based cafe operating system that connects customer self-ordering with kitchen, bar, cashier, and owner workflows. Success means a customer can order from a table, staff can process the order by station, and the owner can manage the business from one system.

## Positioning

The product combines QR-based self ordering, a digital menu, realtime order tracking, and station-aware cafe operations in one system for Dom Social Hub.

## Operating Context

- Customers use a mobile-first experience from a cafe table.
- Kitchen staff handle food preparation queues.
- Bar staff handle beverage preparation queues.
- Cashiers monitor incoming orders and payment state.
- Owners/admins manage products, categories, stock, users, and reports.
- The current project is an existing Next.js/Supabase codebase that must be transformed incrementally; its history and current remote must remain intact during development.

## Capabilities and Constraints

- Preserve working customer ordering, cashier POS, admin management, and Supabase integration where practical.
- Add QR table context, digital menu, realtime customer order status, kitchen workflow, and bar workflow.
- Keep the existing repository history and do not change the Git remote during this development phase.
- Use the previously supplied cafe UI references as design reference only, not as assets to copy directly.
- Database changes must be reviewed before migrations are created or executed.
- Payment and inventory behavior must be treated as explicit product work, not assumed complete from the legacy demo flow.

## Brand Commitments

- Product name: Dom Social Hub Management System.
- Brand presentation: bold, social, modern, and welcoming, with the logo's expressive wordmark balanced by quiet neutral app surfaces.
- Confirmed direction: Dom Social Hub logo; red primary (`#DD091C`), charcoal/black, white, cool gray, and a restrained pale-red tint. Do not use the previous green or cream brand palette.
- The previous cafe UI references remain structural references only; the supplied Dom Social Hub logo is the visual source of truth for the new identity.

## Evidence on Hand

- Existing repository at the project root.
- Existing Next.js, React, TypeScript, Tailwind CSS, and Supabase implementation.
- Existing customer, cashier, and admin routes documented in the repository.
- Previous cafe screen references supplied by the user in the conversation.
- Dom Social Hub logo supplied by the user and stored at `public/dom-social-hub-logo.png`.
- No verified payment provider credentials were supplied yet.

## Product Principles

- Preserve and improve the existing foundation instead of rewriting working flows unnecessarily.
- Make the order journey clear from table scan to completion.
- Keep station workflows fast and scannable during service.
- Treat realtime state, payment state, and stock state as trustworthy operational data.
- Keep the system maintainable through reusable components, typed domain models, and incremental migrations.

## Accessibility & Inclusion

- The customer experience is mobile-first and must remain usable on small screens.
- Controls need clear labels, keyboard focus, sufficient contrast, and reduced-motion support.
- Status changes must be understandable without relying only on color or sound.
