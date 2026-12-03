import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createScholarService } from '../functions/scholar/service.ts'

const DOI = '10.1234/work'
const crossrefRecord = {
  DOI, title: ['Citation practice'], author: [{ family: 'Lee', given: 'Jin' }],
  issued: { 'date-parts': [[2023]] }, 'container-title': ['Journal'], type: 'journal-article',
}
const openAlexRecord = {
  id: 'https://openalex.org/W1', doi: `https://doi.org/${DOI}`, display_name: 'Citation practice',
  type: 'article', publication_year: 2023, cited_by_count: 7, primary_location: { source: { display_name: 'Journal' } },
  authorships: [{ author: { display_name: 'Jin Lee' } }, { author: { display_name: '김민수' } }],
  open_access: { is_oa: true }, best_oa_location: { pdf_url: 'https://example.test/open.pdf', license: 'cc-by' },
  abstract_inverted_index: { 'Third.': [3], 'Second.': [2], First: [0], 'sentence.': [1] },
}
const makeStore = (allow = true) => {
  const works = new Map()
  const charges = []
  return {
    works, charges,
    readWork: async (doi) => works.get(doi),
    writeWork: async (work) => { works.set(work.doi, work) },
    reserveSearch: async (userId) => { charges.push(userId); return allow },
  }
}
const resolve = (input = DOI) => ({ action: 'resolve', input })
const match = { action: 'match', title: 'Citation practice', authorFamily: 'Lee', year: 2023 }
const search = { action: 'search', query: 'citation practice', confirmed: true, fromYear: 2020, toYear: 2024, openAccessOnly: true, type: 'article' }
const status = (code) => new Response(null, { status: code })

test('scholar resolves DOI by negotiation and Unpaywall, then reads normalized cache', async () => {
  const calls = []
  const scholar = createScholarService({
    mailto: 'operator@example.test',
    fetch: async (url, init) => {
      calls.push(url.hostname)
      switch (url.hostname) {
        case 'doi.org':
          assert.equal(url.pathname, '/' + DOI)
          assert.equal(init.headers.Accept, 'application/vnd.citationstyles.csl+json')
          return new Response(null, { status: 302, headers: { Location: 'https://data.crossref.org/' + DOI } })
        case 'data.crossref.org':
          return Response.json(crossrefRecord)
        case 'api.unpaywall.org':
          assert.equal(url.searchParams.get('email'), 'operator@example.test')
          return Response.json({ best_oa_location: { url_for_pdf: 'https://example.test/work.pdf', license: 'cc-by', version: 'publishedVersion' } })
        default:
          assert.fail('Unexpected host: ' + url.hostname)
      }
    },
  })
  const store = makeStore()
  const { work } = await scholar(resolve('https://doi.org/10.1234/WORK?ref=discard'), 'user', store)
  assert.deepEqual(calls, ['doi.org', 'data.crossref.org', 'api.unpaywall.org'])
  assert.equal(work.source, 'doi')
  assert.equal(work.cslJson['container-title'], 'Journal')
  assert.deepEqual(work.oa, { url: 'https://example.test/work.pdf', license: 'cc-by', version: 'publishedVersion', source: 'unpaywall' })
  assert.deepEqual(await scholar(resolve(), 'another-user', store), { work })
  assert.equal(calls.length, 3)
  assert.equal(store.charges.length, 0)
})

test('scholar resolves arXiv, DOI in publisher URLs and DOI in a known article page', async () => {
  const calls = []
  const scholar = createScholarService({ fetch: async (url) => {
    calls.push(url.href)
    if (url.hostname === 'api.openalex.org') {
      return url.pathname.endsWith('/' + DOI) ? Response.json(openAlexRecord) : status(404)
    }
    if (url.hostname === 'pubmed.ncbi.nlm.nih.gov') {
      return new Response('<meta content="10.1234/work" name="citation_doi">')
    }
    return Response.json(crossrefRecord)
  } })
  const store = makeStore()
  const { work } = await scholar(resolve('https://arxiv.org/pdf/2401.01234v2.pdf'), 'user', store)
  assert.equal(work.doi, '10.48550/arxiv.2401.01234')
  const legacy = await scholar(resolve('arXiv:hep-th/9901001v3'), 'user', store)
  assert.equal(legacy.work.doi, '10.48550/arxiv.hep-th/9901001')
  const embedded = await scholar(resolve('https://dl.acm.org/doi/pdf/10.1234/WORK'), 'user', store)
  assert.equal(embedded.work.doi, DOI)
  assert.deepEqual(await scholar(resolve('https://pubmed.ncbi.nlm.nih.gov/12345/?a=private'), 'user', store), embedded)
  assert.equal(calls.at(-1), 'https://pubmed.ncbi.nlm.nih.gov/12345/')
  await assert.rejects(scholar(resolve('https://example.test/private-page'), 'user', store), { code: 'bad_request' })
  assert.equal(calls.length, 7)
})

