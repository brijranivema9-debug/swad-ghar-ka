import { and, desc, eq, inArray } from 'drizzle-orm';
import { db } from './index.ts';
import {
  appSettings,
  cartItems,
  contactMessages,
  menuItems,
  orderItems,
  orders,
  tiffinSchedule,
  users,
} from './schema.ts';
import {
  CONTACT_EMAIL,
  DELIVERY_FEE_PAISE,
  DELIVERY_PHONES,
  FREE_DELIVERY_THRESHOLD_PAISE,
  INITIAL_MENU_ITEMS,
  WEEKLY_TIFFIN_SCHEDULE,
} from '../data/menuCatalog.ts';

const OWNER_EMAIL = 'brijranivema9@gmail.com';

export const DEFAULT_APP_SETTINGS = {
  key: 'default',
  storeName: 'Swad Ghar Ka',
  heroKicker: 'Swad Ghar Ka · Pure Veg Foods',
  heroTitle: 'Delicious Food, Delivered Fresh!',
  heroSubtitle:
    'Order fresh Pizzas starting at ₹90, Cheese Veg Burgers at ₹70, or subscribe to hygienic homemade Tiffin Plans starting at ₹75.',
  contactEmail: CONTACT_EMAIL,
  deliveryPhone1: DELIVERY_PHONES[0],
  deliveryPhone2: DELIVERY_PHONES[1],
  paymentPhone: '8859372767',
  upiId: '',
  freeDeliveryThresholdPaise: FREE_DELIVERY_THRESHOLD_PAISE,
  deliveryFeePaise: DELIVERY_FEE_PAISE,
  taxRatePercent: 5,
};

export async function ensureMenuSeeded() {
  try {
    const existing = await db
      .select({ slug: menuItems.slug })
      .from(menuItems);

    // Seed once when empty (or migrate legacy non-Swad catalog if margherita isn't present yet)
    if (existing.length === 0) {
      await db.insert(menuItems).values(INITIAL_MENU_ITEMS).onConflictDoNothing();
    }
  } catch (error) {
    console.error('Failed to seed menu items:', error);
    throw new Error('Unable to initialize menu catalog.', { cause: error });
  }
}

export async function getAppSettings() {
  try {
    const [existing] = await db
      .select()
      .from(appSettings)
      .where(eq(appSettings.key, 'default'));

    if (existing) {
      return existing;
    }

    const [inserted] = await db
      .insert(appSettings)
      .values(DEFAULT_APP_SETTINGS)
      .onConflictDoNothing()
      .returning();

    if (inserted) return inserted;

    const [retried] = await db
      .select()
      .from(appSettings)
      .where(eq(appSettings.key, 'default'));
    return retried ?? DEFAULT_APP_SETTINGS;
  } catch (error) {
    console.error('Failed to load app settings:', error);
    throw new Error('Failed to load store settings.', { cause: error });
  }
}

export async function updateAppSettings(input: {
  storeName: string;
  heroKicker: string;
  heroTitle: string;
  heroSubtitle: string;
  contactEmail: string;
  deliveryPhone1: string;
  deliveryPhone2: string;
  paymentPhone: string;
  upiId: string;
  freeDeliveryThresholdPaise: number;
  deliveryFeePaise: number;
  taxRatePercent: number;
}) {
  try {
    await getAppSettings();
    const [updated] = await db
      .update(appSettings)
      .set({
        storeName: input.storeName,
        heroKicker: input.heroKicker,
        heroTitle: input.heroTitle,
        heroSubtitle: input.heroSubtitle,
        contactEmail: input.contactEmail,
        deliveryPhone1: input.deliveryPhone1,
        deliveryPhone2: input.deliveryPhone2,
        paymentPhone: input.paymentPhone,
        upiId: input.upiId,
        freeDeliveryThresholdPaise: input.freeDeliveryThresholdPaise,
        deliveryFeePaise: input.deliveryFeePaise,
        taxRatePercent: input.taxRatePercent,
        updatedAt: new Date(),
      })
      .where(eq(appSettings.key, 'default'))
      .returning();
    return updated;
  } catch (error) {
    console.error('Failed to update app settings:', error);
    throw new Error('Failed to save store settings.', { cause: error });
  }
}

