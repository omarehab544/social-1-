import { EventEmitter } from "node:events";
import { sendEmail, type SendEmailOptions } from "../service/sendEmail.js";

export const eventEmitter = new EventEmitter();

eventEmitter.on("send-email", async (options: SendEmailOptions) => {
  try {
    await sendEmail(options);
  } catch (error) {
    console.error(`Failed to send email to ${options.to}:`, (error as Error).message);
  }
});