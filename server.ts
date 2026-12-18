import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import * as dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import {
  optionalAuth,
  requireAdmin,
  requireAuth,
  type AuthRequest,
} from './src/middleware/auth.ts';
import {
  createContactMessage,
  createMenuItem,
  createOrderInDb,
  deleteContactMessage,
  deleteMenuItem,
  deleteTiffinScheduleRow,
  getAppSettings,
  getOrCreateUser,
  getStorageOverview,
  getUserCart,
  listMenuItems,
  listOrdersForUser,
  listTiffinSchedule,
  replaceUserCart,
  updateAppSettings,
  updateMenuItem,
  updateOrderStatus,
  updateUserProfile,
  updateUserRole,
  upsertTiffinScheduleRow,
} from './src/db/queries.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json());

// Public storefront settings & weekly tiffin schedule
app.get('/api/settings', async (_req, res) => {
  try {
    const [settings, tiffinSchedule] = await Promise.all([
      getAppSettings(),
      listTiffinSchedule(),
    ]);
    res.json({ settings, tiffinSchedule });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to load settings';
    res.status(500).json({ error: message });
  }
});

// Public food menu endpoint
app.get('/api/menu', async (req, res) => {
  try {
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const items = await listMenuItems(category, search);
    res.json({ items });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to load menu';
    res.status(500).json({ error: message });
  }
});

// Auth sync & profile retrieval
app.post('/api/auth/sync', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const email = req.user!.email ?? '';
    const fullName =
      typeof req.body?.fullName === 'string'
        ? req.body.fullName
        : typeof req.user!.name === 'string'
          ? req.user!.name
          : '';
    const user = await getOrCreateUser(uid, email, fullName);
    res.json({ user });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to sync user';
    res.status(500).json({ error: message });
  }
});

app.patch('/api/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const email = req.user!.email ?? '';
    await getOrCreateUser(uid, email);

    const fullName = String(req.body?.fullName ?? '').trim();
    const phone = String(req.body?.phone ?? '').trim();
    const address = String(req.body?.address ?? '').trim();
    const city = String(req.body?.city ?? '').trim();
    const postalCode = String(req.body?.postalCode ?? '').trim();

    const user = await updateUserProfile(uid, {
      fullName,
      phone,
      address,
      city,
      postalCode,
    });
    res.json({ user });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update profile';
    res.status(500).json({ error: message });
  }
});

// Cart persistence for authenticated users
app.get('/api/cart', requireAuth, async (req: AuthRequest, res) => {
  try {
    const items = await getUserCart(req.user!.uid);
    res.json({ items });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to load cart';
    res.status(500).json({ error: message });
  }
});

app.put('/api/cart', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    const items = await replaceUserCart(req.user!.uid, rawItems);
    res.json({ items });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to save cart';
    res.status(500).json({ error: message });
  }
});

// Place order (supports authenticated users and guests)
app.post('/api/orders', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const customerName = String(req.body?.customerName ?? '').trim();
    const customerEmail = String(req.body?.customerEmail ?? '').trim();
    const customerPhone = String(req.body?.customerPhone ?? '').trim();
    const deliveryAddress = String(req.body?.deliveryAddress ?? '').trim();
    const city = String(req.body?.city ?? '').trim();
    const postalCode = String(req.body?.postalCode ?? '').trim();
    const deliveryNotes = String(req.body?.deliveryNotes ?? '').trim();
    const paymentMethod = String(req.body?.paymentMethod ?? 'GPay').trim();
    const upiTransactionId = String(req.body?.upiTransactionId ?? '').trim().slice(0, 80);
    const items = Array.isArray(req.body?.items) ? req.body.items : [];

    if (!customerName || !customerEmail || !customerPhone || !deliveryAddress || !city || !postalCode) {
      res.status(400).json({ error: 'Please fill in all required customer and delivery fields.' });
      return;
    }

    if (items.length === 0) {
      res.status(400).json({ error: 'Your cart is empty.' });
      return;
    }

    const allowedPayments = ['GPay', 'PhonePe', 'Cash on Delivery', 'Digital Wallet', 'Card'];
    const safePayment = allowedPayments.includes(paymentMethod) ? paymentMethod : 'GPay';

    const order = await createOrderInDb({
      userUid: req.user?.uid,
      userEmail: req.user?.email,
      customerName,
      customerEmail,
      customerPhone,
      deliveryAddress,
      city,
      postalCode,
      deliveryNotes,
      paymentMethod: safePayment,
      upiTransactionId,
      items,
    });

    res.status(201).json({ order });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to place order';
    res.status(500).json({ error: message });
  }
});

// Authenticated user's order history
app.get('/api/orders', requireAuth, async (req: AuthRequest, res) => {
  try {
    const orders = await listOrdersForUser(req.user!.uid);
    res.json({ orders });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to load orders';
    res.status(500).json({ error: message });
  }
});

