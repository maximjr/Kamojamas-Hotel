"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.repairOrphanedAvailability = exports.updateReservationStatus = exports.createReservation = exports.setRole = exports.onUserCreate = void 0;
const https_1 = require("firebase-functions/v2/https");
const scheduler_1 = require("firebase-functions/v2/scheduler");
const functionsV1 = require("firebase-functions/v1");
const admin = require("firebase-admin");
admin.initializeApp();
const db = admin.firestore();
// Timezone-safe UTC date range helper
function getDatesArray(start, end, inclusive = false) {
    const dateArr = [];
    const current = new Date(start.getTime());
    let maxDays = 100;
    const limitDate = new Date(end.getTime());
    if (inclusive) {
        limitDate.setUTCDate(limitDate.getUTCDate() + 1);
    }
    while (current < limitDate && maxDays > 0) {
        const yyyy = current.getUTCFullYear();
        const mm = String(current.getUTCMonth() + 1).padStart(2, "0");
        const dd = String(current.getUTCDate()).padStart(2, "0");
        dateArr.push(`${yyyy}-${mm}-${dd}`);
        current.setUTCDate(current.getUTCDate() + 1);
        maxDays--;
    }
    return dateArr;
}
// 1. Assign SUPER_ADMIN role on user creation
exports.onUserCreate = functionsV1.auth.user().onCreate(async (user) => {
    // Set SUPER_ADMIN_EMAILS in Firebase environment config as a comma-separated list.
    // Example: firebase functions:config:set admin.emails='a@example.com,b@example.com'
    // Then reference as process.env.SUPER_ADMIN_EMAILS in the v2 runtime.
    const superAdminEmails = ((process.env.SUPER_ADMIN_EMAILS || '')
        .split(',')
        .map(e => e.trim().toLowerCase())
        .filter(Boolean));
    const userDomain = user.email ? user.email.toLowerCase() : "";
    if (superAdminEmails.includes(userDomain)) {
        await admin.auth().setCustomUserClaims(user.uid, { role: "SUPER_ADMIN" });
        await db.collection("admins").doc(user.uid).set({
            email: user.email,
            role: "SUPER_ADMIN",
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
    }
    else {
        await admin.auth().setCustomUserClaims(user.uid, { role: "CUSTOMER" });
    }
    // Pre-populate user profile in firestore
    await db
        .collection("users")
        .doc(user.uid)
        .set({
        name: user.displayName || "New User",
        email: user.email,
        role: superAdminEmails.includes(userDomain)
            ? "SUPER_ADMIN"
            : "CUSTOMER",
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
    }, { merge: true });
});
exports.setRole = (0, https_1.onCall)(async (request) => {
    var _a, _b;
    if (!request.auth) {
        throw new https_1.HttpsError("unauthenticated", "User must be logged in.");
    }
    let callerRole = request.auth.token.role;
    const userId = request.auth.uid;
    if (!callerRole) {
        const userDoc = await admin.firestore().collection("users").doc(userId).get();
        if (userDoc.exists) {
            callerRole = (_a = userDoc.data()) === null || _a === void 0 ? void 0 : _a.role;
        }
    }
    const { targetUid, newRole } = request.data;
    if (!targetUid || !newRole) {
        throw new https_1.HttpsError("invalid-argument", "Missing targetUid or newRole");
    }
    const validRoles = [
        "SUPER_ADMIN",
        "ADMIN",
        "MANAGER",
        "RECEPTIONIST",
        "ACCOUNTANT",
        "STAFF",
        "CUSTOMER",
    ];
    if (!validRoles.includes(newRole)) {
        throw new https_1.HttpsError("invalid-argument", "Invalid role provided");
    }
    // Only SUPER_ADMIN and ADMIN can change roles
    if (callerRole !== "SUPER_ADMIN" && callerRole !== "ADMIN") {
        throw new https_1.HttpsError("permission-denied", "Only admins can set roles.");
    }
    // ADMIN cannot alter SUPER_ADMINs or create SUPER_ADMINs
    if (callerRole === "ADMIN") {
        if (newRole === "SUPER_ADMIN") {
            throw new https_1.HttpsError("permission-denied", "Admins cannot create Super Admins.");
        }
        const targetUser = await admin.auth().getUser(targetUid);
        if (((_b = targetUser.customClaims) === null || _b === void 0 ? void 0 : _b.role) === "SUPER_ADMIN") {
            throw new https_1.HttpsError("permission-denied", "Admins cannot modify Super Admins.");
        }
    }
    // Set the custom claim
    await admin.auth().setCustomUserClaims(targetUid, { role: newRole });
    // Update in Firestore
    await db.collection("users").doc(targetUid).update({
        role: newRole,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    return { success: true, message: `Successfully updated role to ${newRole}` };
});
exports.createReservation = (0, https_1.onCall)(async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError("unauthenticated", "User must be logged in.");
    }
    const { roomId, checkInDate, checkOutDate, guests, totalAmount } = request.data;
    if (!roomId || !checkInDate || !checkOutDate || !guests) {
        throw new https_1.HttpsError("invalid-argument", "Missing required reservation fields.");
    }
    const checkIn = new Date(checkInDate);
    const checkOut = new Date(checkOutDate);
    if (isNaN(checkIn.getTime()) || isNaN(checkOut.getTime())) {
        throw new https_1.HttpsError("invalid-argument", "Invalid date format.");
    }
    // Validate dates (must be future, checkOut > checkIn)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (checkIn < today) {
        throw new https_1.HttpsError("invalid-argument", "Check-in date cannot be in the past.");
    }
    if (checkOut <= checkIn) {
        throw new https_1.HttpsError("invalid-argument", "Check-out date must be after check-in date.");
    }
    // Generate date range
    const datesToBook = getDatesArray(checkIn, checkOut, false);
    if (datesToBook.length === 0) {
        throw new https_1.HttpsError("invalid-argument", "Invalid stay duration.");
    }
    const userId = request.auth.uid;
    const userEmail = request.auth.token.email || "";
    try {
        return await db.runTransaction(async (t) => {
            // 1. Validate Room Exists
            const roomRef = db.collection("rooms").doc(roomId);
            const roomDoc = await t.get(roomRef);
            if (!roomDoc.exists) {
                throw new https_1.HttpsError("not-found", `Room with ID ${roomId} does not exist.`);
            }
            const roomData = roomDoc.data();
            if (roomData.isArchived) {
                throw new https_1.HttpsError("failed-precondition", "Cannot book an archived room.");
            }
            if (roomData.isPublished === false) {
                throw new https_1.HttpsError("failed-precondition", "Cannot book an unpublished room.");
            }
            if (roomData.isMaintenance) {
                throw new https_1.HttpsError("failed-precondition", "Cannot book a room that is currently in maintenance.");
            }
            const maxCapacity = roomData.capacity || 2;
            if (Number(guests) > maxCapacity) {
                throw new https_1.HttpsError("failed-precondition", `This room has a maximum capacity of ${maxCapacity} guests.`);
            }
            // 2. Check Availability
            const availabilityRefs = datesToBook.map(dateStr => db.collection("roomAvailability").doc(`${roomId}_${dateStr}`));
            const availabilityDocs = await t.getAll(...availabilityRefs);
            const statsRef = db.collection("dashboardStats").doc("overview");
            const statsDoc = await t.get(statsRef);
            for (let i = 0; i < availabilityDocs.length; i++) {
                const doc = availabilityDocs[i];
                if (doc.exists) {
                    const data = doc.data();
                    if (["RESERVED", "OCCUPIED", "MAINTENANCE", "OUT_OF_SERVICE"].includes(data === null || data === void 0 ? void 0 : data.status)) {
                        throw new https_1.HttpsError("already-exists", `Room is not available on ${datesToBook[i]} (Status: ${data === null || data === void 0 ? void 0 : data.status})`);
                    }
                }
            }
            // 3. Create Reservation
            const reservationRef = db.collection("reservations").doc();
            const bookingNumber = `RES-${Math.floor(Date.now() / 1000).toString(36).toUpperCase()}`;
            const priceString = typeof roomData.price === 'string' ? roomData.price : String(roomData.price || 0);
            const roomPrice = parseFloat(priceString.replace(/[^0-9.-]+/g, ""));
            const nights = datesToBook.length;
            const subtotal = roomPrice * nights;
            const taxes = subtotal * 0.10; // 10% tax
            const secureTotalAmount = subtotal + taxes;
            const reservationData = {
                bookingNumber,
                roomId: roomId || "unknown",
                roomName: roomData.name || "Unknown Room",
                userId: userId || "unknown",
                userEmail: userEmail || "",
                checkInDate: checkInDate.split('T')[0],
                checkOutDate: checkOutDate.split('T')[0],
                guests: Number(guests) || 1,
                nights: nights,
                subtotal: subtotal,
                taxes: taxes,
                totalAmount: secureTotalAmount,
                status: "PENDING",
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            };
            t.set(reservationRef, reservationData);
            // 4. Create Availability Records
            availabilityRefs.forEach((ref, i) => {
                t.set(ref, {
                    roomId,
                    date: datesToBook[i],
                    status: "RESERVED",
                    reservationId: reservationRef.id,
                    updatedAt: admin.firestore.FieldValue.serverTimestamp()
                });
            });
            // 5. Create Timeline Entry
            const timelineRef = db.collection("reservationTimeline").doc();
            t.set(timelineRef, {
                reservationId: reservationRef.id,
                action: "CREATED",
                status: "PENDING",
                actorId: userId || "unknown",
                actorEmail: userEmail || "",
                timestamp: admin.firestore.FieldValue.serverTimestamp(),
                details: `Reservation created for ${datesToBook.length} nights.`
            });
            // 6. Create Audit Log
            const auditRef = db.collection("reservationAuditLogs").doc();
            t.set(auditRef, {
                entityId: reservationRef.id,
                entityType: "RESERVATION",
                action: "CREATE",
                performedBy: userId || "unknown",
                timestamp: admin.firestore.FieldValue.serverTimestamp(),
                changes: reservationData
            });
            // 7. Create Admin Notification
            const adminNotifRef = db.collection("notifications").doc();
            t.set(adminNotifRef, {
                type: "ADMIN",
                roles: ["SUPER_ADMIN", "ADMIN", "MANAGER", "RECEPTIONIST"],
                message: `New reservation created by ${userEmail || "a guest"} for ${roomData.name || "a room"}`,
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
                isRead: false,
                link: `/admin/reservations/${reservationRef.id}`
            });
            // 8. Create User Notification
            const userNotifRef = db.collection("notifications").doc();
            t.set(userNotifRef, {
                type: "USER",
                userId: userId || "unknown",
                message: `Your reservation for ${roomData.name || "your room"} has been received and is pending confirmation.`,
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
                isRead: false,
                link: `/reservations`
            });
            // 7. Update Dashboard Statistics
            const price = secureTotalAmount || 0;
            if (statsDoc.exists) {
                t.update(statsRef, {
                    pendingReservations: admin.firestore.FieldValue.increment(1),
                    totalReservations: admin.firestore.FieldValue.increment(1),
                    projectedRevenue: admin.firestore.FieldValue.increment(price),
                    lastUpdatedAt: admin.firestore.FieldValue.serverTimestamp()
                });
            }
            else {
                t.set(statsRef, {
                    pendingReservations: 1,
                    totalReservations: 1,
                    projectedRevenue: price,
                    confirmedReservations: 0,
                    cancelledReservations: 0,
                    completedReservations: 0,
                    actualRevenue: 0,
                    lastUpdatedAt: admin.firestore.FieldValue.serverTimestamp()
                });
            }
            return {
                success: true,
                reservationId: reservationRef.id,
                bookingNumber
            };
        });
    }
    catch (error) {
        if (error instanceof https_1.HttpsError)
            throw error;
        console.error("[createReservation] Transaction failed:", error);
        throw new https_1.HttpsError("internal", error.message || "Failed to create reservation");
    }
});
exports.updateReservationStatus = (0, https_1.onCall)(async (request) => {
    var _a;
    if (!request.auth) {
        throw new https_1.HttpsError("unauthenticated", "User must be logged in.");
    }
    const { reservationId, newStatus, reason } = request.data;
    if (!reservationId || !newStatus) {
        throw new https_1.HttpsError("invalid-argument", "Missing reservationId or newStatus");
    }
    const validStatuses = ["PENDING", "CONFIRMED", "CHECKED_IN", "CHECKED_OUT", "CANCELLED", "NO_SHOW", "EXPIRED", "COMPLETED"];
    if (!validStatuses.includes(newStatus)) {
        throw new https_1.HttpsError("invalid-argument", `Invalid status: ${newStatus}`);
    }
    const userId = request.auth.uid;
    let callerRole = request.auth.token.role;
    // Fallback to fetch role from Firestore if custom claim is not present
    if (!callerRole) {
        const userDoc = await admin.firestore().collection("users").doc(userId).get();
        if (userDoc.exists) {
            callerRole = (_a = userDoc.data()) === null || _a === void 0 ? void 0 : _a.role;
        }
    }
    if (callerRole)
        callerRole = callerRole.toUpperCase();
    const isAdmin = ["SUPER_ADMIN", "ADMIN", "MANAGER", "RECEPTIONIST"].includes(callerRole);
    try {
        return await db.runTransaction(async (t) => {
            var _a;
            const reservationRef = db.collection("reservations").doc(reservationId);
            const resDoc = await t.get(reservationRef);
            if (!resDoc.exists) {
                throw new https_1.HttpsError("not-found", "Reservation not found");
            }
            const resData = resDoc.data();
            const currentStatus = resData.status;
            if (!isAdmin && resData.userId !== userId) {
                throw new https_1.HttpsError("permission-denied", "Not authorized to modify this reservation");
            }
            // If not admin, can only cancel pending/confirmed reservations
            if (!isAdmin) {
                if (newStatus !== "CANCELLED") {
                    throw new https_1.HttpsError("permission-denied", "Guests can only cancel reservations");
                }
                if (!["PENDING", "CONFIRMED"].includes(currentStatus)) {
                    throw new https_1.HttpsError("failed-precondition", "Reservation cannot be cancelled at this stage");
                }
            }
            // Status transition validation
            if (callerRole !== "SUPER_ADMIN" && (currentStatus === "CANCELLED" || currentStatus === "CHECKED_OUT" || currentStatus === "EXPIRED" || currentStatus === "NO_SHOW")) {
                throw new https_1.HttpsError("failed-precondition", `Cannot transition from terminal state: ${currentStatus}`);
            }
            if (isAdmin && callerRole !== "SUPER_ADMIN") {
                const validTransitions = {
                    "PENDING": ["CONFIRMED", "CANCELLED", "EXPIRED"],
                    "CONFIRMED": ["CHECKED_IN", "CANCELLED", "NO_SHOW"],
                    "CHECKED_IN": ["CHECKED_OUT", "NO_SHOW"],
                    "CHECKED_OUT": ["COMPLETED"]
                };
                if (!((_a = validTransitions[currentStatus]) === null || _a === void 0 ? void 0 : _a.includes(newStatus))) {
                    throw new https_1.HttpsError("failed-precondition", `Invalid admin transition from ${currentStatus} to ${newStatus}`);
                }
            }
            const statsRef = db.collection("dashboardStats").doc("overview");
            const statsDoc = await t.get(statsRef);
            // Get dates to update availability
            const checkIn = new Date(resData.checkInDate);
            const checkOut = new Date(resData.checkOutDate);
            const datesToBook = getDatesArray(checkIn, checkOut, false);
            const roomId = resData.roomId;
            const availabilityRefs = datesToBook.map(dateStr => db.collection("roomAvailability").doc(`${roomId}_${dateStr}`));
            // Determine new availability status based on reservation status
            let newAvailStatus = "";
            let shouldDeleteAvail = false;
            if (newStatus === "CONFIRMED")
                newAvailStatus = "RESERVED";
            else if (newStatus === "CHECKED_IN")
                newAvailStatus = "OCCUPIED";
            else if (["CANCELLED", "NO_SHOW", "EXPIRED", "CHECKED_OUT", "COMPLETED"].includes(newStatus)) {
                shouldDeleteAvail = true;
            }
            else {
                newAvailStatus = "RESERVED"; // PENDING
            }
            if (shouldDeleteAvail) {
                availabilityRefs.forEach(ref => t.delete(ref));
            }
            else if (newAvailStatus) {
                availabilityRefs.forEach((ref, i) => {
                    t.set(ref, {
                        roomId: roomId || "unknown",
                        date: datesToBook[i] || "",
                        reservationId: reservationId || "unknown",
                        status: newAvailStatus,
                        updatedAt: admin.firestore.FieldValue.serverTimestamp()
                    }, { merge: true });
                });
            }
            // Update reservation
            t.update(reservationRef, {
                status: newStatus,
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });
            // Create timeline entry
            const timelineRef = db.collection("reservationTimeline").doc();
            t.set(timelineRef, {
                reservationId: reservationId || "unknown",
                action: `STATUS_CHANGED_TO_${newStatus}`,
                status: newStatus,
                previousStatus: currentStatus || "",
                actorId: userId || "unknown",
                reason: reason || "",
                timestamp: admin.firestore.FieldValue.serverTimestamp()
            });
            // Audit log
            const auditRef = db.collection("reservationAuditLogs").doc();
            t.set(auditRef, {
                entityId: reservationId || "unknown",
                entityType: "RESERVATION",
                action: "UPDATE_STATUS",
                performedBy: userId || "unknown",
                timestamp: admin.firestore.FieldValue.serverTimestamp(),
                changes: {
                    status: { old: currentStatus || "", new: newStatus }
                }
            });
            // Notification
            if (currentStatus !== newStatus) {
                let message = `Your reservation status was updated to ${newStatus}.`;
                if (newStatus === "CONFIRMED")
                    message = `Your reservation for ${resData.roomName || "your room"} has been CONFIRMED.`;
                else if (newStatus === "CANCELLED")
                    message = `Your reservation for ${resData.roomName || "your room"} has been CANCELLED.`;
                else if (newStatus === "CHECKED_IN")
                    message = `You have been checked in to ${resData.roomName || "your room"}. Enjoy your stay!`;
                else if (newStatus === "CHECKED_OUT")
                    message = `You have checked out from ${resData.roomName || "your room"}. Thank you for choosing us!`;
                const userNotifRef = db.collection("notifications").doc();
                t.set(userNotifRef, {
                    type: "USER",
                    userId: resData.userId || "unknown",
                    message: message,
                    createdAt: admin.firestore.FieldValue.serverTimestamp(),
                    isRead: false,
                    link: `/reservations`
                });
            }
            // Update dashboard stats
            if (statsDoc.exists) {
                const updates = {
                    lastUpdatedAt: admin.firestore.FieldValue.serverTimestamp()
                };
                // Decrement old status count
                if (currentStatus === "PENDING")
                    updates.pendingReservations = admin.firestore.FieldValue.increment(-1);
                if (currentStatus === "CONFIRMED")
                    updates.confirmedReservations = admin.firestore.FieldValue.increment(-1);
                // Increment new status count
                if (newStatus === "PENDING")
                    updates.pendingReservations = admin.firestore.FieldValue.increment(1);
                if (newStatus === "CONFIRMED")
                    updates.confirmedReservations = admin.firestore.FieldValue.increment(1);
                if (newStatus === "CANCELLED")
                    updates.cancelledReservations = admin.firestore.FieldValue.increment(1);
                if (newStatus === "CHECKED_OUT")
                    updates.completedReservations = admin.firestore.FieldValue.increment(1);
                // Handle revenue
                const price = resData.totalAmount || 0;
                if (newStatus === "CANCELLED" || newStatus === "NO_SHOW" || newStatus === "EXPIRED") {
                    updates.projectedRevenue = admin.firestore.FieldValue.increment(-price);
                }
                if (newStatus === "CHECKED_OUT") {
                    updates.actualRevenue = admin.firestore.FieldValue.increment(price);
                    // if it came from confirmed, projected was already tracking it, but let's keep simple
                }
                t.update(statsRef, updates);
            }
            return { success: true, message: `Reservation updated to ${newStatus}` };
        });
    }
    catch (error) {
        if (error instanceof https_1.HttpsError || (error === null || error === void 0 ? void 0 : error.code)) {
            throw new https_1.HttpsError(error.code || "internal", error.message);
        }
        console.error("[updateReservationStatus] Transaction failed:", error);
        throw new https_1.HttpsError("internal", error.message || "Failed to update reservation");
    }
});
// Repair orphaned availability records daily
exports.repairOrphanedAvailability = (0, scheduler_1.onSchedule)("every 24 hours", async (event) => {
    var _a;
    console.log("Starting orphaned availability repair process...");
    try {
        // 1. Get all availability records
        const availabilitySnapshot = await db.collection("roomAvailability").get();
        let deletedCount = 0;
        // Process in batches
        const batches = [];
        let currentBatch = db.batch();
        let opCount = 0;
        for (const doc of availabilitySnapshot.docs) {
            const data = doc.data();
            const reservationId = data.reservationId;
            if (!reservationId)
                continue;
            // Check if reservation exists
            const resDoc = await db.collection("reservations").doc(reservationId).get();
            if (!resDoc.exists || ["CANCELLED", "NO_SHOW", "EXPIRED", "CHECKED_OUT", "COMPLETED"].includes((_a = resDoc.data()) === null || _a === void 0 ? void 0 : _a.status)) {
                // Orphaned or terminal state reservation - delete availability
                currentBatch.delete(doc.ref);
                deletedCount++;
                opCount++;
                if (opCount === 500) {
                    batches.push(currentBatch.commit());
                    currentBatch = db.batch();
                    opCount = 0;
                }
            }
        }
        if (opCount > 0) {
            batches.push(currentBatch.commit());
        }
        await Promise.all(batches);
        console.log(`Successfully repaired/deleted ${deletedCount} orphaned availability records.`);
    }
    catch (error) {
        console.error("Failed to repair orphaned availability records:", error);
    }
});
//# sourceMappingURL=index.js.map