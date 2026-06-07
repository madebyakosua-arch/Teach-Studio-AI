# Security Specification for Teach Studio AI

## Data Invariants

1. **User Ownership**: No user can read, list, update, or delete resources belonging to another user.
2. **Identity Integrity**: When creating or updating a resource, the `userId` in the document must match the authenticated user's `request.auth.uid`.
3. **Temporal Integrity**: `createdAt` and `updatedAt` must be set using the server's time (`request.time`). Once set, `createdAt` and user profile `id` fields must be immutable.
4. **Strict Keys on Create**: Users profiles must contain exactly `id`, `name`, `email`, `createdAt`, and `updatedAt`. Shadow fields are strictly forbidden.

---

## The "Dirty Dozen" Threat Payloads

1. **Identity Spoofing in Resource Creation**: An authenticated user `attacker123` tries to create a resource with `userId` set to `victim456`.
   - *Expected Result*: `PERMISSION_DENIED`
2. **Accessing Another User's Resource**: An authenticated user `attacker123` tries to read a resource belonging to `victim456`.
   - *Expected Result*: `PERMISSION_DENIED`
3. **Blanket Reading Resources**: An attacker tries to query all resources in a collection without specifying their own `userId` as a filter.
   - *Expected Result*: `PERMISSION_DENIED`
4. **Tampering with Immutable Fields**: A user attempts to update a resource changing its `userId` or `createdAt` fields.
   - *Expected Result*: `PERMISSION_DENIED`
5. **Self-Elevated Profile Registration**: A user inserts a shadow parameter like `role: "admin"` or `isAdmin: true` into their profile.
   - *Expected Result*: `PERMISSION_DENIED`
6. **Bypassing Character Limits**: A user writes a 1MB string into an ID or string field without bounds checking.
   - *Expected Result*: `PERMISSION_DENIED`
7. **Junk Characters ID Poisoning**: A user tries to write a document with a path-variable injected with 1.5KB of garbage characters (e.g. `resources/superlonggarbageid...`).
   - *Expected Result*: `PERMISSION_DENIED`
8. **Updating Profile of Another User**: User `attacker123` tries to modify properties of profile `users/victim456`.
   - *Expected Result*: `PERMISSION_DENIED`
9. **Creating Resource for Non-Existent User**: An unauthenticated or spoofed request tries to create a resource.
   - *Expected Result*: `PERMISSION_DENIED`
10. **Writing Orphaned Resource**: Creating a resource without required keys or mismatched datatypes.
    - *Expected Result*: `PERMISSION_DENIED`
11. **Updating Post-Terminal ResState**: Forcing illegal updates to fields of saved resources that must not be changed.
    - *Expected Result*: `PERMISSION_DENIED`
12. **Bypassing Email Verification (Spoof)**: A user has `email_verified == false` but attempts high-privilege operations.
    - *Expected Result*: `PERMISSION_DENIED`
