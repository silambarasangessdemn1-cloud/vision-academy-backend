import crypto from 'node:crypto';
import {upsertPaidRegistrationFromReceipt} from './registrationController.js';

const COURSE_FEES = {
  NEET: {longTerm: 45000, crash: 15000, registration: 2000},
  JEE: {longTerm: 48000, crash: 16000, registration: 2000},
  KCET: {longTerm: 32000, crash: 12000, registration: 2000},
};

function computeAuthoritativeFees(course, program, paymentType) {
  const feeSchedule = COURSE_FEES[course];
  if (!feeSchedule) return null;
  if (program !== 'Long-Term' && program !== 'Crash Course') return null;
  if (
    paymentType !== 'Seat Registration' &&
    paymentType !== 'Full Fee' &&
    paymentType !== 'Full Course Fee'
  ) {
    return null;
  }

  const totalCourseFee =
    program === 'Crash Course' ? feeSchedule.crash : feeSchedule.longTerm;
  const amountPayable =
    paymentType === 'Seat Registration' ? feeSchedule.registration : totalCourseFee;

  return {totalCourseFee, amountPayable};
}

function generateAdmissionId() {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const randomPart = crypto.randomInt(1000, 9999);
  return `VA-${datePart}-${randomPart}`;
}

function isCashfreeConfigured() {
  return Boolean(process.env.CASHFREE_APP_ID?.trim() && process.env.CASHFREE_SECRET_KEY?.trim());
}

// @desc    Check Cashfree Gateway availability (never exposes secrets)
// @route   GET /api/payments/config
export function getPaymentConfig(_req, res) {
  const cashfreeConfigured = isCashfreeConfigured();
  const environment = process.env.CASHFREE_ENV === 'production' ? 'production' : 'sandbox';

  res.json({
    gateway: 'cashfree',
    cashfreeConfigured,
    mode: cashfreeConfigured ? 'live' : 'sandbox',
    environment,
  });
}

// @desc    Create Cashfree order (falls back to built-in sandbox if keys not configured)
// @route   POST /api/payments/cashfree/create-order
export async function createCashfreeOrder(req, res) {
  try {
    const {studentName, parentName, parentPhone, email, course, program, paymentType} =
      req.body ?? {};
    const fees = computeAuthoritativeFees(course, program, paymentType);
    if (!fees || !studentName || !parentPhone || !email) {
      return res.status(400).json({error: 'Missing or invalid student admission details.'});
    }

    const orderId = `VA_CF_${Date.now()}_${crypto.randomInt(100, 999)}`;
    const appId = process.env.CASHFREE_APP_ID?.trim();
    const secretKey = process.env.CASHFREE_SECRET_KEY?.trim();
    const cfEnv = process.env.CASHFREE_ENV === 'production' ? 'production' : 'sandbox';
    const programSlug = program === 'Crash Course' ? 'CRASH' : 'LONGTERM';
    const planSlug = paymentType === 'Seat Registration' ? 'REG' : 'FULL';
    const productId = `VA-${course}-${programSlug}-${planSlug}`;
    const productName = `${course} ${program} Coaching (${paymentType})`;

    if (appId && secretKey) {
      const baseUrl =
        cfEnv === 'production'
          ? 'https://api.cashfree.com/pg/orders'
          : 'https://sandbox.cashfree.com/pg/orders';

      const cleanPhone = String(parentPhone).replace(/\D/g, '').slice(-10);
      const cfRes = await fetch(baseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-version': '2023-08-01',
          'x-client-id': appId,
          'x-client-secret': secretKey,
        },
        body: JSON.stringify({
          order_id: orderId,
          order_amount: fees.amountPayable,
          order_currency: 'INR',
          customer_details: {
            customer_id: `cust_${cleanPhone || Date.now()}`,
            customer_name: String(studentName),
            customer_email: String(email),
            customer_phone: cleanPhone || '8792418789',
          },
          order_note: `[${productId}] ${productName} - Parent: ${parentName || ''}`,
          order_tags: {
            product_id: productId,
            product_name: productName,
            course: String(course),
            program: String(program),
            payment_type: String(paymentType),
            student_name: String(studentName),
          },
          cart_details: {
            cart_items: [
              {
                item_id: productId,
                item_name: productName,
                item_description: `Vision Academy ${course} ${program} admission fee`,
                item_original_unit_price: fees.totalCourseFee,
                item_discounted_unit_price: fees.amountPayable,
                item_quantity: 1,
                item_currency: 'INR',
              },
            ],
          },
        }),
      });

      const data = await cfRes.json();

      if (!cfRes.ok || !data.payment_session_id) {
        return res.status(502).json({
          error:
            data.message ||
            'Failed to create Cashfree order. Please verify your Cashfree product activation and API keys.',
        });
      }

      return res.json({
        mode: 'live',
        gateway: 'cashfree',
        orderId: data.order_id || orderId,
        paymentSessionId: data.payment_session_id,
        environment: cfEnv,
        amountINR: fees.amountPayable,
        totalCourseFee: fees.totalCourseFee,
        currency: 'INR',
      });
    }

    // Built-in Sandbox Checkout Mode when Cashfree keys are not yet configured
    return res.json({
      mode: 'sandbox',
      gateway: 'cashfree',
      orderId,
      paymentSessionId: `session_va_cf_${crypto.randomBytes(8).toString('hex')}`,
      environment: 'sandbox',
      amountINR: fees.amountPayable,
      totalCourseFee: fees.totalCourseFee,
      currency: 'INR',
    });
  } catch (err) {
    console.error('Cashfree create-order error:', err);
    return res.status(500).json({error: 'Unable to initiate Cashfree payment.'});
  }
}

