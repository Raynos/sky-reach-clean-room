import { Vector3 } from 'three';
import { expect, it } from 'vitest';
import { Customer, day, flight, inbound, outbound, paths, shops } from '../../src/world/kitewick/round';

function market() {
  return shops.map((_, id) => new Customer(id));
}

const HZ = 90;
const steps = Math.round(day * HZ);

it('lets each resident complete the square with continuous footwork and room to pass', () => {
  const buyers = market();
  const positions = buyers.map(() => new Vector3());
  const visited = buyers.map(() => new Set());
  let largestStep = 0, fastest = 0, nearestAtCounter = Infinity, nearestMoving = Infinity;
  let fountainClearance = Infinity, marenClearance = Infinity;
  for (let frame = 0; frame <= steps; frame++) {
    for (const buyer of buyers) {
      const previous = positions[buyer.id];
      buyer.sample(frame / HZ);
      if (frame > 0) largestStep = Math.max(largestStep, previous.distanceTo(buyer.here));
      previous.copy(buyer.here);
      visited[buyer.id].add(buyer.index);
      fastest = Math.max(fastest, buyer.speed);
      fountainClearance = Math.min(fountainClearance, Math.hypot(buyer.here.x, buyer.here.z));
      marenClearance = Math.min(marenClearance, Math.hypot(buyer.here.x - 2.6, buyer.here.z - 3.4));
    }
    for (let i = 0; i < buyers.length; i++) {
      const a = buyers[i];
      for (let j = 0; j < i; j++) {
        const b = buyers[j];
        const gap = a.here.distanceTo(b.here);
        if (a.walk && b.walk) nearestMoving = Math.min(nearestMoving, gap);
        else if (a.walk || b.walk) nearestAtCounter = Math.min(nearestAtCounter, gap);
      }
    }
  }
  expect(visited.map(stops => stops.size)).toEqual([4, 4, 4, 4]);
  expect(fastest).toBeGreaterThan(1.3);
  expect(fastest).toBeLessThan(2.5);
  expect(largestStep).toBeLessThan(2.5 / HZ + 0.002);
  expect(fountainClearance, 'feet clear the fountain and its base').toBeGreaterThan(2.25);
  expect(marenClearance, 'the central walkway leaves room for Maren').toBeGreaterThan(0.85);
  expect(nearestAtCounter, 'passing neighbours clear customers at the counter').toBeGreaterThan(1.1);
  expect(nearestMoving, 'neighbours pass with room in the walking lanes').toBeGreaterThan(1.1);
  for (const buyer of buyers) {
    const end = buyer.here.clone();
    buyer.sample(0);
    expect(buyer.here.distanceTo(end)).toBeLessThan(0.00001);
  }
});

it('keeps the counter open for both halves of all 16 trades and staggers the parcel throws', () => {
  const buyers = market();
  const transactions = new Set<string>();
  const sellerCounter = (j: number) => {
    const {x, z} = shops[j];
    return new Vector3(x, 0.229, z + Math.sign(z) * 1.09);
  };
  const seller = shops.map((_, j) => sellerCounter(j));
  let mostAirborne = 0, furthestFromSeller = 0, nearestSeller = Infinity;
  expect(inbound + flight).toBeLessThan(outbound);
  for (let frame = 0; frame < steps; frame++) {
    const serving = new Set<number>();
    let airborne = 0;
    for (const buyer of buyers) {
      buyer.sample(frame / HZ);
      const { here, index, walk, age } = buyer;
      for (const counter of seller) nearestSeller = Math.min(nearestSeller, counter.distanceTo(here));
      if (walk === 0) {
        expect(serving.has(index), `two customers at ${shops[index].name} on frame ${frame}`).toBe(false);
        serving.add(index);
      }
      if (age < inbound || age >= outbound + flight) continue;
      expect(walk).toBe(0);
      expect(buyer.speed).toBe(0);
      expect(here.distanceTo(paths[index].p[0])).toBeLessThan(0.001);
      furthestFromSeller = Math.max(furthestFromSeller, here.distanceTo(seller[index]));
      const direction = age < inbound + flight ? 'in' : age >= outbound ? 'out' : null;
      if (direction) {
        airborne++;
        transactions.add(`${buyer.id}:${index}:${direction}`);
      }
    }
    mostAirborne = Math.max(mostAirborne, airborne);
  }
  expect(transactions.size).toBe(32);
  expect(nearestSeller).toBeGreaterThan(1.1);
  expect(furthestFromSeller, 'the buyer stays in comfortable toss distance of the counter').toBeLessThan(3);
  expect(mostAirborne).toBeLessThanOrEqual(2);
});