// Public contact inquiry endpoint
app.post('/api/contact', async (req, res) => {
  try {
    const name = String(req.body?.name ?? '').trim();
    const email = String(req.body?.email ?? '').trim();
    const phone = String(req.body?.phone ?? '').trim();
    const subject = String(req.body?.subject ?? '').trim();
    const messageText = String(req.body?.message ?? '').trim();

    if (!name || !email || !subject || !messageText) {
      res.status(400).json({ error: 'Name, email, subject, and message are required.' });
      return;
    }

    const saved = await createContactMessage({
      name,
      email,
      phone,
      subject,
      message: messageText,
    });

    res.status(201).json({ contact: saved });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to submit contact form';
    res.status(500).json({ error: message });
  }
});

// ---------------- STORAGE & ADMIN MANAGEMENT ROUTES ----------------

app.get('/api/storage/overview', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const overview = await getStorageOverview();
    res.json(overview);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to load storage overview';
    res.status(500).json({ error: message });
  }
});

app.patch('/api/storage/settings', requireAuth, requireAdmin, async (req, res) => {
  try {
    const storeName = String(req.body?.storeName ?? '').trim();
    const heroKicker = String(req.body?.heroKicker ?? '').trim();
    const heroTitle = String(req.body?.heroTitle ?? '').trim();
    const heroSubtitle = String(req.body?.heroSubtitle ?? '').trim();
    const contactEmail = String(req.body?.contactEmail ?? '').trim();
    const deliveryPhone1 = String(req.body?.deliveryPhone1 ?? '').trim();
    const deliveryPhone2 = String(req.body?.deliveryPhone2 ?? '').trim();
    const paymentPhone = String(req.body?.paymentPhone ?? '8859372767').trim() || '8859372767';
    const rawUpiId = String(req.body?.upiId ?? '').trim();
    const upiId = rawUpiId && /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+$/.test(rawUpiId) ? rawUpiId : '';
    const freeThreshold = Number(req.body?.freeDeliveryThresholdPaise ?? 49900);
    const deliveryFee = Number(req.body?.deliveryFeePaise ?? 4900);
    const taxRate = Number(req.body?.taxRatePercent ?? 5);

    if (!storeName || !heroTitle || !contactEmail || !deliveryPhone1) {
      res.status(400).json({ error: 'Store name, hero title, email, and primary phone are required.' });
      return;
    }

    if (rawUpiId && !upiId) {
      res.status(400).json({ error: 'Invalid UPI ID format. Example: 8859372767@ybl or name@okaxis.' });
      return;
    }

    if (
      !Number.isFinite(freeThreshold) ||
      freeThreshold < 0 ||
      !Number.isFinite(deliveryFee) ||
      deliveryFee < 0 ||
      !Number.isFinite(taxRate) ||
      taxRate < 0 ||
      taxRate > 30
    ) {
      res.status(400).json({ error: 'Invalid delivery threshold, fee, or GST percentage.' });
      return;
    }

    const updated = await updateAppSettings({
      storeName,
      heroKicker,
      heroTitle,
      heroSubtitle,
      contactEmail,
      deliveryPhone1,
      deliveryPhone2,
      paymentPhone,
      upiId,
      freeDeliveryThresholdPaise: Math.round(freeThreshold),
      deliveryFeePaise: Math.round(deliveryFee),
      taxRatePercent: Math.round(taxRate),
    });

    res.json({ settings: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update settings';
    res.status(500).json({ error: message });
  }
});

app.post('/api/storage/menu', requireAuth, requireAdmin, async (req, res) => {
  try {
    const name = String(req.body?.name ?? '').trim();
    const category = String(req.body?.category ?? 'Pizza').trim();
    const description = String(req.body?.description ?? '').trim();
    const dietaryTag = String(req.body?.dietaryTag ?? 'Pure Veg').trim();
    const imageKey = String(req.body?.imageKey ?? 'pizza').trim();
    const prepMinutes = Math.max(1, Math.round(Number(req.body?.prepMinutes ?? 20)));
    const isFeatured = Boolean(req.body?.isFeatured);
    const isPopular = Boolean(req.body?.isPopular);

    const allowedCategories = ['Pizza', 'Burger', 'Tiffin'];
    if (!allowedCategories.includes(category)) {
      res.status(400).json({ error: 'Category must be Pizza, Burger, or Tiffin.' });
      return;
    }

    if (!name || !description) {
      res.status(400).json({ error: 'Dish name and description are required.' });
      return;
    }

    const priceCents = Math.max(100, Math.round(Number(req.body?.priceCents ?? 0)));
    const priceSmallPaise =
      req.body?.priceSmallPaise != null && req.body?.priceSmallPaise !== ''
        ? Math.max(100, Math.round(Number(req.body.priceSmallPaise)))
        : null;
    const priceMediumPaise =
      req.body?.priceMediumPaise != null && req.body?.priceMediumPaise !== ''
        ? Math.max(100, Math.round(Number(req.body.priceMediumPaise)))
        : null;
    const priceLargePaise =
      req.body?.priceLargePaise != null && req.body?.priceLargePaise !== ''
        ? Math.max(100, Math.round(Number(req.body.priceLargePaise)))
        : null;

    const baseSlug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const slug = `${baseSlug || 'item'}-${Date.now().toString(36)}`;

    const created = await createMenuItem({
      slug,
      name,
      category,
      description,
      priceCents: priceSmallPaise ?? priceCents,
      priceSmallPaise,
      priceMediumPaise,
      priceLargePaise,
      prepMinutes,
      isFeatured,
      isPopular,
      dietaryTag,
      imageKey,
    });

    res.status(201).json({ item: created });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to create menu item';
    res.status(500).json({ error: message });
  }
});

app.patch('/api/storage/menu/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid item ID.' });
      return;
    }

    const name = String(req.body?.name ?? '').trim();
    const category = String(req.body?.category ?? 'Pizza').trim();
    const description = String(req.body?.description ?? '').trim();
    const dietaryTag = String(req.body?.dietaryTag ?? '').trim();
    const imageKey = String(req.body?.imageKey ?? 'pizza').trim();
    const prepMinutes = Math.max(1, Math.round(Number(req.body?.prepMinutes ?? 20)));
    const isFeatured = Boolean(req.body?.isFeatured);
    const isPopular = Boolean(req.body?.isPopular);

    const allowedCategories = ['Pizza', 'Burger', 'Tiffin'];
    if (!allowedCategories.includes(category)) {
      res.status(400).json({ error: 'Category must be Pizza, Burger, or Tiffin.' });
      return;
    }

    if (!name || !description) {
      res.status(400).json({ error: 'Dish name and description are required.' });
      return;
    }

    const priceCents = Math.max(100, Math.round(Number(req.body?.priceCents ?? 0)));
    const priceSmallPaise =
      req.body?.priceSmallPaise != null && req.body?.priceSmallPaise !== ''
        ? Math.max(100, Math.round(Number(req.body.priceSmallPaise)))
        : null;
    const priceMediumPaise =
      req.body?.priceMediumPaise != null && req.body?.priceMediumPaise !== ''
        ? Math.max(100, Math.round(Number(req.body.priceMediumPaise)))
        : null;
    const priceLargePaise =
      req.body?.priceLargePaise != null && req.body?.priceLargePaise !== ''
        ? Math.max(100, Math.round(Number(req.body.priceLargePaise)))
        : null;

    const updated = await updateMenuItem(id, {
      name,
      category,
      description,
      priceCents: priceSmallPaise ?? priceCents,
      priceSmallPaise,
      priceMediumPaise,
      priceLargePaise,
      prepMinutes,
      isFeatured,
      isPopular,
      dietaryTag,
      imageKey,
    });

    if (!updated) {
      res.status(404).json({ error: 'Menu item not found.' });
      return;
    }

    res.json({ item: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update menu item';
    res.status(500).json({ error: message });
  }
});

