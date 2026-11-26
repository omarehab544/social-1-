"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Validation = void 0;
const globalErrorHandling_js_1 = require("../utils/globalErrorHandling.js");
const Validation = (schema) => {
    return async (req, res, next) => {
        const ResultError = [];
        for (const key of Object.keys(schema)) {
            if (!schema[key])
                continue;
            const result = schema[key].safeParse(req[key]);
            if (!result.success) {
                for (const issue of result.error.issues) {
                    ResultError.push(`${issue.path.join(".")}: ${issue.message}`);
                }
            }
        }
        if (ResultError.length > 0) {
            throw new globalErrorHandling_js_1.AppError(ResultError.join(" | "), 400);
        }
        next();
    };
};
exports.Validation = Validation;