test('scholar falls back from DOI to Crossref and then OpenAlex when needed', async () => {
  for (const crossrefAvailable of [true, false]) {
    const calls = []
    const scholar = createScholarService({ fetch: async (url, init) => {
      calls.push(url.hostname)
      assert.equal(init.redirect, 'manual')
      if (url.hostname === 'doi.org') return status(404)
      if (url.hostname === 'api.crossref.org') return crossrefAvailable ? Response.json({ message: crossrefRecord }) : status(404)
      assert.equal(url.hostname, 'api.openalex.org')
      assert.equal(url.pathname, '/works/https://doi.org/' + DOI)
      assert.equal(init.headers, undefined)
      return Response.json(openAlexRecord)
    } })
    const { work } = await scholar(resolve(), 'user', makeStore())
    assert.equal(work.source, crossrefAvailable ? 'crossref' : 'openalex')
    assert.equal(work.cslJson.title, 'Citation practice')
    assert.deepEqual(calls, ['doi.org', 'api.crossref.org', 'api.openalex.org'])
  }
})

test('scholar returns not found if all DOI providers return no record', async () => {
  const scholar = createScholarService({ fetch: async () => status(404) })
  await assert.rejects(scholar(resolve(), 'user', makeStore()), { code: 'not_found', status: 404 })
})

test('scholar blocks DOI redirects to other hosts and keeps metadata fallback', async () => {
  const scholar = createScholarService({ fetch: async (url) => {
    if (url.hostname === 'doi.org') return new Response(null, { status: 302, headers: { Location: 'http://127.0.0.1/' } })
    if (url.hostname === 'api.openalex.org') return status(404)
    assert.equal(url.hostname, 'api.crossref.org')
    return Response.json({ message: crossrefRecord })
  } })
  const { work } = await scholar(resolve(), 'user', makeStore())
  assert.equal(work.source, 'crossref')
})

test('scholar Crossref matching requests three candidates and compares the requested fields', async () => {
  const scholar = createScholarService({ mailto: 'operator@example.test', fetch: async (url) => {
    assert.equal(url.hostname, 'api.crossref.org')
    assert.equal(url.searchParams.get('query.bibliographic'), 'Citation practice Lee 2023')
    assert.equal(url.searchParams.get('mailto'), 'operator@example.test')
    assert.equal(url.searchParams.get('rows'), '3')
    assert.equal(url.searchParams.get('filter'), 'from-pub-date:2022,until-pub-date:2024')
    assert.equal(url.searchParams.has('researchTitle'), false)
    return Response.json({ message: { items: [
      crossrefRecord,
      { title: 'Other study', author: [{ family: 'Kim' }], issued: { 'date-parts': [[2022]] } },
      { title: ['Citation Practice!'] },
      crossrefRecord,
    ] } })
  } })
  const { candidates } = await scholar({ ...match, researchTitle: 'Private research' }, 'user', makeStore())
  assert.deepEqual(candidates.map((item) => item.matches), [
    { title: true, firstAuthor: true, year: true },
    { title: true, firstAuthor: null, year: null },
  ])
})

test('scholar caps simultaneous Crossref requests at three', async () => {
  let active = 0
  let peak = 0
  const scholar = createScholarService({ fetch: async (url) => {
    if (url.hostname !== 'api.crossref.org') return status(404)
    active++
    peak = Math.max(peak, active)
    await new Promise((done) => setTimeout(done, 4))
    active--
    return Response.json({ message: { items: [] } })
  } })
  await Promise.all(Array.from({ length: 8 }, () => scholar(match, 'user', makeStore())))
  assert.equal(peak, 3)
})

test('scholar retries Crossref twice, honoring Retry-After before returning a match', async () => {
  let attempts = 0
  const scholar = createScholarService({ retryDelayMs: 60000, fetch: async () =>
    ++attempts < 3
      ? new Response(null, { status: 429, headers: { 'Retry-After': '0' } })
      : Response.json({ message: { items: [crossrefRecord] } }),
  })
  assert.equal((await scholar(match, 'user', makeStore())).candidates[0].cslJson.DOI, DOI)
  assert.equal(attempts, 3)
})

