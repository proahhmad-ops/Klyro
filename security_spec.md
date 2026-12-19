# Klyro Firestore Security Specification

## 1. Data Invariants
1. **Owner Isolation**: `users/{userId}`, `chats/{chatId}`, `memories/{memoryId}`, and `scripts/{scriptId}` can only be read, listed, created, updated, or deleted by the verified authenticated owner (`request.auth.uid == ownerId && request.auth.token.email_verified == true`).
2. **Parent Gate on Chat Messages**: `chats/{chatId}/messages/{messageId}` must verify via `get()` that the parent `chats/{chatId}` document exists and belongs to `request.auth.uid`, and that `incoming().chatId == chatId` and `incoming().ownerId == request.auth.uid`.
3. **Agent Visibility Partitioning**: `agents/{agentId}` documents with `visibility == 'public'` may be read/listed by signed-in users, while `'private'` agents are strictly visible only to `ownerId == request.auth.uid`. Mutations are strictly limited to the owner (`ownerId == request.auth.uid`).
4. **Temporal & Identity Integrity**: `createdAt` must equal `request.time` on create and remain immutable on update; `updatedAt` must equal `request.time` on both create and update. `ownerId` / `uid` / `id` are immutable after creation.
5. **Bounded Payloads**: All strings and arrays have strict `.size()` upper bounds, and document IDs match `^[a-zA-Z0-9_\\-]+$`.

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated read on `/users/{uid}`**: `auth: null` reading another user's profile.
2. **Unverified email write on `/chats/{chatId}`**: `auth.token.email_verified == false` creating a chat thread.
3. **Cross-user chat creation**: Authenticated user A creating `/chats/chat_1` with `ownerId: "user_B"`.
4. **Shadow field injection on `/users/{uid}`**: Creating user doc with extra key `isAdmin: true`.
5. **Immutable `ownerId` hijacking**: Updating `/agents/{agentId}` attempting to change `ownerId` from A to B.
6. **Private agent scraping via list**: User B running a `list` query on `/agents` without `visibility == 'public'` filter (trying to read user A's private agent).
7. **Orphaned message injection**: User A creating `/chats/{chatB_id}/messages/{msgId}` under user B's chat thread.
8. **ID Poisoning**: Creating `/memories/abc$def..` with invalid ID characters or length > 128.
9. **Denial-of-wallet string overflow**: Creating `/scripts/{id}` with `name` of 500 characters (exceeds 100 maxLength).
10. **Client-spoofed timestamp**: Creating `/memories/{id}` with `createdAt` set to a past timestamp instead of `request.time`.
11. **Unbounded array injection**: Creating `/agents/{id}` with 20 `examplePrompts` (exceeds max 6) or `knowledgeFiles` containing non-map elements.
12. **Cross-user script deletion**: User B attempting to delete `/scripts/{scriptA_id}` owned by User A.
