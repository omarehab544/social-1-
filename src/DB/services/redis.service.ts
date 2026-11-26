import { redis_client } from "../connection.redis.js";


type RedisValue = string | number | boolean | object;

export const setValue = async ({ key, value, ttl }: { key: string; value: RedisValue; ttl?: number }) => {
  const data = typeof value === "string" ? value : JSON.stringify(value);
  return ttl ? redis_client.set(key, data, { EX: ttl }) : redis_client.set(key, data);
};

export const update = async ({ key, value, ttl }: { key: string; value: RedisValue; ttl?: number }) => {
  if (!(await redis_client.exists(key))) return 0;
  return setValue(ttl ? { key, value, ttl } : { key, value });
};

export const getValue = async <T = string>(key: string): Promise<T | null> => {
  const data = await redis_client.get(key);
  if (data === null) return null;
  try {
    return JSON.parse(data) as T;
  } catch {
    return data as T;
  }
};

export const ttl = (key: string) => redis_client.ttl(key);

export const exists = (key: string) => redis_client.exists(key);

export const expire = ({ key, ttl }: { key: string; ttl: number }) => redis_client.expire(key, ttl);

export const deleteKey = (...keys: string[]) => {
  if (!keys.length) return Promise.resolve(0);
  return redis_client.del(keys);
};

export const keys = (prefix: string) => redis_client.keys(`${prefix}*`);

export const incr = (key: string) => redis_client.incr(key);

export const incrWithTtl = async ({ key, ttl }: { key: string; ttl: number }) => {
  const count = await redis_client.incr(key);
  if (count === 1) await redis_client.expire(key, ttl);
  return count;
};