import { expect, test } from '@playwright/test'

function makeJwt(payload: Record<string, unknown>): string {
  const encode = (obj: Record<string, unknown>) =>
    Buffer.from(JSON.stringify(obj)).toString('base64url')
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(payload)}.sig`
}

test.describe('Clinic frontend E2E flows', () => {
  test('toggles Arabic/English language, persists selection, and renders 404 for unknown routes', async ({
    page,
  }) => {
    await page.route('**/api/specializations*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items: [{ id: 1, name: 'الباطنة' }],
          pageNumber: 1,
          pageSize: 100,
          totalCount: 1,
          totalPages: 1,
          hasPreviousPage: false,
          hasNextPage: false,
        }),
      }),
    )
    await page.route('**/api/clinics', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([{ id: 1, name: 'عيادة النيل', specializations: [] }]),
      }),
    )

    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar')
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await expect(page.getByText('الباطنة')).toBeVisible()

    await page.getByRole('button', { name: 'Switch to English' }).first().click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')

    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')

    await page.goto('/some-missing-page')
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()

    await page.getByRole('button', { name: 'التبديل إلى العربية' }).first().click()
    await expect(page.getByRole('heading', { name: 'الصفحة غير موجودة' })).toBeVisible()
  })

  test('guest clicks slot, logs in as patient, returns to doctor profile, and books appointment', async ({
    page,
  }) => {
    const patientJwt = makeJwt({
      role: 'Patient',
      sub: '10',
      email: 'sara@example.com',
    })

    await page.route('**/api/specializations*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items: [{ id: 2, name: 'القلب' }],
          pageNumber: 1,
          pageSize: 100,
          totalCount: 1,
          totalPages: 1,
          hasPreviousPage: false,
          hasNextPage: false,
        }),
      }),
    )
    await page.route('**/api/clinics', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
    )
    await page.route('**/api/doctors/by-specialization/2', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          { id: 5, fullName: 'أحمد حسن', specializationName: 'القلب', consultationFee: 350 },
        ]),
      }),
    )
    await page.route('**/api/doctors/5/available-slots*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          { startTime: '2026-12-08T10:30:00', endTime: '2026-12-08T11:00:00' },
        ]),
      }),
    )
    await page.route('**/api/doctors/5/ratings', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ averageScore: 0, totalRatings: 0, ratings: [] }),
      }),
    )
    await page.route('**/api/auth/login', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ accessToken: patientJwt, refreshToken: 'ref-1' }),
      }),
    )
    await page.route('**/api/patients/me', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ id: 77, fullName: 'سارة محمود' }),
      }),
    )
    await page.route('**/api/appointments', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '123' }),
    )

    await page.goto('/doctors/5')
    await page.getByRole('button', { name: /10:30/ }).click()

    await expect(page).toHaveURL(/\/login$/)
    await page.getByLabel('البريد الإلكتروني', { exact: true }).fill('sara@example.com')
    await page.getByLabel('كلمة المرور', { exact: true }).fill('123456')
    await page.getByRole('button', { name: 'تسجيل الدخول' }).click()

    await expect(page).toHaveURL(/\/doctors\/5$/)
    await page.getByRole('button', { name: /10:30/ }).click()
    await page.getByRole('button', { name: 'تأكيد الحجز' }).click()

    await expect(page.getByText('تم حجز موعدك بنجاح برقم 123')).toBeVisible()
  })
})