test('scholar checks OpenAlex when Crossref is rate limited', async () => {
  const calls = []
  let openAlexResponse = () => Response.json({ results: [openAlexRecord] })
  const scholar = createScholarService({ retryDelayMs: 1, fetch: async (url) => {
    calls.push(url.hostname)
    return url.hostname === 'api.crossref.org' ? status(429) : openAlexResponse()
  } })
  const { candidates } = await scholar(match, 'user', makeStore())
  assert.equal(candidates[0].source, 'openalex')
  assert.equal(candidates[0].cslJson.DOI, DOI)
  assert.deepEqual(calls, Array(3).fill('api.crossref.org').concat('api.openalex.org'))

  openAlexResponse = () => Response.json({ results: [] })
  assert.deepEqual(await scholar(match, 'user', makeStore()), { candidates: [] })

  openAlexResponse = () => status(429)
  await assert.rejects(scholar(match, 'user', makeStore()), { code: 'rate_limited', status: 429 })
})

test('scholar preserves the conference name supplied by OpenAlex', async () => {
  const scholar = createScholarService({ fetch: async (url) => {
    if (url.hostname === 'api.crossref.org')
      return new Response(null, { status: 429, headers: { 'Retry-After': '120' } })
    return Response.json({ results: [{
      ...openAlexRecord,
      type: 'conference-paper',
      primary_location: { source: {
        id: 'https://openalex.org/S4363606243',
        display_name: 'neural information processing systems',
      } },
    }] })
  } })
  const { candidates } = await scholar(match, 'user', makeStore())
  assert.equal(candidates[0].cslJson.type, 'paper-conference')
  assert.equal(candidates[0].cslJson['container-title'], 'neural information processing systems')
})

test('scholar reports timeout', async () => {
  const delayed = createScholarService({ timeoutMs: 4, fetch: async (_url, init) => {
    const keepAlive = setTimeout(() => {}, 50)
    try {
      await new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(init.signal.reason), { once: true }))
    } finally {
      clearTimeout(keepAlive)
    }
  } })
  await assert.rejects(delayed(match, 'user', makeStore()), { code: 'timeout', status: 504 })
})

test('scholar rejects Hangul search queries before reserving quota or contacting OpenAlex', async () => {
  const store = makeStore()
  let requests = 0
  const scholar = createScholarService({ fetch: async () => { requests++; return Response.json({ results: [] }) } })
  for (const query of ['박사과정 지도 피드백', 'doctoral 지도', '한']) {
    await assert.rejects(scholar({ ...search, query }, 'user', store), {
      code: 'bad_request', status: 400,
    })
  }
  assert.deepEqual(store.charges, [])
  assert.equal(requests, 0)
})

test('scholar search sends only confirmed query fields and filters, and caches normalized results', async () => {
  let requests = 0
  const scholar = createScholarService({ openAlexKey: 'test-key', fetch: async (url, init) => {
    requests++
    assert.equal(url.hostname, 'api.openalex.org')
    assert.equal(url.searchParams.get('search'), 'citation practice')
    assert.equal(url.searchParams.get('filter'), 'from_publication_date:2020-01-01,to_publication_date:2024-12-31,is_oa:true,type:article')
    assert.equal(init.headers.Authorization, 'Bearer test-key')
    assert.equal(url.href.includes('private'), false)
    return Response.json({ results: [openAlexRecord] })
  } })
  const store = makeStore()
  await assert.rejects(scholar({ ...search, confirmed: false }, 'user', store), { code: 'bad_request' })
  await assert.rejects(scholar({ ...search, type: 'article,is_oa:false' }, 'user', store), { code: 'bad_request' })
  const [fresh, repeated] = await Promise.all([
    scholar({ ...search, manuscript: 'private', researcher: 'private' }, 'user', store),
    scholar(search, 'user', store),
  ])
  assert.equal(fresh.cached, false)
  assert.equal(repeated.cached, true)
  const [work] = fresh.works
  assert.equal(work.doi, DOI)
  assert.equal(work.title, 'Citation practice')
  assert.equal(work.authors[1].literal, '김민수')
  assert.equal(work.year, 2023)
  assert.equal(work.journal, 'Journal')
  assert.equal(work.citationCount, 7)
  assert.equal(work.isOpenAccess, true)
  assert.equal(work.oa.source, 'openalex')
  assert.equal(work.abstractExcerpt, 'First sentence. Second.')
  assert.deepEqual(store.charges, ['user'])
  const exhausted = makeStore(false)
  assert.equal((await scholar(search, 'other-user', exhausted)).cached, true)
  assert.deepEqual(exhausted.charges, [])
  assert.equal(requests, 1)
})

