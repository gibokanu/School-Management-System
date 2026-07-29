const durationPattern = /^(\d+)([smhd])$/;
const multipliers = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
};

export function durationToMs(value) {
  if (typeof value === 'number') return value;
  const match = durationPattern.exec(value);
  if (!match) {
    throw new Error(`Unsupported duration: ${value}`);
  }
  return Number(match[1]) * multipliers[match[2]];
}