app.delete('/api/storage/menu/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid item ID.' });
      return;
    }
    await deleteMenuItem(id);
    res.json({ ok: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete menu item';
    res.status(500).json({ error: message });
  }
});

app.post('/api/storage/tiffin-schedule', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = req.body?.id ? Number(req.body.id) : undefined;
    const day = String(req.body?.day ?? '').trim();
    const lunch = String(req.body?.lunch ?? '').trim();
    const dinner = String(req.body?.dinner ?? '').trim();
    const sortOrder = Math.round(Number(req.body?.sortOrder ?? 10));

    if (!day || !lunch || !dinner) {
      res.status(400).json({ error: 'Day, lunch, and dinner descriptions are required.' });
      return;
    }

    const row = await upsertTiffinScheduleRow({ id, day, lunch, dinner, sortOrder });
    res.json({ scheduleRow: row });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to save schedule';
    res.status(500).json({ error: message });
  }
});

app.delete('/api/storage/tiffin-schedule/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid schedule ID.' });
      return;
    }
    await deleteTiffinScheduleRow(id);
    res.json({ ok: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to remove schedule row';
    res.status(500).json({ error: message });
  }
});

app.patch('/api/storage/orders/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const status = String(req.body?.status ?? '').trim();
    const allowedStatuses = [
      'Confirmed — Kitchen Preparing',
      'Out for Delivery',
      'Delivered',
      'Cancelled',
    ];
    if (!Number.isInteger(id) || id <= 0 || !allowedStatuses.includes(status)) {
      res.status(400).json({ error: 'Invalid order ID or status.' });
      return;
    }
    const order = await updateOrderStatus(id, status);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    res.json({ order });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update order status';
    res.status(500).json({ error: message });
  }
});

app.delete('/api/storage/contacts/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid contact ID.' });
      return;
    }
    await deleteContactMessage(id);
    res.json({ ok: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete contact message';
    res.status(500).json({ error: message });
  }
});

app.patch('/api/storage/users/:id/role', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const role = req.body?.role === 'admin' ? 'admin' : 'customer';
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid user ID.' });
      return;
    }
    const user = await updateUserRole(id, role);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ user });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update user role';
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Swad Ghar Ka server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
