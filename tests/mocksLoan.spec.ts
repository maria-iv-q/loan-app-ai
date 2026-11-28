import {expect, test} from "@playwright/test";
import {SmallLoanPage} from "../pom/pages/SmallLoanPage";
import {LoanCalculationApi} from "./services/LoanCalculationApi";

test.describe('Mocked loan-calc tests', () => {
    test('TL-21-1-1: check 400 error (set incorrect amount)', async ({page}) => {
    const smallLoanPage = new SmallLoanPage(page);
    await smallLoanPage.open();

    await page.route('**/api/loan-calc**', async route => {
        console.log ('CATCHED');
        await route.continue(); //continue доставляет запрос до бека, и затем при возвращении он уже не перехватывает этот ответ, мы его сразу доставляем на фронт
        })                      //Continue односторонний. Fetch продолжает запрос до бекэнда, но ответ от бекэнда тоже перехватывается. Fetch двусторонний
    await smallLoanPage.loanCalculator.setLoanAmount(499);
    await smallLoanPage.loanCalculator.expectError();
    })

    test('TL-21-1-2: check 400 error (set correct amount, but return error 400 every time the request is intercepted)', async ({page}, testInfo) => {
        const smallLoanPage = new SmallLoanPage(page);
        await smallLoanPage.open();

        await page.route('**/api/loan-calc**', async route => {
            await route.fulfill({ //тут мы вообще ничего не будем отправлять на сервер, будем возвращать 400 ошибку при каждом перехвате запроса.
            status: 400
           })
        })
        await smallLoanPage.loanCalculator.amountSlider.fill(1000);
        await smallLoanPage.loanCalculator.expectError();
    })

    test('TL-21-2: wait loancalc request', async ({page}, testInfo) => {
        const smallLoanPage = new SmallLoanPage(page);
        await smallLoanPage.open();

        const loanCalcReqWaiter = page.waitForResponse('**/api/loan-calc**')
        await smallLoanPage.loanCalculator.amountSlider.fill(1000);
        await loanCalcReqWaiter;
        await smallLoanPage.loanCalculator.expectNoError();
    })

    test('TL-21-3: display calculator error when loan-calc responds with 500 and no body', async ({page}) => {
        const smallLoanPage = new SmallLoanPage(page);
        const loanCalculationApi = new LoanCalculationApi(page);
        await smallLoanPage.open();

        await loanCalculationApi.mockServerErrorWithoutBody();
        const loanCalcResponse = loanCalculationApi.waitForCalculationResponse(1000, 12);
        await smallLoanPage.loanCalculator.setLoanAmount(1000);

        await expect((await loanCalcResponse).status()).toBe(500);
        await smallLoanPage.loanCalculator.expectError();
    })

    test('TL-21-4: display calculator error when loan-calc responds with 302', async ({page}) => {
        const smallLoanPage = new SmallLoanPage(page);
        const loanCalculationApi = new LoanCalculationApi(page);
        await smallLoanPage.open();

        await loanCalculationApi.mockRedirect();
        const loanCalcResponse = loanCalculationApi.waitForCalculationResponse(1000, 12);
        await smallLoanPage.loanCalculator.setLoanAmount(1000);

        await expect((await loanCalcResponse).status()).toBe(302);
        await smallLoanPage.loanCalculator.expectError();
    })

    test('TL-21-5: display undefined monthly payment when loan-calc responds with 200 and no body', async ({page}) => {
        const smallLoanPage = new SmallLoanPage(page);
        const loanCalculationApi = new LoanCalculationApi(page);
        await smallLoanPage.open();

        await loanCalculationApi.mockSuccessfulResponseWithoutBody();
        const loanCalcResponse = loanCalculationApi.waitForCalculationResponse(1000, 12);
        await smallLoanPage.loanCalculator.setLoanAmount(1000);

        await expect((await loanCalcResponse).status()).toBe(200);
        await expect(smallLoanPage.loanCalculator.monthlyPayment).toHaveText('undefined €');
    })

    test('TL-21-6: display undefined monthly payment when loan-calc responds with 200 and invalid key', async ({page}) => {
        const smallLoanPage = new SmallLoanPage(page);
        const loanCalculationApi = new LoanCalculationApi(page);
        await smallLoanPage.open();

        await loanCalculationApi.mockSuccessfulResponseWithInvalidKey();
        const loanCalcResponse = loanCalculationApi.waitForCalculationResponse(1000, 12);
        await smallLoanPage.loanCalculator.setLoanAmount(1000);

        await expect((await loanCalcResponse).status()).toBe(200);
        await expect(smallLoanPage.loanCalculator.monthlyPayment).toHaveText('undefined €');
    })
});
