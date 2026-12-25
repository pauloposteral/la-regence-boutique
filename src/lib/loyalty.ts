/** Coupons that points can buy. Same table as the `redeem_points` function of the database, which is what really applies. */
export const REWARDS = [
  { points: 100, discount: 10 },
  { points: 250, discount: 30 },
  { points: 500, discount: 70 },
] as const;

/** The first reward still out of reach, or null when every one can be taken. */
export function nextReward(points: number): (typeof REWARDS)[number] | null {
  return REWARDS.find((reward) => points < reward.points) ?? null;
}