export async function listTiffinSchedule() {
  try {
    const existing = await db
      .select()
      .from(tiffinSchedule)
      .orderBy(tiffinSchedule.sortOrder, tiffinSchedule.id);

    if (existing.length > 0) {
      return existing;
    }

    await db
      .insert(tiffinSchedule)
      .values(
        WEEKLY_TIFFIN_SCHEDULE.map((row, idx) => ({
          day: row.day,
          lunch: row.lunch,
          dinner: row.dinner,
          sortOrder: idx + 1,
        })),
      )
      .onConflictDoNothing();

    return await db
      .select()
      .from(tiffinSchedule)
      .orderBy(tiffinSchedule.sortOrder, tiffinSchedule.id);
  } catch (error) {
    console.error('Failed to fetch tiffin schedule:', error);
    throw new Error('Failed to load tiffin schedule.', { cause: error });
  }
}

export async function upsertTiffinScheduleRow(input: {
  id?: number;
  day: string;
  lunch: string;
  dinner: string;
  sortOrder: number;
}) {
  try {
    if (input.id) {
      const [updated] = await db
        .update(tiffinSchedule)
        .set({
          day: input.day,
          lunch: input.lunch,
          dinner: input.dinner,
          sortOrder: input.sortOrder,
        })
        .where(eq(tiffinSchedule.id, input.id))
        .returning();
      return updated;
    }

    const [inserted] = await db
      .insert(tiffinSchedule)
      .values({
        day: input.day,
        lunch: input.lunch,
        dinner: input.dinner,
        sortOrder: input.sortOrder,
      })
      .onConflictDoUpdate({
        target: tiffinSchedule.day,
        set: {
          lunch: input.lunch,
          dinner: input.dinner,
          sortOrder: input.sortOrder,
        },
      })
      .returning();
    return inserted;
  } catch (error) {
    console.error('Failed to save tiffin schedule row:', error);
    throw new Error('Failed to save tiffin schedule.', { cause: error });
  }
}

export async function deleteTiffinScheduleRow(id: number) {
  try {
    await db.delete(tiffinSchedule).where(eq(tiffinSchedule.id, id));
  } catch (error) {
    console.error('Failed to delete tiffin schedule row:', error);
    throw new Error('Failed to remove tiffin schedule item.', { cause: error });
  }
}

