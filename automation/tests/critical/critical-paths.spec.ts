import { test, expect } from '../../fixtures/test.fixture';
import { TestDataGenerator } from '../../utils/test-data-generator';
import { CartApi } from '../../api/cart.api';
import { OrderApi } from '../../api/order.api';

test.describe('Critical Business Paths Suite - Revenue & Order Fulfillment', () => {

  test('CRITICAL-01: Full End-to-End Configured Computer Checkout with Expedited Shipping @critical @e2e', async ({
    productDetailsPage,
    cartPage,
    checkoutPage,
    page
  }) => {
    // 1. Navigate to configurable product
    await productDetailsPage.openBuildComputer();
    await productDetailsPage.selectProcessor('2');
    await productDetailsPage.selectRam('4');
    await productDetailsPage.setQuantity(2);
    await productDetailsPage.addToCart();
    await productDetailsPage.waitForNotification();

    // 2. Open cart and verify line items
    await cartPage.open();
    const count = await cartPage.getLineItemCount();
    expect(count).toBe(1);
    await expect(cartPage.cartRows.first().locator('.qty-input')).toHaveValue('2');

    // 3. Initiate checkout
    await cartPage.proceedToCheckout(true);

    // 4. Fill custom billing address
    const syntheticAddress = TestDataGenerator.generateAddress();
    await checkoutPage.fillBillingAddress(syntheticAddress);

    // 5. Select shipping destination & Expedited method
    await checkoutPage.selectShippingAddress();
    await checkoutPage.selectShippingMethod('NextDayAir');

    // 6. Select Payment & Confirm
    await checkoutPage.selectPaymentMethod('Check');
    await checkoutPage.confirmPaymentInfo();
    await checkoutPage.confirmOrder();

    // 7. Verify order completion
    await expect(page).toHaveURL(/.*checkout\/completed\/.*/);
    const orderNum = await checkoutPage.getConfirmedOrderNumber();
    expect(orderNum).toMatch(/^Order number: \d+$/);
    const orderId = Number(orderNum.match(/\d+$/)?.[0]);
    const orderResponse = await page.request.get(`/api/orders/${orderId}`);
    expect(orderResponse.status()).toBe(200);
    expect(await orderResponse.json()).toMatchObject({ id: orderId, status: 'Pending', shippingMethod: 'NextDayAir', shipping: 40, total: 2632, items: [{ productId: 1, quantity: 2, unitPrice: 1200 }] });

    // 8. Verify active shopping cart is emptied
    await cartPage.open();
    await expect(cartPage.emptyCartMessage).toBeVisible();
  });

  test('CRITICAL-02: Registered Customer Checkout with Order History Audit @critical @customer', async ({
    loginPage,
    homePage,
    cartPage,
    checkoutPage,
    orderHistoryPage,
    page
  }) => {
    // 1. Authenticate registered customer
    await loginPage.open();
    await loginPage.login('customer@nopqa.local', 'TestPassword123!');
    await expect(homePage.header.myAccountLink).toBeVisible();

    // 2. Add product from home page card
    await homePage.open();
    await homePage.addProductToCart(1);
    await homePage.waitForNotification();

    // 3. Checkout
    await cartPage.open();
    await cartPage.proceedToCheckout(true);
    await checkoutPage.completeFullCheckout();
    await expect(page).toHaveURL(/.*checkout\/completed\/.*/);

    // 4. Navigate to Order History and audit the exact newly placed order.
    const confirmation = await checkoutPage.getConfirmedOrderNumber();
    const orderId = Number(confirmation.match(/\d+$/)?.[0]);
    expect(orderId).toBeGreaterThan(1042);
    await orderHistoryPage.open();
    const newOrder = orderHistoryPage.orderItems.filter({ has: page.getByText(`Order Number: ${orderId}`, { exact: true }) });
    await expect(newOrder).toHaveCount(1);
    await expect(newOrder.locator('.order-status')).toHaveText('Pending');
  });

  test('CRITICAL-03: Admin Backoffice Order Verification & Status Progression @critical @admin', async ({
    adminLoginPage,
    adminOrdersPage,
    page,
    request
  }) => {
    const cart = new CartApi(request);
    const orders = new OrderApi(request);
    expect((await cart.addItem(1, 1)).status()).toBe(201);
    const created = await orders.createOrder();
    expect(created.status()).toBe(201);
    const order = await created.json();
    expect(order.status).toBe('Pending');
    expect(order.id).toBeGreaterThan(1042);
    await adminLoginPage.open();
    await adminLoginPage.login('admin@nopqa.local', 'AdminPassword123!');

    await adminOrdersPage.open();
    const row = adminOrdersPage.orderRows.filter({ has: page.getByRole('cell', { name: String(order.id), exact: true }) });
    await expect(row).toHaveCount(1);
    await expect(row.locator('.badge')).toHaveText('Pending');
    page.on('dialog', async dialog => {
      if (dialog.type() === 'prompt') await dialog.accept('Processing');
      else await dialog.accept();
    });
    const statusResponse = page.waitForResponse(response => response.url().endsWith(`/api/admin/orders/${order.id}/status`) && response.request().method() === 'PATCH');
    await row.getByRole('button', { name: 'Change Status' }).click();
    expect((await statusResponse).status()).toBe(200);
    await expect(row.locator('.badge')).toHaveText('Processing');
    const persisted = await orders.getOrderById(order.id);
    expect(persisted.status()).toBe(200);
    expect(await persisted.json()).toMatchObject({ id: order.id, status: 'Processing' });
  });

});
