/**
 * El tema de ETF: siempre oscuro; claro sólo si el usuario lo elige con el
 * switch «Modo oscuro» del Profile Chip, y esa elección se recuerda.
 * Ver `src/app/tema.ts`.
 */
import { expect, test, type Page } from '@playwright/test'

/** Entra directo al Panel con un usuario de prueba (API mock). */
const PANEL = '/panel?usuario=ap.santander'

const tema = (page: Page) => page.locator('html')

async function abrirPanel(page: Page, url = PANEL) {
  await page.goto(url)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
}

async function tocarModoOscuro(page: Page) {
  await page.locator('button.profile-chip').click()
  await page.getByRole('menuitemcheckbox', { name: 'Modo oscuro' }).click()
}

test('abre en oscuro sin nada guardado', async ({ page }) => {
  await abrirPanel(page)
  await expect(tema(page)).toHaveAttribute('data-theme', 'dark')
})

test('abre en oscuro aunque la URL pida claro', async ({ page }) => {
  await abrirPanel(page, `${PANEL}&tema=light`)
  await expect(tema(page)).toHaveAttribute('data-theme', 'dark')
  // El parámetro se quita de la URL igual que antes.
  expect(new URL(page.url()).searchParams.has('tema')).toBe(false)
})

test('abre en oscuro aunque el store del kit haya guardado claro', async ({ page }) => {
  // `aureal-theme` es la clave del kit: la escribía el `?tema=light` de la documentación.
  await page.addInitScript(() => localStorage.setItem('aureal-theme', 'light'))
  await abrirPanel(page)
  await expect(tema(page)).toHaveAttribute('data-theme', 'dark')
})

test('el switch del Profile Chip pasa a claro, se recuerda y vuelve a oscuro', async ({ page }) => {
  await abrirPanel(page)
  await expect(tema(page)).toHaveAttribute('data-theme', 'dark')

  await tocarModoOscuro(page)
  await expect(tema(page)).toHaveAttribute('data-theme', 'light')
  await expect(page.getByRole('menuitemcheckbox', { name: 'Modo oscuro' })).toHaveAttribute('aria-checked', 'false')

  // Queda en claro al recargar y al volver a entrar, aunque la URL pida oscuro.
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(tema(page)).toHaveAttribute('data-theme', 'light')
  await abrirPanel(page, `${PANEL}&tema=dark`)
  await expect(tema(page)).toHaveAttribute('data-theme', 'light')

  // Volver a tocarlo lo deja en oscuro, también después de recargar.
  await tocarModoOscuro(page)
  await expect(tema(page)).toHaveAttribute('data-theme', 'dark')
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(tema(page)).toHaveAttribute('data-theme', 'dark')
})
