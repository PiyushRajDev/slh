import type { StudentResult } from "@/components/report/types"

// Invented people. The numbers follow a fixed pattern, so the page looks the
// same on every load without storing anyone's real results.
const FIRST = ["Asha", "Rohan", "Meera", "Kabir", "Diya", "Arjun", "Tara", "Neel"]
const LAST = ["Sample", "Example", "Demo", "Placeholder", "Specimen"]
const PROFILES = ["frontend_app", "backend_api", "academic", "library"]

/** Small repeatable generator (mulberry32), returning values from 0 to 1. */
function sequence(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function buildSampleStudents(count = 40): StudentResult[] {
  const next = sequence(2026)
  const upTo = (max: number) => Math.floor(next() * (max + 1))

  return Array.from({ length: count }, (_, index) => {
    const name = `${FIRST[index % FIRST.length]} ${LAST[index % LAST.length]}`
    const username = `sample-student-${index + 1}`
    const easy = upTo(180)
    const medium = upTo(160)
    const hard = upTo(40)

    const repos = Array.from({ length: 1 + upTo(2) }, (_, repo) => ({
      repoUrl: `https://example.com/${username}/project-${repo + 1}`,
      repoName: `project-${repo + 1}`,
      success: true,
      profileId: PROFILES[upTo(PROFILES.length - 1)],
      score: 15 + upTo(70),
      confidenceLevel: "HIGH",
      durationMs: 0,
    }))
    const best = repos.reduce((a, b) => (b.score > a.score ? b : a))

    return {
      student: {
        rowIndex: index + 1,
        timestamp: "2026-01-01T00:00:00.000Z",
        name,
        uid: `SAMPLE${String(index + 1).padStart(3, "0")}`,
        email: `${username}@example.com`,
        leetcodeUrl: `https://example.com/leetcode/${username}`,
        leetcodeUsername: username,
        githubUrl: `https://example.com/${username}`,
        githubUsername: username,
        city: "Sample City",
      },
      leetcode: {
        success: true,
        data: {
          profile: { username, realName: name, ranking: 0, reputation: 0 },
          difficultyStats: { easy, medium, hard, total: easy + medium + hard },
          recentSubmissions: [],
        },
        durationMs: 0,
      },
      codeforces: null,
      github: {
        reposAnalyzed: repos.length,
        repos,
        bestScore: best.score,
        bestProfile: best.profileId,
        avgScore: repos.reduce((sum, r) => sum + r.score, 0) / repos.length,
      },
      totalDurationMs: 0,
    }
  })
}
