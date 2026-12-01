import {test,expect} from '@playwright/test';
test('directory search, filters, favorites and persistent URL saving',async({page})=>{
 await page.goto('/search/');
 await page.getByRole('link',{name:'Browse useful websites — Directory'}).click();
 await expect(page).toHaveURL(/\/directory\//);
 const q=page.locator('#directory-query');
 const results=page.locator('#directory-results');
 for(const [query,name] of [['track aircraft','ADSB.lol'],['PDF verkleinern','PDF24'],['사진 위치 정보','Jimpl']] as const){
 await q.fill(query);await expect(results.getByRole('link',{name,exact:true})).toBeVisible();}
 await q.fill('');await page.locator('#directory-category').selectOption('Mathematics');
 await expect(results.getByRole('link',{name:'Desmos',exact:true})).toBeVisible();
 await expect(results.getByRole('link',{name:'Jimpl',exact:true})).toHaveCount(0);
 await results.locator('article').filter({has:page.getByRole('link',{name:'Desmos',exact:true})}).getByRole('button',{name:'☆ Favorite'}).click();
 await page.locator('#directory-favorites').check();
 await expect(results.locator('article')).toHaveCount(1);
 await page.reload();await page.locator('#directory-favorites').check();
 await expect(results.getByRole('link',{name:'Desmos',exact:true})).toBeVisible();
 await page.locator('#directory-url').fill('javascript:alert(1)');await page.locator('#directory-add button').click();
 await expect(page.locator('#directory-message')).toContainText('valid HTTP');
 await page.locator('#directory-url').fill('example.org');await page.locator('#directory-title').fill('Example resource');await page.locator('#directory-add button').click();
 await expect(results.getByRole('link',{name:'Example resource'})).toHaveAttribute('href','https://example.org/');
 await page.reload();await page.locator('#directory-category').selectOption('Personal');
 await expect(results.getByRole('link',{name:'Example resource'})).toBeVisible();
 await results.getByRole('button',{name:'Remove'}).click();await page.reload();
 await expect(results.getByRole('link',{name:'Example resource'})).toHaveCount(0);
 await page.setViewportSize({width:390,height:844});
 expect(await page.locator('.directory').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBeTruthy();
 await page.getByRole('link',{name:'Hub search'}).click();await expect(page).toHaveURL(/\/search\//);
});