test('scholar rejects an exhausted daily quota before requesting OpenAlex', async () => {
  const scholar = createScholarService({ fetch: async () => assert.fail('fetch should not run') })
  await assert.rejects(scholar(search, 'user', makeStore(false)), { code: 'limit_exceeded', status: 429 })
})

test('scholar formats APA/IEEE locally and negotiates ACM/Chicago/MLA by DOI only', async () => {
  const accepts = []
  const scholar = createScholarService({ fetch: async (url, init) => {
    assert.equal(url.href, 'https://doi.org/' + DOI)
    accepts.push(init.headers.Accept)
    return new Response('External bibliography entry\n')
  } })
  const items = [{ ...crossrefRecord, title: 'Local title' }, { title: 'DOI 없는 자료', author: [{ family: '김', given: '민수' }] }]
  const format = (style) => scholar({ action: 'format', style, items }, 'user', makeStore())
  assert.match((await format('apa7')).entries[0].text, /Lee, J\./)
  assert.match((await format('ieee')).entries[1].text, /^\[2\] 김민수/)
  assert.equal(accepts.length, 0)
  for (const style of ['acm', 'chicago', 'mla']) {
    const { entries } = await format(style)
    assert.equal(entries[0].style, style)
    assert.equal(entries[0].text, 'External bibliography entry')
    assert.equal(entries[1].style, 'apa7')
    assert.equal(entries[1].fallback, 'missing_doi')
  }
  assert.deepEqual(accepts, [
    'text/x-bibliography; style=association-for-computing-machinery; locale=en-US',
    'text/x-bibliography; style=chicago-author-date; locale=en-US',
    'text/x-bibliography; style=modern-language-association; locale=en-US',
  ])
})

test('scholar ranks the 2017 OpenAlex preprint above same-title Crossref noise without charging search quota', async () => {
  const title = 'Attention Is All You Need'
  const calls = []
  const scholar = createScholarService({ fetch: async (url) => {
    calls.push([url.hostname, url.searchParams.get('filter')])
    if (url.hostname === 'api.crossref.org') {
      const items = url.searchParams.has('filter') ? [{ title: ['Unrelated work'] }] : [
        { ...crossrefRecord, title: [title], issued: { 'date-parts': [[2025]] } },
      ]
      return Response.json({ message: { items } })
    }
    assert.equal(url.searchParams.get('search'), title)
    return Response.json({ results: [2018, 2017].map((publication_year) => ({
      ...openAlexRecord, title, publication_year,
      doi: 'https://doi.org/' + (publication_year === 2017 ? '10.48550/arxiv.1706.03762' : '10.1234/proceedings'),
      type: publication_year === 2017 ? 'preprint' : 'article',
      authorships: [{ author: { display_name: 'Ashish Vaswani' } }],
    })) })
  } })
  const store = makeStore(false)
  const { candidates } = await scholar({ action: 'match', title, authorFamily: 'Vaswani', year: 2017 }, 'user', store)
  assert.deepEqual(calls, [
    ['api.crossref.org', 'from-pub-date:2016,until-pub-date:2018'],
    ['api.crossref.org', null],
    ['api.openalex.org', null],
  ])
  assert.deepEqual(candidates.map((item) => [item.source, item.cslJson.DOI, item.matches]), [
    ['openalex', '10.48550/arxiv.1706.03762', { title: true, firstAuthor: true, year: true }],
    ['openalex', '10.1234/proceedings', { title: true, firstAuthor: true, year: 'near' }],
    ['crossref', DOI, { title: true, firstAuthor: false, year: false }],
  ])
  assert.ok(candidates[0].score > candidates[1].score && candidates[1].score > candidates[2].score)
  assert.deepEqual(store.charges, [])
})

test('scholar retains the correct title and flags an incorrect year when OpenAlex is unavailable', async () => {
  const scholar = createScholarService({ fetch: async (url) => {
    if (url.hostname === 'api.openalex.org') return status(503)
    const items = url.searchParams.has('filter') ? [] : [crossrefRecord]
    return Response.json({ message: { items } })
  } })
  const { candidates } = await scholar({ ...match, year: 2025 }, 'user', makeStore())
  assert.equal(candidates[0].cslJson.DOI, DOI)
  assert.deepEqual(candidates[0].matches, { title: true, firstAuthor: true, year: false })
})

