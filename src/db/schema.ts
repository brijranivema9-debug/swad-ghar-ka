import { relations } from 'drizzle-orm';
import { boolean, integer, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  role: text('role').notNull().default('customer'),
  fullName: text('full_name').notNull().default(''),
  phone: text('phone').notNull().default(''),
  address: text('address').notNull().default(''),
  city: text('city').notNull().default(''),
  postalCode: text('postal_code').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow(),
});

export const menuItems = pgTable('menu_items', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  description: text('description').notNull(),
  priceCents: integer('price_cents').notNull(),
  priceSmallPaise: integer('price_small_paise'),
  priceMediumPaise: integer('price_medium_paise'),
  priceLargePaise: integer('price_large_paise'),
  rating: text('rating').notNull(),
  reviewCount: integer('review_count').notNull().default(120),
  prepMinutes: integer('prep_minutes').notNull().default(20),
  isFeatured: boolean('is_featured').notNull().default(false),
  isPopular: boolean('is_popular').notNull().default(false),
  dietaryTag: text('dietary_tag').notNull().default(''),
  imageKey: text('image_key').notNull(),
});

export const appSettings = pgTable('app_settings', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  storeName: text('store_name').notNull(),
  heroKicker: text('hero_kicker').notNull(),
  heroTitle: text('hero_title').notNull(),
  heroSubtitle: text('hero_subtitle').notNull(),
  contactEmail: text('contact_email').notNull(),
  deliveryPhone1: text('delivery_phone_1').notNull(),
  deliveryPhone2: text('delivery_phone_2').notNull(),
  paymentPhone: text('payment_phone').notNull().default('8859372767'),
  upiId: text('upi_id').notNull().default(''),
  freeDeliveryThresholdPaise: integer('free_delivery_threshold_paise').notNull(),
  deliveryFeePaise: integer('delivery_fee_paise').notNull(),
  taxRatePercent: integer('tax_rate_percent').notNull(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const tiffinSchedule = pgTable('tiffin_schedule', {
  id: serial('id').primaryKey(),
  day: text('day').notNull().unique(),
  lunch: text('lunch').notNull(),
  dinner: text('dinner').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const cartItems = pgTable('cart_items', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid').notNull(),
  menuItemSlug: text('menu_item_slug').notNull(),
  quantity: integer('quantity').notNull().default(1),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  orderNumber: text('order_number').notNull().unique(),
  userId: integer('user_id').references(() => users.id),
  customerName: text('customer_name').notNull(),
  customerEmail: text('customer_email').notNull(),
  customerPhone: text('customer_phone').notNull(),
  deliveryAddress: text('delivery_address').notNull(),
  city: text('city').notNull(),
  postalCode: text('postal_code').notNull(),
  deliveryNotes: text('delivery_notes').notNull().default(''),
  paymentMethod: text('payment_method').notNull(),
  upiTransactionId: text('upi_transaction_id').notNull().default(''),
  subtotalCents: integer('subtotal_cents').notNull(),
  deliveryFeeCents: integer('delivery_fee_cents').notNull(),
  taxCents: integer('tax_cents').notNull(),
  totalCents: integer('total_cents').notNull(),
  status: text('status').notNull().default('Confirmed'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const orderItems = pgTable('order_items', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id')
    .references(() => orders.id, { onDelete: 'cascade' })
    .notNull(),
  menuItemSlug: text('menu_item_slug').notNull(),
  itemName: text('item_name').notNull(),
  unitPriceCents: integer('unit_price_cents').notNull(),
  quantity: integer('quantity').notNull(),
});

export const contactMessages = pgTable('contact_messages', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  phone: text('phone').notNull().default(''),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const usersRelations = relations(users, ({ many }) => ({
  orders: many(orders),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  user: one(users, {
    fields: [orders.userId],
    references: [users.id],
  }),
  items: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
}));
