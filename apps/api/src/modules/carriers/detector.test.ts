import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  detectCarrierCandidates,
  detectCarriers,
  verifyUpuS10Checksum,
} from "./detector";

describe("verifyUpuS10Checksum", () => {
  it("validates a known valid Thailand Post UPU S10 number", () => {
    // EF582621151TH: weighted sum = 5*8+8*6+2*4+6*2+2*3+1*5+1*9+5*7 = 40+48+8+12+6+5+9+35 = 163
    // 163 % 11 = 9 -> 11 - 9 = 2; let's verify our test vector directly:
    assert.equal(verifyUpuS10Checksum("EF582621152TH"), true);
    assert.equal(verifyUpuS10Checksum("EF582621151TH"), false);
  });

  it("handles spaces and lowercase input", () => {
    assert.equal(verifyUpuS10Checksum(" ef 5826 2115 2 th "), true);
  });

  it("rejects non-UPU S10 strings", () => {
    assert.equal(verifyUpuS10Checksum("TH01234567890A"), false);
    assert.equal(verifyUpuS10Checksum("12345"), false);
  });
});

describe("detectCarriers", () => {
  it("returns only THAILAND_POST with score 100 when UPU S10 checksum passes", () => {
    const candidates = detectCarrierCandidates("EF582621152TH");
    assert.equal(candidates.length, 1);
    assert.equal(candidates[0]?.carrierCode, "THAILAND_POST");
    assert.equal(candidates[0]?.score, 100);
    assert.equal(candidates[0]?.checksumValid, true);
  });

  it("still returns THAILAND_POST with lower score when checksum mismatches", () => {
    const candidates = detectCarrierCandidates("EF582621151TH");
    assert.equal(candidates[0]?.carrierCode, "THAILAND_POST");
    assert.equal(candidates[0]?.score, 75);
    assert.equal(candidates[0]?.checksumValid, false);
  });

  it("prioritizes SPX for explicit SPXTH prefix", () => {
    assert.deepEqual(detectCarriers("SPXTH0492817364"), ["SPX"]);
  });

  it("returns both FLASH and SPX for TH collision zone ending with a letter", () => {
    assert.deepEqual(detectCarriers("TH01234567890A"), ["FLASH", "SPX"]);
  });

  it("strongly favors FLASH when TH body contains internal letters", () => {
    const candidates = detectCarrierCandidates("TH0876G5S6FA77");
    assert.equal(candidates[0]?.carrierCode, "FLASH");
    assert.ok((candidates[0]?.score ?? 0) > (candidates[1]?.score ?? 0));
  });

  it("detects J&T Express 12-digit domestic waybills and JTTH prefix", () => {
    assert.deepEqual(detectCarriers("829104551234"), ["JNT"]);
    assert.deepEqual(detectCarriers("JTTH012345678901"), ["JNT"]);
  });

  it("detects KEX/Kerry known prefixes", () => {
    assert.deepEqual(detectCarriers("KEX123456789012"), ["KEX"]);
    assert.deepEqual(detectCarriers("TBK101901611"), ["KEX"]);
    assert.deepEqual(detectCarriers("SDOF9876543210"), ["KEX"]);
  });

  it("returns empty array for unrecognized or too-short inputs", () => {
    assert.deepEqual(detectCarriers("abc"), []);
    assert.deepEqual(detectCarriers("ZZZZZ99999"), []);
  });
});
