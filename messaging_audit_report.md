# KAMOJAMAS VILLA HOTEL & SUITE
## ENTERPRISE MESSAGING PLATFORM - FORENSIC AUDIT & STABILIZATION (PHASE 1)

### ROOT CAUSE REPORT
1. **Unordered Message Query (Critical Bug):** In `getMessages`, the query applies `limit(50)` without an `orderBy` clause. Firestore does not guarantee natural ordering. As a result, when a conversation exceeds 50 messages, the query returns an arbitrary, unordered subset of 50 messages, truncating the actual conversation history unexpectedly.
2. **Unread Count Race Condition (Data Loss):** In `sendMessage`, the conversation's unread counts (`unreadAdmin`, `unreadGuest`) are incremented by reading the snapshot (`getDoc(convRef)`) and then writing the new value. If multiple messages are sent simultaneously, the first read value becomes stale, leading to lost increments and perpetually incorrect unread counters.
3. **Expensive Read-Receipt Loop (N+1 Query Issue):** `markConversationRead` fetches ALL messages for a conversation (`getDocs`) without filtering out already read messages. It then iterates through every message and performs individual `updateDoc` calls. For long conversations, this causes massive read/write spikes, throttling, and client-side performance degradation.
4. **Memory Leaks in Timers:** `typingTimeoutRef` and scroll-to-bottom timeouts are not cleared when the component unmounts in both `MessagesTab.tsx` and `GuestMessagingWidget.tsx`.
5. **Partial Failure Swallow (Orphan Messages):** `sendMessage` catches errors during the conversation update phase and swallows them (`console.warn`). If the conversation update fails (e.g., due to offline state or rules), the message document is created but the conversation never shows it as the last message, breaking the UI sync.
6. **Unbounded Admin Query:** `getAdminConversations` retrieves all conversations in the database without any limits or pagination. As the system scales, this will pull thousands of documents into memory on every admin load.

### BUG LIST
- **BUG-001 (Data Integrity):** Messages beyond the 50 limit disappear or replace recent messages due to missing `orderBy` before `limit`.
- **BUG-002 (State Inconsistency):** Unread counters desync under concurrent message sending due to lack of Firestore `increment()`.
- **BUG-003 (Performance):** Marking a conversation as read triggers redundant network requests for already-read messages.
- **BUG-004 (Memory Leak):** React warns about state updates on unmounted components due to lingering typing and scroll timeouts.
- **BUG-005 (Storage):** Missing error handling for attachments; if message creation fails, the uploaded attachment is orphaned in Cloud Storage.
- **BUG-006 (UI):** Drafts trigger `saveDraft` on every keystroke un-debounced if the user types rapidly within the 2s window, causing excessive writes before the timer resets. (Wait, the effect clears the timeout, so it IS debounced. But the dependency includes `newMessage`, so it resets. This is fine).
- **BUG-007 (Redundant Writes):** `createConversation` and `sendMessage` immediately perform an `updateDoc` to write `conversationId` and `messageId` into themselves. This doubles the write operations unnecessarily.

### AFFECTED FILES
- `src/services/messagingService.ts`
- `src/components/GuestMessagingWidget.tsx`
- `src/features/admin/MessagesTab.tsx`
- `firestore.rules`

### ARCHITECTURE DIAGRAM (DATA FLOW)
Guest/Admin Client
   │
   ├──> `sendMessage()`
   │      ├─> `addDoc(messages)`
   │      ├─> `updateDoc(conversations)` (lastMessage, unread count)
   │      └─> `addDoc(notifications)`
   │
   ├──> `getMessages()` Listener
   │      └─> `onSnapshot(messages)` -> Updates local `messages` state -> Triggers Auto-Scroll
   │
   ├──> `markConversationRead()`
   │      ├─> `updateDoc(conversations)`
   │      └─> `getDocs(messages)` -> `updateDoc(each unread message)`
   │
   └──> `getAdminConversations()` / `getGuestConversations()` Listener
          └─> `onSnapshot(conversations)` -> Updates `conversations` list -> Updates `selectedConversation` -> Triggers unread badges

### LISTENER DIAGRAM
1. **Conversations Listener (`getAdminConversations` / `getGuestConversations`)**
   - Mounted: On component mount (`useEffect([]` or `[user]`).
   - Unmounted: On component unmount.
   - Leak Status: Safe (unsubscribes correctly).
2. **Messages Listener (`getMessages`)**
   - Mounted: When `activeConversation` or `selectedConversation` changes.
   - Unmounted: Before re-running for a new conversation, or on component unmount.
   - Leak Status: Safe (unsubscribes correctly).
3. **Scroll & Typing Timers**
   - Mounted: On message arrival or input change.
   - Unmounted: NEVER (Typing timeouts and scroll timeouts are not cleared on unmount).
   - Leak Status: LEAKING.

### FIRESTORE DIAGRAM & AUDIT
- **Collection: `conversations`**
  - Read: All docs fetched by Admin. Guest fetches by `guestId`.
  - Indexes needed: `updatedAt` desc.
- **Collection: `messages`**
  - Read: Filtered by `conversationId`.
  - Missing Index: Requires composite index on `conversationId` (ASC) and `createdAt` (ASC/DESC) to support `orderBy` with `limit`.
- **Inefficiencies**:
  - `updateDoc` immediately after `addDoc` to store the document ID.
  - Manual local sorting instead of relying on Firestore index ordering.

### PERFORMANCE REPORT
- **Admin Initial Load**: Fetches entire `conversations` collection. O(N) where N is total historical conversations. Needs active/archived segmentation or limits.
- **Message Read Cycle**: O(M) writes where M is total messages in a conversation, rather than O(U) where U is unread messages.
- **Bandwidth**: Attachments allow up to 5MB (Guest) / 10MB (Admin). No image compression before upload.
- **Rendering**: Flat mapping of messages array. No virtualization. Acceptable for <500 messages, but combined with unbounded queries, it can cause DOM bloat.

### SECURITY REPORT
- **ID Spoofing**: Rules prevent a guest from creating a conversation for another guest (`incoming().guestId == request.auth.uid`).
- **Counter Manipulation**: Rules allow a guest to update `unreadAdmin` to any value. They could artificially reset admin notifications.
- **Message Tampering**: Guest can edit their own messages. However, `editMessage` service function does not enforce timestamp validation, and rules allow arbitrary `status` updates.
- **Internal Notes Leakage**: Internal notes (`isInternalNote`) are fetched by the Admin, but if a Guest bypasses the UI and connects directly to Firestore, the rules currently allow the Guest to read ALL messages in their conversation, including internal notes. The Guest UI filters them out (`!m.isInternalNote`), but Firestore rules DO NOT restrict read access to internal notes for Guests! This is a severe data leak vulnerability.

---
**END OF REPORT - AWAITING PHASE 2 INSTRUCTIONS**