// @desc    Verify Cashfree order status and persist paid registration
// @route   POST /api/payments/cashfree/verify
export async function verifyCashfreeOrder(req, res) {
  try {
    const {mode, orderId, studentDetails, paymentMethod, registrationId} = req.body ?? {};
    const fees = computeAuthoritativeFees(
      studentDetails?.course,
      studentDetails?.program,
      studentDetails?.paymentType,
    );
    if (!fees || !orderId) {
      return res.status(400).json({error: 'Invalid Cashfree verification payload.'});
    }

    const appId = process.env.CASHFREE_APP_ID?.trim();
    const secretKey = process.env.CASHFREE_SECRET_KEY?.trim();
    const cfEnv = process.env.CASHFREE_ENV === 'production' ? 'production' : 'sandbox';
    const allowSandbox =
      process.env.NODE_ENV !== 'production' || process.env.CASHFREE_ALLOW_SANDBOX === 'true';

    let transactionId = `cf_pay_${crypto.randomBytes(6).toString('hex')}`;
    let paymentMode = 'sandbox';

    if (appId && secretKey) {
      paymentMode = 'live';
      const baseUrl =
        cfEnv === 'production'
          ? `https://api.cashfree.com/pg/orders/${encodeURIComponent(orderId)}`
          : `https://sandbox.cashfree.com/pg/orders/${encodeURIComponent(orderId)}`;

      const verifyRes = await fetch(baseUrl, {
        headers: {
          'x-api-version': '2023-08-01',
          'x-client-id': appId,
          'x-client-secret': secretKey,
        },
      });
      const orderData = await verifyRes.json();

      if (!verifyRes.ok) {
        return res.status(502).json({
          error:
            orderData.message ||
            'Cashfree verification request failed. Ensure Payment Gateway is activated and keys match CASHFREE_ENV.',
        });
      }

      if (orderData.order_status !== 'PAID') {
        return res.status(400).json({
          error: `Cashfree order status is ${orderData.order_status || 'incomplete'}. Payment not verified.`,
        });
      }

      if (
        orderData.order_amount !== undefined &&
        Number(orderData.order_amount) < fees.amountPayable
      ) {
        return res.status(400).json({
          error: 'Verified Cashfree amount does not match the required fee.',
        });
      }

      if (orderData.cf_order_id) {
        transactionId = String(orderData.cf_order_id);
      }
    } else if (!allowSandbox) {
      return res.status(503).json({
        error:
          'Cashfree payment gateway is not activated yet. Complete Cashfree onboarding or set CASHFREE_ALLOW_SANDBOX=true for testing.',
      });
    }

    const receipt = {
      admissionId: generateAdmissionId(),
      orderId: String(orderId),
      transactionId,
      gateway: 'cashfree',
      paymentMode,
      studentName: String(studentDetails.studentName),
      parentName: String(studentDetails.parentName),
      parentPhone: String(studentDetails.parentPhone),
      email: String(studentDetails.email),
      currentClass: String(studentDetails.currentClass),
      course: studentDetails.course,
      program: studentDetails.program,
      paymentType: studentDetails.paymentType,
      paymentMethod: paymentMethod || 'UPI',
      amountPaid: fees.amountPayable,
      totalCourseFee: fees.totalCourseFee,
      paidAt: new Date().toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
    };

    try {
      await upsertPaidRegistrationFromReceipt({registrationId, receipt});
    } catch (persistErr) {
      console.warn('Could not persist paid registration:', persistErr);
    }

    return res.json({
      verified: true,
      receipt,
    });
  } catch (err) {
    console.error('Cashfree verify error:', err);
    return res.status(500).json({error: 'Unable to verify Cashfree payment.'});
  }
}
