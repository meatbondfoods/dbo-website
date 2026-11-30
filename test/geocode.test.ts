import test from "node:test";
import assert from "node:assert/strict";
import { isChattogram, resolveArea, resolveDhakaArea, reverseGeocode } from "../src/lib/geocode.ts";

test("resolveArea matches Chattogram office and areas", () => {
  // Chandgaon office location
  const chandgaon = resolveArea(22.3811, 91.8482, "Chandgaon Thana, Chattogram");
  assert.equal(chandgaon.area, "Chandgaon");
  assert.equal(chandgaon.city, "Chattogram");

  // Agrabad
  const agrabad = resolveArea(22.3255, 91.812, "Agrabad Commercial Area");
  assert.equal(agrabad.area, "Agrabad");
  assert.equal(agrabad.city, "Chattogram");

  // GEC Circle
  const gec = resolveArea(22.3595, 91.8215, "GEC Circle, Nasirabad");
  assert.equal(gec.area, "GEC Circle");
  assert.equal(gec.city, "Chattogram");
});

test("isChattogram validates delivery zone", () => {
  assert.equal(isChattogram("Chattogram", 5), true);
  assert.equal(isChattogram("Chittagong", 12), true);
  assert.equal(isChattogram("Dhaka", 210), false);
  assert.equal(isChattogram("Chattogram", 50), false); // beyond 35 km radius
  assert.equal(isChattogram("Sylhet", 280), false);
});

test("reverseGeocode formats mapsUrl and returns area, city, and deliverability", async () => {
  const res = await reverseGeocode(22.3811, 91.8482);
  assert.ok(res.area);
  assert.ok(res.line1);
  assert.equal(res.city, "Chattogram");
  assert.equal(res.isDeliverable, true);
  assert.equal(res.isFreeDelivery, true);
  assert.ok(res.mapsUrl.includes("22.3811"));
  assert.ok(res.mapsUrl.includes("91.8482"));

  // Dhaka coordinates (e.g. Banasree)
  const dhakaRes = await reverseGeocode(23.762254, 90.431839);
  assert.equal(dhakaRes.city, "Dhaka");
  assert.equal(dhakaRes.area, "Banasree");
  assert.equal(dhakaRes.isDeliverable, false);
  assert.equal(dhakaRes.isFreeDelivery, false);
  assert.ok(dhakaRes.deliveryMessage?.includes("not available"));
});
