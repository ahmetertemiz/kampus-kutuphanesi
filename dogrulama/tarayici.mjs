import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { randomBytes } from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, openSync, closeSync } from 'node:fs';
import { resolve } from 'node:path';
import { setTimeout as bekle } from 'node:timers/promises';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.LAB_PLAYWRIGHT || 'playwright');
const proje = resolve(import.meta.dirname, '..');
const sunucu = resolve(proje, 'sunucu');
const istemci = resolve(proje, 'istemci');
const cikti = resolve(import.meta.dirname, 'sonuclar');
const gecici = resolve(import.meta.dirname, '.gecici');
mkdirSync(cikti, { recursive: true });
mkdirSync(gecici, { recursive: true });
const veritabani = resolve(mkdtempSync(resolve(gecici, 'tarayici-')), 'kutuphane.db');
const python = process.env.KUTUPHANE_PYTHON || resolve(sunucu, '.venv/Scripts/python.exe');
const env = { ...process.env, SECRET_KEY: randomBytes(32).toString('hex'), KUTUPHANE_DB_DOSYASI: veritabani, PYTHONUTF8: '1' };
const site = 'http://localhost:5173';
const api = 'http://127.0.0.1:8000';

function baslat(komut, argumanlar, cwd, dosya) {
  const fd = openSync(resolve(cikti, dosya), 'w');
  try {
    return spawn(komut, argumanlar, { cwd, env, windowsHide: true, stdio: ['ignore', fd, fd] });
  } finally {
    closeSync(fd);
  }
}

async function kapat(surec) {
  if (!surec || surec.exitCode !== null || surec.signalCode !== null) return;
  await new Promise((bitti) => { surec.once('close', bitti); surec.kill(); });
}

async function hazir(surec, url) {
  const son = Date.now() + 60000;
  while (Date.now() < son) {
    if (surec.exitCode !== null) throw new Error('Sunucu kapandı: ' + url);
    try {
      const cevap = await fetch(url, { signal: AbortSignal.timeout(800) });
      if (cevap.ok) return cevap;
    } catch {}
    await bekle(200);
  }
  throw new Error('Sunucu ayağa kalkmadı: ' + url);
}

async function giris(page, ad, sifre) {
  await page.goto(site + '/giris');
  await page.getByLabel('Kullanıcı adı').fill(ad);
  await page.getByLabel('Şifre', { exact: true }).fill(sifre);
  await page.getByRole('button', { name: 'Giriş yap', exact: true }).click();
  await page.waitForURL(site + '/');
}

const numune = spawnSync(python, ['-m', 'app.tohum'], { cwd: sunucu, env, encoding: 'utf8', windowsHide: true });
assert.equal(numune.status, 0, numune.error?.message ?? numune.stderr);
const tekrar = spawnSync(python, ['-m', 'app.tohum'], { cwd: sunucu, env, encoding: 'utf8', windowsHide: true });
assert.equal(tekrar.status, 0, tekrar.error?.message ?? tekrar.stderr);
assert.match(tekrar.stdout, /zaten yüklü/);

