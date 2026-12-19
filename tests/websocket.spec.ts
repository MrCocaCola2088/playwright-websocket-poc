import { test, expect } from '@playwright/test';
import { DashboardPage } from '../pages/DashboardPage';

/**
 * @site Navigation Context
 * -----------------------------------------------
 * Application: Multi-tenant SaaS Analytics Platform
 * Entry:       /login
 * Happy path:  /login → /dashboard → live activity feed (WebSocket-powered)
 *
 * Key HTML elements & preferred selectors:
 *   - [data-testid="email-input"]              Login email field
 *   - [data-testid="password-input"]           Login password
 *   - [data-testid="submit-login"]             Login button
 *   - [data-testid="tenant-switcher"]          Tenant selector (post-login)
 *   - [data-testid="live-activity-feed"]       Real-time feed container
 *   - [data-testid="ws-status"]                WebSocket connection status
 *   - [data-testid="activity-item"]            Individual live activity row
 *   - [data-testid="refresh-feed"]             Manual refresh (fallback)
 *
 * Known dynamic / flaky regions:
 *   - Toast notifications (role="status") for new events
 *   - Loading skeletons while WS reconnects
 *   - Live counters that update every few seconds
 *   - Modal that appears on first WebSocket connection
 *
 * Agent / MCP notes:
 *   Prefer data-testid over CSS/XPath.
 *   After login, wait for [data-testid="ws-status"] to show "connected".
 *   WebSocket endpoint is typically wss://api.example.com/realtime?tenant=...
 *   Use page.routeWebSocket() to mock server messages without a real backend.
 * -----------------------------------------------
 */

test.describe('WebSocket / Real-time feed – SaaS dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.getByTestId('email-input').fill('demo@humanevolution.online');
    await page.getByTestId('password-input').fill('demo');
    await page.getByTestId('submit-login').click();
    await expect(page.getByTestId('ws-status')).toBeVisible();
  });

  test('receives and renders live activity updates', async ({ page }) => {
    // Mock the WebSocket so the test is deterministic
    await page.routeWebSocket(/\/realtime/, (ws) => {
      ws.onMessage((message) => {
        // Echo or respond to client messages if needed
      });

      // Simulate server pushing a new activity after connection
      setTimeout(() => {
        ws.send(JSON.stringify({
          type: 'activity',
          id: 'act-123',
          text: 'New order #4821 placed',
          timestamp: Date.now(),
        }));
      }, 500);
    });

    const dashboard = new DashboardPage(page);
    await dashboard.goto();

    await expect(page.getByTestId('ws-status')).toHaveText(/connected/i);
    await dashboard.waitForLiveUpdate('New order #4821 placed');

    // Assert the item has the expected structure
    const item = page.getByTestId('activity-item').filter({ hasText: 'New order #4821 placed' });
    await expect(item).toBeVisible();
  });

  test('handles reconnection gracefully', async ({ page }) => {
    await page.routeWebSocket(/\/realtime/, (ws) => {
      // Immediately close to simulate drop, then the page should reconnect
      setTimeout(() => ws.close(), 200);
    });

    const dashboard = new DashboardPage(page);
    await dashboard.goto();

    // Status should eventually recover or show reconnecting
    await expect(page.getByTestId('ws-status')).toHaveText(/connected|reconnecting/i, { timeout: 8000 });
  });
});
