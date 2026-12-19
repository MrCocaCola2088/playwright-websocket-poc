import { Page, Locator, expect } from '@playwright/test';

export class DashboardPage {
  readonly page: Page;
  readonly liveFeed: Locator;
  readonly statusIndicator: Locator;
  readonly refreshButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.liveFeed = page.getByTestId('live-activity-feed');
    this.statusIndicator = page.getByTestId('ws-status');
    this.refreshButton = page.getByTestId('refresh-feed');
  }

  async goto() {
    await this.page.goto('/dashboard');
    await expect(this.statusIndicator).toBeVisible();
  }

  async waitForLiveUpdate(text: string) {
    await expect(this.liveFeed.getByText(text)).toBeVisible({ timeout: 10000 });
  }
}