let backend, frontend, browser;
try {
  backend = baslat(python, ['-m','uvicorn','app.main:app','--host','127.0.0.1','--port','8000'], sunucu, 'uvicorn.log');
  const openapi = await (await hazir(backend, api + '/openapi.json')).json();
  assert.equal(openapi.info.title, 'Kampüs Kütüphanesi API');
  frontend = baslat(process.execPath, ['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','5173','--strictPort'], istemci, 'vite.log');
  await hazir(frontend, site);
  browser = await chromium.launch({ executablePath: process.env.LAB_EDGE, headless: true });
  const errors = [];
  const desktop = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  desktop.on('pageerror', (hata) => errors.push(hata.message));
  await desktop.goto(site);
  await desktop.getByRole('link', { name: 'Web Programlama', exact: true }).waitFor();
  await desktop.screenshot({ path: resolve(cikti, '01-katalog.png'), fullPage: true });
  await desktop.getByRole('button', { name: 'Sonraki', exact: true }).click();
  await desktop.getByRole('link', { name: 'Yazılım Testi', exact: true }).waitFor();
  await desktop.goBack();
  await desktop.getByRole('link', { name: 'Web Programlama', exact: true }).waitFor();
  assert.equal((await desktop.request.get(api + '/oduncler')).status(), 401);
  await desktop.getByLabel('Başlık veya yazar').fill('Veritabanı');
  await desktop.getByRole('button', { name: 'Kitap ara' }).click();
  await desktop.getByRole('link', { name: 'Web Programlama', exact: true }).waitFor({ state: 'hidden' });
  await desktop.getByRole('link', { name: 'Veritabanı Tasarımı', exact: true }).waitFor();
  await desktop.reload();
  await desktop.getByRole('link', { name: 'Veritabanı Tasarımı', exact: true }).waitFor();
  assert.equal(await desktop.getByLabel('Başlık veya yazar').inputValue(), 'Veritabanı');

  await desktop.goto(site + '/hesabim');
  await desktop.waitForURL('**/giris');
  await desktop.getByRole('link', { name: 'Üye hesabı oluştur' }).click();
  await desktop.getByLabel('Kullanıcı adı').fill('dogrulama_uye');
  await desktop.getByLabel('Şifre', { exact: true }).fill('DenemeUye2026');
  await desktop.getByRole('button', { name: 'Kayıt ol', exact: true }).click();
  await desktop.waitForURL(site + '/');
  await desktop.reload();
  await desktop.getByRole('link', { name: 'Hesabım' }).waitFor();
  const yetkiDurumu = await desktop.evaluate(async (api) => {
    const token = localStorage.getItem('kampus-kutuphanesi.oturum');
    const cevap = await fetch(api + '/oduncler', { headers: { Authorization: 'Bearer ' + token } });
    return cevap.status;
  }, api);
  assert.equal(yetkiDurumu, 403);
  await desktop.goto(site + '/kutuphaneci');
  await desktop.getByRole('alert').filter({ hasText: 'Bu sayfaya erişim yetkiniz yok.' }).waitFor();

  await desktop.goto(site);
  await desktop.getByRole('link', { name: 'Veritabanı Tasarımı', exact: true }).click();
  await desktop.getByRole('button', { name: 'Rezerve et' }).click();
  await desktop.getByRole('status').filter({ hasText: 'Rezervasyon oluşturuldu.' }).waitFor();
  await desktop.getByRole('link', { name: 'Hesabım' }).click();
  await desktop.getByText('Bekliyor', { exact: true }).waitFor();
  await desktop.getByText('Canlı bildirimler açık').waitFor();
  const hesap = desktop.locator('main');
  await hesap.screenshot({ path: resolve(cikti, '02-hesabim.png') });

  const admin = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  admin.on('pageerror', (hata) => errors.push(hata.message));
  await giris(admin, 'demo_kutuphane', 'KutuphaneDemo2026');
  await admin.getByRole('link', { name: 'Kütüphaneci paneli' }).click();
  await admin.getByRole('checkbox', { name: 'Yalnız gecikenler' }).check();
  await admin.getByRole('listitem').filter({ hasText: 'KTU-003' })
    .getByRole('button', { name: 'İade al' }).click();
  await desktop.getByRole('status').filter({ hasText: 'Veritabanı Tasarımı için rezervasyonunuz hazır.' }).waitFor();
  await desktop.getByText('Hazır', { exact: true }).waitFor();
  await hesap.screenshot({ path: resolve(cikti, '05-bildirim.png') });
  await desktop.getByRole('button', { name: 'İptal et' }).click();
  await desktop.getByText('İptal edildi', { exact: true }).waitFor();
  await admin.getByRole('checkbox', { name: 'Yalnız gecikenler' }).uncheck();
  await admin.getByLabel('İşlem yapılacak kitap').selectOption({ label: 'Web Programlama' });
  const nusha = admin.getByRole('combobox', { name: 'Nüsha barkodu', exact: true });
  await nusha.selectOption({ label: 'KTU-001 · Rafta' });
  await admin.getByRole('combobox', { name: 'Üye', exact: true }).selectOption({ label: 'dogrulama_uye (#4)' });
  await admin.getByRole('button', { name: 'Ödünç ver', exact: true }).click();
  await admin.getByRole('status').filter({ hasText: 'Ödünç kaydı oluşturuldu.' }).waitFor();
  await nusha.selectOption({ label: 'KTU-001 · Ödünçte' });
  await admin.getByRole('combobox', { name: 'Üye', exact: true }).selectOption({ label: 'demo_diger (#3)' });
  const cevap = admin.waitForResponse((res) => res.url() === api + '/oduncler' && res.request().method() === 'POST');
  await admin.getByRole('button', { name: 'Ödünç ver', exact: true }).click();
  assert.equal((await cevap).status(), 409);
  await admin.getByRole('alert').filter({ hasText: 'Nüsha rafta değil' }).waitFor();
  await admin.screenshot({ path: resolve(cikti, '03-kutuphaneci.png'), fullPage: true });

  await desktop.reload();
  await desktop.getByText('Web Programlama', { exact: true }).waitFor();
  await admin.getByRole('listitem').filter({ has: admin.getByText('KTU-001 · Üye #4', { exact: true }) })
    .getByRole('button', { name: 'İade al' }).click();
  await admin.getByRole('status').filter({ hasText: 'İade alındı.' }).waitFor();
  await desktop.reload();
  await desktop.getByText('İade edildi', { exact: true }).waitFor();
  await desktop.getByRole('button', { name: 'Çıkış yap' }).click();
  await desktop.waitForURL('**/giris');
  await giris(desktop, 'dogrulama_uye', 'DenemeUye2026');
  await desktop.getByRole('link', { name: 'Hesabım' }).click();
  await desktop.getByText('İade edildi', { exact: true }).waitFor();

  const mobil = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, deviceScaleFactor: 1, hasTouch: true });
  await mobil.goto(site);
  await mobil.getByRole('link', { name: 'Web Programlama', exact: true }).waitFor();
  assert.equal(await mobil.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await mobil.screenshot({ path: resolve(cikti, '04-mobil.png'), fullPage: true });
  assert.deepEqual(errors, []);
  console.log('Arama, sayfalama, kayıt, giriş, oturum, 401/403, rezervasyon, canlı bildirim, iptal, ödünç, iade, 409 ve mobil görünüm doğrulandı.');
} finally {
  if (browser) await browser.close();
  await kapat(frontend);
  await kapat(backend);
}
