// Shared by the ship and its reflection. Local +X points to the bow,
// +Z to starboard. The berth rotates this plan by -yaw about world Y.
export const anchorage = {
  x: 7074, z: -2469, yaw: .16,
  aft: -103, bow: 114, halfBeam: 18, rail: 16.76,
  tanks: [-48, -13, 22, 57],
} as const
