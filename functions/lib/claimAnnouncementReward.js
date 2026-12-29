"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.claimAnnouncementReward = void 0;
const firestore_1 = require("firebase-admin/firestore");
const https_1 = require("firebase-functions/v2/https");
const REGION = 'europe-west1';
exports.claimAnnouncementReward = (0, https_1.onCall)({ region: REGION }, async (request) => {
    const uid = request.auth?.uid;
    if (!uid) {
        throw new https_1.HttpsError('unauthenticated', 'Authentication required.');
    }
    const data = (request.data ?? {});
    const announcementId = typeof data.announcementId === 'string' ? data.announcementId.trim() : '';
    if (!announcementId || announcementId.length > 128 || announcementId.includes('/')) {
        throw new https_1.HttpsError('invalid-argument', 'Invalid announcementId.');
    }
    const db = (0, firestore_1.getFirestore)();
    const annRef = db.collection('announcements').doc(announcementId);
    const claimId = `${uid}_${announcementId}`;
    const claimRef = db.collection('claimedAnnouncements').doc(claimId);
    return db.runTransaction(async (tx) => {
        const [annSnap, claimSnap] = await Promise.all([tx.get(annRef), tx.get(claimRef)]);
        if (claimSnap.exists) {
            throw new https_1.HttpsError('already-exists', 'Announcement reward already claimed.');
        }
        if (!annSnap.exists || annSnap.data()?.active === false) {
            throw new https_1.HttpsError('not-found', 'Announcement is missing or inactive.');
        }
        const annData = annSnap.data() ?? {};
        const rewardCoins = Math.max(0, Math.min(50_000, Math.floor(Number(annData.rewardCoins ?? 0))));
        const rewardGems = Math.max(0, Math.min(1_000, Math.floor(Number(annData.rewardGems ?? 0))));
        tx.set(claimRef, {
            uid,
            announcementId,
            rewardCoins,
            rewardGems,
            claimedAt: firestore_1.FieldValue.serverTimestamp(),
        });
        return {
            ok: true,
            announcementId,
            rewardCoins,
            rewardGems,
        };
    });
});
//# sourceMappingURL=claimAnnouncementReward.js.map