test('scholar uses OpenAlex OA when Unpaywall is unavailable or has no operator email', async () => {
  for (const mailto of [undefined, 'operator@example.test']) {
    const calls = []
    const scholar = createScholarService({ mailto, fetch: async (url) => {
      calls.push(url.hostname)
      if (url.hostname === 'doi.org') return Response.json(crossrefRecord)
      if (url.hostname === 'api.unpaywall.org') return status(503)
      assert.equal(url.pathname, '/works/https://doi.org/' + DOI)
      return Response.json({
        ...openAlexRecord,
        best_oa_location: { version: 'acceptedVersion' },
        open_access: { is_oa: true, oa_url: 'https://example.test/open' },
      })
    } })
    const { work } = await scholar(resolve(), 'user', makeStore())
    assert.equal(work.source, 'doi')
    assert.equal(work.openAlexId, openAlexRecord.id)
    assert.deepEqual(work.oa, { url: 'https://example.test/open', license: null, version: 'acceptedVersion', source: 'openalex' })
    assert.deepEqual(calls, ['doi.org', ...(mailto ? ['api.unpaywall.org'] : []), 'api.openalex.org'])
  }
})

test('scholar enriches an existing cache row without changing its citation metadata', async () => {
  let calls = 0
  const scholar = createScholarService({ fetch: async (url) => {
    calls++
    assert.equal(url.hostname, 'api.openalex.org')
    return Response.json(openAlexRecord)
  } })
  const store = makeStore()
  const cached = {
    doi: DOI, cacheDoi: DOI, source: 'doi', cslJson: { title: 'Cached citation' },
    verifiedAt: '2026-12-01T00:00:00.000Z',
  }
  await store.writeWork(cached)
  const { work } = await scholar(resolve(), 'user', store)
  assert.deepEqual(work, {
    ...cached, openAlexId: openAlexRecord.id,
    oa: { url: 'https://example.test/open.pdf', license: 'cc-by', version: undefined, source: 'openalex' },
  })
  assert.deepEqual(await scholar(resolve(), 'user', store), { work })
  assert.equal(calls, 1)
})

test('scholar cleans empty editors, parentheses and repeated punctuation in negotiated MLA', async () => {
  const scholar = createScholarService({ fetch: async () => new Response(
    '  Lee. Article. Journal, edited by , (), ,  vol. 3, pp. 1–2.\n  Editor, edited by Jane Doe, 2023 (revised).  ',
  ) })
  const { entries: [entry] } = await scholar({ action: 'format', style: 'mla', items: [crossrefRecord] }, 'user', makeStore())
  const expected = 'Lee. Article. Journal, vol. 3, pp. 1–2. Editor, edited by Jane Doe, 2023 (revised).'
  assert.equal(entry.text, expected)
  assert.deepEqual(entry.parts, [{ text: expected }])
})

const fetchOa = (doi = DOI) => ({ action: 'fetch_oa', doi })
const pdfUrl = 'https://journals.plos.org/plosone/article/file?id=10.1234/work'
const validPdf = (body = '%PDF-1.7\ncontent', headers = {}) => new Response(body, {
  headers: { 'Content-Type': 'application/pdf', ...headers },
})

test('scholar returns licensed PDF bytes from the matching Unpaywall location', async () => {
  const calls = []
  const scholar = createScholarService({
    mailto: 'operator@example.test',
    fetch: async (url, init) => {
      calls.push(url.href)
      assert.equal(init.redirect, 'manual')
      if (url.hostname === 'api.unpaywall.org') return Response.json({
        best_oa_location: { url: 'https://journals.plos.org/other', license: 'implied-oa' },
        oa_locations: [{ url_for_pdf: pdfUrl, license: 'cc-by-sa', version: 'acceptedVersion' }],
      })
      assert.equal(url.href, pdfUrl)
      return validPdf()
    },
  })
  const store = makeStore()
  const result = await scholar(fetchOa(), 'user', store)
  assert.equal(result.kind, 'pdf')
  assert.equal(await result.file.text(), '%PDF-1.7\ncontent')
  assert.deepEqual(result.oa, { url: pdfUrl, license: 'cc-by-sa', version: 'acceptedVersion', source: 'unpaywall' })
  assert.deepEqual(calls, ['https://api.unpaywall.org/v2/' + DOI + '?email=operator%40example.test', pdfUrl])
  assert.deepEqual(store.charges, ['user'])
})