export async function listMenuItems(category?: string, search?: string) {
  try {
    await ensureMenuSeeded();
    const rows = await db.select().from(menuItems).orderBy(menuItems.id);

    return rows.filter((item) => {
      const matchesCategory =
        !category || category === 'All' || item.category.toLowerCase() === category.toLowerCase();
      const q = search?.trim().toLowerCase() ?? '';
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  } catch (error) {
    console.error('Database menu query failed:', error);
    throw new Error('Failed to load food menu. Please try again later.', { cause: error });
  }
}

export async function createMenuItem(input: {
  slug: string;
  name: string;
  category: string;
  description: string;
  priceCents: number;
  priceSmallPaise: number | null;
  priceMediumPaise: number | null;
  priceLargePaise: number | null;
  prepMinutes: number;
  isFeatured: boolean;
  isPopular: boolean;
  dietaryTag: string;
  imageKey: string;
}) {
  try {
    const [created] = await db
      .insert(menuItems)
      .values({
        slug: input.slug,
        name: input.name,
        category: input.category,
        description: input.description,
        priceCents: input.priceCents,
        priceSmallPaise: input.priceSmallPaise,
        priceMediumPaise: input.priceMediumPaise,
        priceLargePaise: input.priceLargePaise,
        rating: '4.9',
        reviewCount: 1,
        prepMinutes: input.prepMinutes,
        isFeatured: input.isFeatured,
        isPopular: input.isPopular,
        dietaryTag: input.dietaryTag,
        imageKey: input.imageKey,
      })
      .returning();
    return created;
  } catch (error) {
    console.error('Failed to create menu item:', error);
    throw new Error('Failed to add item. Ensure the item name is unique.', { cause: error });
  }
}

export async function updateMenuItem(
  id: number,
  input: {
    name: string;
    category: string;
    description: string;
    priceCents: number;
    priceSmallPaise: number | null;
    priceMediumPaise: number | null;
    priceLargePaise: number | null;
    prepMinutes: number;
    isFeatured: boolean;
    isPopular: boolean;
    dietaryTag: string;
    imageKey: string;
  },
) {
  try {
    const [updated] = await db
      .update(menuItems)
      .set({
        name: input.name,
        category: input.category,
        description: input.description,
        priceCents: input.priceCents,
        priceSmallPaise: input.priceSmallPaise,
        priceMediumPaise: input.priceMediumPaise,
        priceLargePaise: input.priceLargePaise,
        prepMinutes: input.prepMinutes,
        isFeatured: input.isFeatured,
        isPopular: input.isPopular,
        dietaryTag: input.dietaryTag,
        imageKey: input.imageKey,
      })
      .where(eq(menuItems.id, id))
      .returning();
    return updated;
  } catch (error) {
    console.error('Failed to update menu item:', error);
    throw new Error('Failed to update menu item.', { cause: error });
  }
}

export async function deleteMenuItem(id: number) {
  try {
    await db.delete(menuItems).where(eq(menuItems.id, id));
  } catch (error) {
    console.error('Failed to delete menu item:', error);
    throw new Error('Failed to delete menu item.', { cause: error });
  }
}

export async function getOrCreateUser(
  uid: string,
  email: string,
  fullName?: string,
) {
  try {
    const trimmedName = fullName?.trim() || '';
    const isOwner = email.toLowerCase() === OWNER_EMAIL;

    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        role: isOwner ? 'admin' : 'customer',
        fullName: trimmedName,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          ...(trimmedName ? { fullName: trimmedName } : {}),
          ...(isOwner ? { role: 'admin' } : {}),
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Failed to sync user account. Please try again later.', { cause: error });
  }
}

export async function updateUserProfile(
  uid: string,
  profile: {
    fullName: string;
    phone: string;
    address: string;
    city: string;
    postalCode: string;
  },
) {
  try {
    const result = await db
      .update(users)
      .set({
        fullName: profile.fullName,
        phone: profile.phone,
        address: profile.address,
        city: profile.city,
        postalCode: profile.postalCode,
      })
      .where(eq(users.uid, uid))
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database user profile update failed:', error);
    throw new Error('Failed to update profile.', { cause: error });
  }
}

export async function getUserCart(uid: string) {
  try {
    const rows = await db
      .select({
        slug: cartItems.menuItemSlug,
        quantity: cartItems.quantity,
      })
      .from(cartItems)
      .where(eq(cartItems.userUid, uid));
    return rows;
  } catch (error) {
    console.error('Database cart fetch failed:', error);
    throw new Error('Failed to load saved cart.', { cause: error });
  }
}

export async function replaceUserCart(
  uid: string,
  items: Array<{ slug: string; quantity: number }>,
) {
  try {
    const sanitized = items
      .filter((item) => item.slug && Number.isInteger(item.quantity) && item.quantity > 0)
      .slice(0, 50);

    await db.transaction(async (tx) => {
      await tx.delete(cartItems).where(eq(cartItems.userUid, uid));
      if (sanitized.length > 0) {
        await tx.insert(cartItems).values(
          sanitized.map((item) => ({
            userUid: uid,
            menuItemSlug: item.slug,
            quantity: item.quantity,
          })),
        );
      }
    });
    return sanitized;
  } catch (error) {
    console.error('Database cart sync failed:', error);
    throw new Error('Failed to save cart.', { cause: error });
  }
}

export interface CreateOrderInput {
  userUid?: string;
  userEmail?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress: string;
  city: string;
  postalCode: string;
  deliveryNotes?: string;
  paymentMethod: string;
  upiTransactionId?: string;
  items: Array<{ slug: string; quantity: number }>;
}

export async function createOrderInDb(input: CreateOrderInput) {
  try {
    await ensureMenuSeeded();
    const settings = await getAppSettings();

    const parsedRequests = input.items.map((item) => {
      const [baseSlug, sizeLabel] = String(item.slug).split('::');
      return {
        rawSlug: item.slug,
        baseSlug,
        sizeLabel: sizeLabel || '',
        quantity: item.quantity,
      };
    });

    const baseSlugs = Array.from(new Set(parsedRequests.map((r) => r.baseSlug)));
    if (baseSlugs.length === 0) {
      throw new Error('Cannot place an empty order.');
    }

    const catalogRows = await db
      .select()
      .from(menuItems)
      .where(inArray(menuItems.slug, baseSlugs));

    const catalogMap = new Map(catalogRows.map((row) => [row.slug, row]));

    let subtotalCents = 0;
    const resolvedItems: Array<{
      menuItemSlug: string;
      itemName: string;
      unitPriceCents: number;
      quantity: number;
    }> = [];

    for (const reqItem of parsedRequests) {
      const catalogItem = catalogMap.get(reqItem.baseSlug);
      if (!catalogItem || reqItem.quantity <= 0 || !Number.isInteger(reqItem.quantity)) {
        throw new Error('One or more ordered items are unavailable.');
      }

      let unitPrice = catalogItem.priceCents;
      let displayName = catalogItem.name;

      if (reqItem.sizeLabel === 'Small' && catalogItem.priceSmallPaise != null) {
        unitPrice = catalogItem.priceSmallPaise;
        displayName = `${catalogItem.name} (Small)`;
      } else if (reqItem.sizeLabel === 'Medium' && catalogItem.priceMediumPaise != null) {
        unitPrice = catalogItem.priceMediumPaise;
        displayName = `${catalogItem.name} (Medium)`;
      } else if (reqItem.sizeLabel === 'Large' && catalogItem.priceLargePaise != null) {
        unitPrice = catalogItem.priceLargePaise;
        displayName = `${catalogItem.name} (Large)`;
      }

      subtotalCents += unitPrice * reqItem.quantity;
      resolvedItems.push({
        menuItemSlug: reqItem.rawSlug,
        itemName: displayName,
        unitPriceCents: unitPrice,
        quantity: reqItem.quantity,
      });
    }

    const deliveryFeeCents =
      subtotalCents >= settings.freeDeliveryThresholdPaise ? 0 : settings.deliveryFeePaise;
    const taxCents = Math.round(subtotalCents * (settings.taxRatePercent / 100));
    const totalCents = subtotalCents + deliveryFeeCents + taxCents;

    let linkedUserId: number | null = null;
    if (input.userUid) {
      const userRecord = await getOrCreateUser(
        input.userUid,
        input.userEmail || input.customerEmail,
        input.customerName,
      );
      linkedUserId = userRecord.id;

      await db
        .update(users)
        .set({
          fullName: input.customerName,
          phone: input.customerPhone,
          address: input.deliveryAddress,
          city: input.city,
          postalCode: input.postalCode,
        })
        .where(and(eq(users.id, userRecord.id)));
    }

    const randomCode = Math.floor(1000 + Math.random() * 9000);
    const orderNumber = `FH-${randomCode}`;

    const created = await db.transaction(async (tx) => {
      const [insertedOrder] = await tx
        .insert(orders)
        .values({
          orderNumber,
          userId: linkedUserId,
          customerName: input.customerName,
          customerEmail: input.customerEmail,
          customerPhone: input.customerPhone,
          deliveryAddress: input.deliveryAddress,
          city: input.city,
          postalCode: input.postalCode,
          deliveryNotes: input.deliveryNotes ?? '',
          paymentMethod: input.paymentMethod,
          upiTransactionId: input.upiTransactionId ?? '',
          subtotalCents,
          deliveryFeeCents,
          taxCents,
          totalCents,
          status: 'Confirmed — Kitchen Preparing',
        })
        .returning();

      const insertedItems = await tx
        .insert(orderItems)
        .values(
          resolvedItems.map((item) => ({
            orderId: insertedOrder.id,
            menuItemSlug: item.menuItemSlug,
            itemName: item.itemName,
            unitPriceCents: item.unitPriceCents,
            quantity: item.quantity,
          })),
        )
        .returning();

      if (input.userUid) {
        await tx.delete(cartItems).where(eq(cartItems.userUid, input.userUid));
      }

      return {
        ...insertedOrder,
        items: insertedItems,
      };
    });

    return created;
  } catch (error) {
    console.error('Database order creation failed:', error);
    if (error instanceof Error && error.message.includes('unavailable')) {
      throw error;
    }
    throw new Error('Failed to place your order. Please try again.', { cause: error });
  }
}

export async function listOrdersForUser(uid: string) {
  try {
    const [userRecord] = await db.select().from(users).where(eq(users.uid, uid));
    if (!userRecord) {
      return [];
    }

    const userOrders = await db
      .select()
      .from(orders)
      .where(eq(orders.userId, userRecord.id))
      .orderBy(desc(orders.createdAt));

    if (userOrders.length === 0) {
      return [];
    }

    const orderIds = userOrders.map((o) => o.id);
    const items = await db
      .select()
      .from(orderItems)
      .where(inArray(orderItems.orderId, orderIds));

    const itemsByOrder = new Map<number, typeof items>();
    for (const item of items) {
      const list = itemsByOrder.get(item.orderId) ?? [];
      list.push(item);
      itemsByOrder.set(item.orderId, list);
    }

    return userOrders.map((order) => ({
      ...order,
      items: itemsByOrder.get(order.id) ?? [],
    }));
  } catch (error) {
    console.error('Database orders query failed:', error);
    throw new Error('Failed to load order history.', { cause: error });
  }
}

export async function createContactMessage(input: {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}) {
  try {
    const [created] = await db
      .insert(contactMessages)
      .values({
        name: input.name,
        email: input.email,
        phone: input.phone,
        subject: input.subject,
        message: input.message,
      })
      .returning();
    return created;
  } catch (error) {
    console.error('Database contact insert failed:', error);
    throw new Error('Failed to send message. Please try again later.', { cause: error });
  }
}

export async function getStorageOverview() {
  try {
    await ensureMenuSeeded();
    const [allMenu, allOrders, allMessages, allUsers, schedule, settings] = await Promise.all([
      db.select().from(menuItems).orderBy(menuItems.id),
      db.select().from(orders).orderBy(desc(orders.createdAt)),
      db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt)),
      db.select().from(users).orderBy(desc(users.createdAt)),
      listTiffinSchedule(),
      getAppSettings(),
    ]);

    const allOrderIds = allOrders.map((o) => o.id);
    const items =
      allOrderIds.length > 0
        ? await db.select().from(orderItems).where(inArray(orderItems.orderId, allOrderIds))
        : [];

    const itemsByOrder = new Map<number, typeof items>();
    for (const item of items) {
      const list = itemsByOrder.get(item.orderId) ?? [];
      list.push(item);
      itemsByOrder.set(item.orderId, list);
    }

    return {
      menuItems: allMenu,
      orders: allOrders.map((order) => ({
        ...order,
        items: itemsByOrder.get(order.id) ?? [],
      })),
      contactMessages: allMessages,
      users: allUsers,
      tiffinSchedule: schedule,
      settings,
    };
  } catch (error) {
    console.error('Failed to load storage overview:', error);
    throw new Error('Failed to load database storage overview.', { cause: error });
  }
}

export async function updateOrderStatus(orderId: number, status: string) {
  try {
    const [updated] = await db
      .update(orders)
      .set({ status })
      .where(eq(orders.id, orderId))
      .returning();
    return updated;
  } catch (error) {
    console.error('Failed to update order status:', error);
    throw new Error('Failed to update order status.', { cause: error });
  }
}

export async function deleteContactMessage(id: number) {
  try {
    await db.delete(contactMessages).where(eq(contactMessages.id, id));
  } catch (error) {
    console.error('Failed to delete contact message:', error);
    throw new Error('Failed to remove contact message.', { cause: error });
  }
}

export async function updateUserRole(userId: number, role: 'admin' | 'customer') {
  try {
    const [updated] = await db
      .update(users)
      .set({ role })
      .where(eq(users.id, userId))
      .returning();
    return updated;
  } catch (error) {
    console.error('Failed to update user role:', error);
    throw new Error('Failed to update user role.', { cause: error });
  }
}
