# KX Express – Firestore Security Specification

## 1. Data Invariants
1. **Identity & Role Integrity**: Users cannot self-assign `Admin`, `Manager`, or `Staff` roles during registration unless pre-authorized in `/roleInvites/{email}` or bootstrapped as the verified branch owner (`danhthanhbinh@gmail.com`).
2. **Verified Authentication**: All writes and reads of operational data require `request.auth != null && request.auth.token.email_verified == true`.
3. **Immutable Audit Trail**: `/auditLogs` records cannot be updated or deleted by anyone (append-only).
4. **Sequential Number & Amount Integrity**: Order `no` must be positive (`no >= 1`), `amountUsd >= 0`, `paymentDate` / `date` bounded in length, and `createdBy` cannot be spoofed to another UID on creation.
5. **Independent Delivery & Payment State**: Payment documents (`customerPayments`, `companyPayments`) require a valid existing parent order (`exists(/databases/$(database)/documents/orders/$(incoming().orderId))`).
6. **PII Protection**: `/users` PII (`email`) is only readable by the document owner or an `Admin`.
7. **Strict Schema Enforcement**: Every write enforces `keys().hasAll(...)` and `keys().hasOnly(...)` with explicit string `.size()` limits to prevent shadow fields and resource exhaustion.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Self-Elevation on Sign-Up**: Unprivileged user creates `/users/{uid}` with `role: "Admin"`.
2. **Unverified Email Spoofing**: User with `email_verified: false` attempts to write to `/orders`.
3. **Shadow Field Injection**: Staff creates `/orders/{id}` with extra field `isAdminOverride: true`.
4. **Resource Exhaustion (1MB String)**: User writes a 200KB string into `trackingNumber` or document ID `{orderId}`.
5. **Audit Log Tampering**: Manager or Staff tries to `update` or `delete` `/auditLogs/{logId}`.
6. **Orphan Payment Injection**: User creates `/customerPayments/{id}` referencing non-existent `orderId: "fake-order-999"`.
7. **Viewer Write Attempt**: User with `role: "Viewer"` attempts to create or update an order.
8. **Staff Financial Tampering**: User with `role: "Staff"` attempts to delete an order or record a `/companyPayments` entry.
9. **Immutable Creator Spoofing**: Staff updates an existing order to overwrite `createdBy` or `orderCode`.
10. **PII Scraping**: Non-Admin user attempts to `get` or `list` another user's `/users/{otherUid}` document.
11. **Negative Amount Poisoning**: User attempts to record `amountUsd: -500` on an order or payment.
12. **Invalid Status Transition Value**: User submits `status: "HackedStatus"` not in the enum.
