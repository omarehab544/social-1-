"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.incrWithTtl = exports.incr = exports.keys = exports.deleteKey = exports.expire = exports.exists = exports.ttl = exports.getValue = exports.update = exports.setValue = void 0;
const connection_redis_js_1 = require("../connection.redis.js");
const setValue = async ({ key, value, ttl }) => {
    const data = typeof value === "string" ? value : JSON.stringify(value);
    return ttl ? connection_redis_js_1.redis_client.set(key, data, { EX: ttl }) : connection_redis_js_1.redis_client.set(key, data);
};
exports.setValue = setValue;
const update = async ({ key, value, ttl }) => {
    if (!(await connection_redis_js_1.redis_client.exists(key)))
        return 0;
    return (0, exports.setValue)(ttl ? { key, value, ttl } : { key, value });
};
exports.update = update;
const getValue = async (key) => {
    const data = await connection_redis_js_1.redis_client.get(key);
    if (data === null)
        return null;
    try {
        return JSON.parse(data);
    }
    catch {
        return data;
    }
};
exports.getValue = getValue;
const ttl = (key) => connection_redis_js_1.redis_client.ttl(key);
exports.ttl = ttl;
const exists = (key) => connection_redis_js_1.redis_client.exists(key);
exports.exists = exists;
const expire = ({ key, ttl }) => connection_redis_js_1.redis_client.expire(key, ttl);
exports.expire = expire;
const deleteKey = (...keys) => {
    if (!keys.length)
        return Promise.resolve(0);
    return connection_redis_js_1.redis_client.del(keys);
};
exports.deleteKey = deleteKey;
const keys = (prefix) => connection_redis_js_1.redis_client.keys(`${prefix}*`);
exports.keys = keys;
const incr = (key) => connection_redis_js_1.redis_client.incr(key);
exports.incr = incr;
const incrWithTtl = async ({ key, ttl }) => {
    const count = await connection_redis_js_1.redis_client.incr(key);
    if (count === 1)
        await connection_redis_js_1.redis_client.expire(key, ttl);
    return count;
};
exports.incrWithTtl = incrWithTtl;
