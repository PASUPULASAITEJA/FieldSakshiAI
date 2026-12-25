import { chromium } from 'playwright';
import { preview } from 'vite';
import { menus, steps, slug } from './src/model.js';
import assert from 'node:assert/strict';
const server = await preview({ preview: { host: '127.0.0.1', port: 4193, strictPort: true } });
const browser = await chromium.launch({ channel: 'chrome' });
try {
    const p = await browser.newPage();
    p.setDefaultTimeout(8000);
    let errors = [];
    await p.addInitScript(() => window.addEventListener('error', e => console.error(location.hash, e.error?.cause?.stack || e.message)));
    p.on('pageerror', e => errors.push(e.message));
    p.on('console', m => {
        if (m.type() === 'error')
            errors.push(m.text());
    });
    await p.goto('http://127.0.0.1:4193/');
    const click = name => p.getByRole('button', { name, exact: true }).first().click();
    async function width(w) {
        await p.setViewportSize({ width: w, height: 900 });
        if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth))
            errors.push('overflow ' + w + ' ' + p.url());
    }
    for (let w of [360, 390, 768, 1024, 1440, 1920])
        await width(w);
    await click('Explore Interactive Demo');
    await click('Open demo task');
    await p.reload();
    await p.locator('.focus').waitFor();
    for (let w of [360, 390, 768, 1024, 1440, 1920])
        await width(w);
    for (let i = 0; i < 15; i++) {
        if ([0, 12, 13, 14].includes(i))
            await p.locator('.focus button.alt').first().click();
        if (i === 13)
            await p.locator('textarea').fill('Needs structural assessment');
        if (i === 11) {
            await p.getByLabel(/I reviewed/).check();
            await p.getByLabel(/Confirm the simulated/).check();
        }
        await click(steps[i]);
        console.log(i, steps[i]);
    }
    await p.getByText('Documentation complete.', { exact: false }).first().waitFor();
    await p.getByTitle('Switch theme').click();
    await p.reload();
    await p.locator('body.dark').waitFor();
    for (let r = 0; r < 5; r++) {
        await p.getByLabel('Demo Mode', { exact: true }).selectOption(String(r));
        for (let item of menus[r]) {
            await p.locator('aside').getByTitle(item, { exact: true }).click();
            await p.waitForURL('**/#/' + slug(item));
            await p.locator('main>h2').first().waitFor();
        }
        console.log('routes', r, menus[r].length);
    }
    await width(390);
    await click('Menu');
    await p.locator('aside').getByTitle('Demo Lab').click();
    await click('Reset demo data');
    await p.locator('dialog form button').click();
    await p.waitForURL('**/#/overview');
    await width(1440);
    const sidebar = async (title) => p.locator('aside').getByTitle(title, { exact: true }).click();
    await sidebar('Create Task');
    await click('Assign task');
    assert(await p.locator(':invalid').count() > 0);
    for (const name of ['title', 'Industry', 'Description', 'Site', 'city', 'Checklist', 'Evidence', 'Instructions'])
        await p.locator('[name="' + name + '"]').fill('Test ' + name);
    await p.locator('[name=due]').fill('2027-01-04');
    await click('Assign task');
    await p.getByLabel('Demo Mode', { exact: true }).selectOption('0');
    await sidebar('My Tasks');
    await p.getByLabel('Search tasks', { exact: true }).fill('Test title');
    await p.getByText('1 matching assignments').waitFor();
    await p.getByText('Test title', { exact: true }).click();
    await p.getByText('Test Checklist', { exact: true }).waitFor();
    await p.getByLabel('Demo Mode', { exact: true }).selectOption('4');
    await sidebar('Task Templates');
    for (const name of ['Name', 'Industry', 'Description', 'Version'])
        await p.locator('[name="' + name + '"]').fill(name === 'Version' ? '1' : 'Survey X');
    await click('Save');
    await p.reload();
    await p.getByLabel('Template', { exact: true }).selectOption({ label: 'Survey X' });
    await p.getByRole('heading', { name: 'Survey X' }).waitFor();
    assert.deepEqual(errors, []);
    console.log('OK');
}
finally {
    await browser.close();
    server.httpServer.close();
}
