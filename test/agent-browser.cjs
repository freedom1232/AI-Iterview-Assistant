// Optional browser smoke test. Run with Playwright and Chromium already available.
const assert = require('node:assert/strict')
const {chromium} = require('playwright')

async function run() {
  const port = Number(process.argv[2] || 4185)
  assert.ok(Number.isInteger(port) && port > 0 && port < 65536)
  const base = `http://127.0.0.1:${port}/`
  const browser = await chromium.launch({headless: true, args: ['--disable-background-networking']})
  try {
    const page = await browser.newPage({viewport: {width: 1366, height: 850}})
    page.setDefaultTimeout(8000)
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.route('**/*', route => {
      if (route.request().url().startsWith(base)) return route.continue()
      errors.push('unexpected external request')
      return route.abort()
    })
    const click = name => page.getByRole('button', {name, exact: true}).click()
    const text = value => page.getByText(value, {exact: false}).first().waitFor()
    const answer = page.getByRole('textbox', {name: '你的回答'})
    await page.goto(base)
    await page.evaluate(() => localStorage.setItem('offerpilot.reports.v1', JSON.stringify([
      {id: 'legacy-test', role: '旧版岗位', date: 1, mode: 0, total: 1, seconds: 30,
        turns: [{q: {key: 'legacy', text: '旧版题目', tag: '旧题'}, a: '旧版回答'}]},
    ])))
    await page.reload()
    await click('练习记录')
    await click('回看')
    await text('旧版题目')
    await click('模拟面试')
    await click('使用示例')
    await click('3 题')
    await click('开始模拟面试')
    await page.getByText('面试计划', {exact: true}).click()
    await text('待覆盖方向')
    await answer.fill('在课程项目里，我负责设计 RAG 检索并核对引用，结果发现切片错误。')
    await click('提交回答')
    await text('Agent 决策 · 查本地知识库')
    await page.getByRole('link', {name: /参考来源/}).waitFor()

    await answer.fill('我参加了。')
    await click('暂存')
    await click('确认暂存')
    await page.reload()
    await click('继续练习')
    await text('Agent 决策 · 查本地知识库')
    assert.equal(await answer.inputValue(), '我参加了。')
    await click('提交回答')
    await text('Agent 决策 · 切换话题')
    await answer.fill('我还在学习。')
    await click('提交并复盘')
    await text('逐题回看')
    await click('保存复盘')
    await click('再练一场')
    await click('开始模拟面试')
    await page.getByText('面试计划', {exact: true}).click()
    await text('近期同岗位已保存记录')
    await page.setViewportSize({width: 390, height: 844})
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390)
    await click('结束练习')
    await click('退出练习')

    // Force a failure only at the route endpoint to exercise the visible fallback.
    await page.route(base + 'api/status', route => route.fulfill({json: {model: 'ready', speech: 'offline'}}))
    await page.route(base + 'api/coach', route => {
      assert.equal(route.request().postDataJSON().task, 'route')
      return route.fulfill({status: 503, json: {}})
    })
    await page.reload()
    await click('使用示例')
    await page.getByRole('switch', {name: /本机 Qwen/}).click()
    await click('开始模拟面试')
    await answer.fill('在学校项目里，我负责整理资料。')
    await click('提交回答')
    await text('决策回退')
    await text('Agent 决策 · 追问回答')
    assert.deepEqual(errors, [])
    console.log('Browser smoke passed: legacy, plan, knowledge, draft, review, memory, mobile, fallback.')
  } finally {
    await browser.close()
  }
}

run().catch(error => {
  console.error(error)
  process.exitCode = 1
})
