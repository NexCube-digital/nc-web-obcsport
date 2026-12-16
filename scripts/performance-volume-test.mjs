const apiBaseUrl = new URL(
  process.env.SPORT_OBC_PERF_API_URL ?? 'http://127.0.0.1:3000/api/v1',
)

if (!['127.0.0.1', 'localhost', '[::1]'].includes(apiBaseUrl.hostname)) {
  throw new Error('Performance tests are restricted to a loopback API target.')
}

const stages = [
  { requests: 50, concurrency: 5 },
  { requests: 100, concurrency: 10 },
  { requests: 300, concurrency: 15 },
  { requests: 500, concurrency: 20 },
  { requests: 1000, concurrency: 25 },
]
const clientCount = 30
const p95LimitMs = 1000
const recoveryLimitMs = 500

function percentile(values, proportion) {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.max(0, Math.ceil(sorted.length * proportion) - 1)] ?? 0
}

async function request(path, headers = {}) {
  const startedAt = performance.now()
  const endpointUrl = new URL(
    `${apiBaseUrl.pathname.replace(/\/$/, '')}${path.startsWith('/') ? path : `/${path}`}`,
    apiBaseUrl.origin,
  )
  const response = await fetch(endpointUrl, {
    headers,
    signal: AbortSignal.timeout(15000),
  })
  const body = await response.arrayBuffer()
  return {
    status: response.status,
    latencyMs: performance.now() - startedAt,
    bytes: body.byteLength,
  }
}

async function runStage({ requests, concurrency }) {
  const results = new Array(requests)
  let nextIndex = 0
  const workers = Array.from({ length: concurrency }, async () => {
    while (true) {
      const index = nextIndex++
      if (index >= requests) return

      const clientId = (index % clientCount) + 1
      const clientIp = `198.18.0.${clientId}`
      try {
        results[index] = await request('/sports/resources', {
          'X-Forwarded-For': clientIp,
          'X-Load-Test': 'sport-obc-local-read-only',
        })
      } catch (error) {
        results[index] = { status: 0, error: error.message, latencyMs: 0, bytes: 0 }
      }
    }
  })

  const startedAt = performance.now()
  await Promise.all(workers)
  const durationSec = (performance.now() - startedAt) / 1000
  const latencies = results.filter((result) => result.status > 0).map((result) => result.latencyMs)
  const successes = results.filter((result) => result.status === 200).length
  const failures = results.filter((result) => result.status !== 200).length
  const rateLimited = results.filter((result) => result.status === 429).length
  const statusCounts = results.reduce((counts, result) => {
    const status = String(result.status)
    counts[status] = (counts[status] ?? 0) + 1
    return counts
  }, {})
  const p95Ms = percentile(latencies, 0.95)
  const avgMs = latencies.length
    ? latencies.reduce((total, latency) => total + latency, 0) / latencies.length
    : 0
  const totalBytes = results.reduce((total, result) => total + result.bytes, 0)
  const passed = successes === requests && p95Ms <= p95LimitMs

  return {
    requests,
    concurrency,
    successes,
    failures,
    rateLimited,
    statusCounts,
    durationSec: Number(durationSec.toFixed(2)),
    rps: Number((requests / durationSec).toFixed(2)),
    avgMs: Number(avgMs.toFixed(2)),
    p50Ms: Number(percentile(latencies, 0.5).toFixed(2)),
    p95Ms: Number(p95Ms.toFixed(2)),
    maxMs: Number(Math.max(0, ...latencies).toFixed(2)),
    avgResponseBytes: Math.round(totalBytes / requests),
    passed,
  }
}

console.log(`Read-only API benchmark: ${apiBaseUrl.origin}${apiBaseUrl.pathname}`)
console.log(`Scenarios: ${stages.map((stage) => stage.requests).join(', ')} requests; concurrency capped at ${stages.at(-1).concurrency}`)
console.log(`Acceptance: HTTP 200 for every request, p95 <= ${p95LimitMs} ms, recovery health <= ${recoveryLimitMs} ms`)

const results = []
for (const stage of stages) {
  const result = await runStage(stage)
  results.push(result)
  console.log(JSON.stringify(result))
}

const recovery = await request('/health')
const recoveryPassed = recovery.status === 200 && recovery.latencyMs <= recoveryLimitMs
console.log(JSON.stringify({
  recovery: {
    status: recovery.status,
    latencyMs: Number(recovery.latencyMs.toFixed(2)),
    passed: recoveryPassed,
  },
}))

if (results.some((result) => !result.passed) || !recoveryPassed) {
  process.exitCode = 1
}