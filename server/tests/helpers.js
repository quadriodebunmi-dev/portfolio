process.env.NODE_ENV = 'test';
process.env.PAYSTACK_SECRET_KEY = 'sk_test_unit_secret';
process.env.JWT_SECRET = 'unit-test-jwt-secret-0123456789abcdef0123456789';
process.env.CLIENT_URL = 'http://localhost:5173';

export async function startApp() {
  const { createApp } = await import('../src/app.js');
  const app = createApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  return { base: `http://127.0.0.1:${server.address().port}/api/v1`, close: () => new Promise((r) => server.close(r)) };
}
