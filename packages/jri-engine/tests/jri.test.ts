import assert from "node:assert/strict";
import { test } from "node:test";

import {
    calculateJRI,
    computeTier,
    normalizeWeights,
    scoreAcademic,
    scoreDSA,
    scoreHackathon,
    type DSAProfileInput,
    type JRIInput,
} from "../src/index";

const leetcode = (overrides: Partial<DSAProfileInput> = {}): DSAProfileInput => ({
    platform: "LEETCODE",
    totalSolved: 250,
    easySolved: 100,
    mediumSolved: 140,
    hardSolved: 10,
    rating: 1500,
    contestsCount: 10,
    ...overrides,
});

const near = (actual: number, expected: number) =>
    assert.ok(Math.abs(actual - expected) < 0.01, `${actual} is not close to ${expected}`);

test("DSA score adds up from the documented parts", () => {
    // 10 for volume, 20 for hard problems, 5 + 5 for presence, 7.5 for rating
    assert.equal(scoreDSA([leetcode()]).score, 47.5);
});

test("academic score caps coursework at 30 points", () => {
    const result = scoreAcademic({ cgpa: 8, coreCoursesTaken: 50, advancedCoursesTaken: 50 });
    assert.equal(result.score, 86);
});

test("an empty profile scores 0 and is a Rookie", () => {
    const result = calculateJRI({});
    assert.equal(result.jriScore, 0);
    assert.equal(result.tier, "Rookie");
});

test("a missing component passes its weight to the others", () => {
    const { weights, jriScore, components } = calculateJRI({ dsaProfiles: [leetcode()] });
    assert.deepEqual(weights, { dsa: 1, projects: 0, academic: 0, hackathon: 0 });
    assert.equal(jriScore, components.dsa.score);
});

test("custom weights are normalised, and negative ones count as zero", () => {
    const weights = normalizeWeights({ dsa: 3, projects: 1, academic: 0, hackathon: -5 });
    assert.deepEqual(weights, { dsa: 0.75, projects: 0.25, academic: 0, hackathon: 0 });
});

test("weights always add up to 1", () => {
    for (const input of [undefined, {}, { dsa: 0 }, { dsa: 0, projects: 0, academic: 0, hackathon: 0 }]) {
        const w = normalizeWeights(input);
        near(w.dsa + w.projects + w.academic + w.hackathon, 1);
    }
});

test("tier boundaries belong to the higher tier", () => {
    assert.deepEqual([44.99, 45, 60, 70, 80, 90].map(computeTier), [
        "Rookie", "Challenger", "Rising", "Pro", "Elite", "Legend",
    ]);
});

test("one invalid project score does not turn the result into NaN", () => {
    const result = calculateJRI({
        projectAnalyses: [
            { overallScore: 80, createdAt: "2026-02-01" },
            { overallScore: Number.NaN, createdAt: "2026-01-01" },
        ],
    });
    assert.equal(result.jriScore, 80);
    assert.equal(result.projects.analysesCount, 1);
});

test("a runner-up is not scored as a winner", () => {
    const score = (prize: string) =>
        scoreHackathon([{ prize, participationDate: "2026-01-01" }], new Date("2026-02-01"))
            .details.achievement;
    assert.equal(score("Winner"), 40);
    assert.equal(score("1st Runner Up"), 25);
    assert.equal(score("runner_up"), 25);
    assert.equal(score("participation"), 10);
});

test("the same input and date always give the same score", () => {
    const input: JRIInput = {
        asOf: "2026-06-01",
        dsaProfiles: [leetcode()],
        hackathons: [{ prize: "winner", participationDate: "2025-12-01" }],
    };
    const now = calculateJRI(input);
    const realNow = Date.now;
    try {
        Date.now = () => realNow() + 5 * 365 * 24 * 60 * 60 * 1000;
        assert.deepEqual(calculateJRI(input), now);
    } finally {
        Date.now = realNow;
    }
    // The date is what changes it: two years later the hackathon is not recent.
    assert.ok(calculateJRI({ ...input, asOf: "2028-06-01" }).jriScore < now.jriScore);
});
