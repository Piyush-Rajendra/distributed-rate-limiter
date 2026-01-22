local key = KEYS[1]
local max_points = tonumber(ARGV[1])
local duration = tonumber(ARGV[2])
local now = tonumber(ARGV[3])
local cost = tonumber(ARGV[4]) or 1

local window_start = now - (duration * 1000)

redis.call('ZREMRANGEBYSCORE', key, 0, window_start)

local current_points = redis.call('ZCARD', key)

if current_points + cost <= max_points then
    redis.call('ZADD', key, now, now)
    redis.call('EXPIRE', key, duration * 2)
    return {1, current_points + cost}
else
    return {0, current_points}
end