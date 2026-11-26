"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.eventEmitter = void 0;
const node_events_1 = require("node:events");
const sendEmail_js_1 = require("../service/sendEmail.js");
exports.eventEmitter = new node_events_1.EventEmitter();
exports.eventEmitter.on("send-email", async (options) => {
    try {
        await (0, sendEmail_js_1.sendEmail)(options);
    }
    catch (error) {
        console.error(`Failed to send email to ${options.to}:`, error.message);
    }
});
