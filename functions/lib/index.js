"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyPurchaseReceipt = exports.getServerTimeAndDaily = exports.claimAnnouncementReward = exports.submitScore = void 0;
const app_1 = require("firebase-admin/app");
if ((0, app_1.getApps)().length === 0) {
    (0, app_1.initializeApp)();
}
var submitScore_1 = require("./submitScore");
Object.defineProperty(exports, "submitScore", { enumerable: true, get: function () { return submitScore_1.submitScore; } });
var claimAnnouncementReward_1 = require("./claimAnnouncementReward");
Object.defineProperty(exports, "claimAnnouncementReward", { enumerable: true, get: function () { return claimAnnouncementReward_1.claimAnnouncementReward; } });
var getServerTimeAndDaily_1 = require("./getServerTimeAndDaily");
Object.defineProperty(exports, "getServerTimeAndDaily", { enumerable: true, get: function () { return getServerTimeAndDaily_1.getServerTimeAndDaily; } });
var verifyPurchaseReceipt_1 = require("./verifyPurchaseReceipt");
Object.defineProperty(exports, "verifyPurchaseReceipt", { enumerable: true, get: function () { return verifyPurchaseReceipt_1.verifyPurchaseReceipt; } });
//# sourceMappingURL=index.js.map