const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => localStorage.setItem('fr_token', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJjbXhiZXE1a24wMDd4dW1pNGJoYnBqOW82IiwiaWF0IjoxNzk2NTUyODcxLCJleHAiOjE3OTcxNTc2NzF9.v_gjThk-UUxSIoJiMDqg90S03kM4z8w3ai8pscnjfxs'));
  const page = await ctx.newPage();
  await page.goto('http://localhost:5173', { waitUntil: 'networkidle', timeout: 15000 });
  await page.waitForTimeout(3000);
  await page.screenshot({ path: 'C:\\\\Temp\\\\shots\\\\01_people.png' });
  console.log('People shot taken');
  
  const draftNav = page.locator('button:has-text("Drafts")');
  await draftNav.click();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'C:\\\\Temp\\\\shots\\\\02_drafts.png' });
  console.log('Drafts shot taken');
  
  await browser.close();
})();