test('scholar keeps an unlicensed PDF link and disables Unpaywall without mailto', async () => {
  const scholar = createScholarService({ mailto: 'operator@example.test', fetch: async (url) => {
    assert.equal(url.hostname, 'api.unpaywall.org')
    return Response.json({ best_oa_location: { url_for_pdf: pdfUrl, license: 'implied-oa' } })
  } })
  assert.deepEqual(await scholar(fetchOa(), 'user', makeStore()), {
    kind: 'link', url: pdfUrl, license: 'implied-oa',
  })
  const disabled = createScholarService({ fetch: async () => assert.fail('External request') })
  assert.deepEqual(await disabled({ ...fetchOa(), url: 'https://example.test/not-sent' }, 'user', makeStore()), {
    kind: 'link', url: 'https://doi.org/' + DOI,
  })
})

test('scholar uses the versioned arXiv license and keeps the arXiv-only grant as a link', async () => {
  for (const license of ['https://creativecommons.org/licenses/by/4.0/', 'https://arxiv.org/licenses/nonexclusive-distrib/1.0/']) {
    const calls = []
    const scholar = createScholarService({ fetch: async (url) => {
      calls.push(url.pathname)
      assert.equal(url.hostname, 'arxiv.org')
      if (url.pathname.startsWith('/abs/')) return new Response(
        '<meta property="og:url" content="https://arxiv.org/abs/1706.03762v7">' +
        '<div class="abs-license"><a href="' + license + '">view license</a></div>',
      )
      return validPdf()
    } })
    const result = await scholar(fetchOa('10.48550/arXiv.1706.03762'), 'user', makeStore())
    if (license.includes('creativecommons')) {
      assert.equal(result.kind, 'pdf')
      assert.equal(result.oa.license, 'cc-by-4.0')
      assert.deepEqual(calls, ['/abs/1706.03762', '/pdf/1706.03762v7'])
    } else {
      assert.deepEqual(result, {
        kind: 'link', url: 'https://arxiv.org/pdf/1706.03762', license: 'arxiv-nonexclusive-distrib-1.0',
      })
      assert.deepEqual(calls, ['/abs/1706.03762'])
    }
  }
})

test('scholar rejects an unsafe PDF hop, wrong MIME, wrong bytes, and oversized download', async () => {
  for (const response of [
    new Response(null, { status: 302, headers: { Location: 'https://untrusted.example.test/private' } }),
    validPdf('html', { 'Content-Type': 'text/html' }),
    validPdf('<html>'),
    validPdf('%PDF-', { 'Content-Length': String(30 * 1024 * 1024 + 1) }),
    validPdf(new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('%PDF-'))
        controller.enqueue(new Uint8Array(30 * 1024 * 1024))
        controller.close()
      },
    })),
  ]) {
    const scholar = createScholarService({ mailto: 'operator@example.test', fetch: async (url) => {
      if (url.hostname === 'api.unpaywall.org') return Response.json({
        best_oa_location: { url_for_pdf: pdfUrl, license: 'cc0' },
      })
      assert.equal(url.href, pdfUrl)
      return response
    } })
    assert.equal((await scholar(fetchOa(), 'user', makeStore())).kind, 'link')
  }
})

test('PDF-reference lookups use the shared daily limit for DOI and title queries', async () => {
  const scholar = createScholarService({ fetch: async (url) => {
    if (url.hostname === 'doi.org') return Response.json(crossrefRecord)
    if (url.hostname === 'api.crossref.org') return Response.json({ message: { items: [crossrefRecord] } })
    if (url.hostname === 'api.openalex.org') return status(404)
    assert.fail('Unexpected host: ' + url.hostname)
  } })
  const byDoi = { action: 'reference_lookup', doi: DOI }
  const byTitle = { action: 'reference_lookup', title: 'Citation practice', year: 2023 }
  const store = makeStore()
  assert.equal((await scholar(byDoi, 'user', store)).item.DOI, DOI)
  assert.equal((await scholar(byTitle, 'user', store)).item.DOI, DOI)
  assert.deepEqual(store.charges, ['user', 'user'])
  await assert.rejects(scholar(byDoi, 'user', makeStore(false)), { code: 'limit_exceeded' })
})
