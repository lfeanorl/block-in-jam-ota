import { getApps, initializeApp } from 'firebase-admin/app';

if (getApps().length === 0) {
  initializeApp();
}

export { submitScore } from './submitScore';
export { claimAnnouncementReward } from './claimAnnouncementReward';
export { getServerTimeAndDaily } from './getServerTimeAndDaily';
export { verifyPurchaseReceipt } from './verifyPurchaseReceipt';
