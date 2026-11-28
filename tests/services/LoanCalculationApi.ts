import { expect, Page, Response } from '@playwright/test';

export class LoanCalculationApi {
    private readonly endpoint = '**/api/loan-calc**';

    constructor(private readonly page: Page) {}

    async mockServerErrorWithoutBody(): Promise<void> {
        await this.page.route(this.endpoint, async route => {
            await route.fulfill({status: 500});
        });
    }

    async mockSuccessfulResponseWithoutBody(): Promise<void> {
        await this.page.route(this.endpoint, async route => {
            await route.fulfill({status: 200});
        });
    }

    async mockSuccessfulResponseWithInvalidKey(): Promise<void> {
        await this.page.route(this.endpoint, async route => {
            await route.fulfill({
                status: 200,
                json: {monthlyPayment: 85.61},
            });
        });
    }

    async mockRedirect(): Promise<void> {
        await this.page.route(this.endpoint, async route => {
            await route.fulfill({status: 302});
        });
    }

    async waitForCalculationResponse(amount: number, period: number): Promise<Response> {
        return this.page.waitForResponse(response => {
            const url = new URL(response.url());

            return url.pathname === '/api/loan-calc'
                && url.searchParams.get('amount') === String(amount)
                && url.searchParams.get('period') === String(period);
        });
    }

    async getMonthlyPayment(amount: number, period: number): Promise<string> {
        const response = await this.page.request.get('https://tallinn-learning.ee/api/loan-calc', {
            params: { amount, period },
        });
        expect(response.ok()).toBeTruthy();
        const result = await response.json();
        return `${result.paymentAmountMonthly} €`;

    }
}

