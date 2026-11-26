/**
 * Database schema. All money columns are INTEGER paise (₹1 = 100 paise) so that
 * prices, discounts and totals are exact – no floating point arithmetic.
 *
 * Each entry in MIGRATIONS is applied once, in order, and tracked with
 * PRAGMA user_version.
 */

const NOW = "(strftime('%Y-%m-%dT%H:%M:%fZ','now'))";

const ratingRefresh = (ref: "NEW" | "OLD") => `
  UPDATE products SET
    rating_avg = COALESCE((SELECT ROUND(AVG(rating), 1) FROM reviews WHERE product_id = ${ref}.product_id AND status = 'published'), 0),
    rating_count = (SELECT COUNT(*) FROM reviews WHERE product_id = ${ref}.product_id AND status = 'published'),
    demo_review_count = (SELECT COUNT(*) FROM reviews WHERE product_id = ${ref}.product_id AND status = 'published' AND is_demo = 1)
  WHERE id = ${ref}.product_id;`;

const variantStockRefresh = (ref: "NEW" | "OLD") => `
  UPDATE products
     SET stock_quantity = (SELECT COALESCE(SUM(stock_quantity), 0) FROM product_variants WHERE product_id = ${ref}.product_id)
   WHERE id = ${ref}.product_id
     AND EXISTS (SELECT 1 FROM product_variants WHERE product_id = ${ref}.product_id);`;

const V1 = `
CREATE TABLE meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE categories (
  id          INTEGER PRIMARY KEY,
  slug        TEXT NOT NULL UNIQUE,
  name        TEXT NOT NULL,
  tagline     TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  image       TEXT NOT NULL DEFAULT '',
  accent      TEXT NOT NULL DEFAULT '#0e7490',
  sort_order  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE subcategories (
  id          INTEGER PRIMARY KEY,
  category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  slug        TEXT NOT NULL,
  name        TEXT NOT NULL,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  UNIQUE (category_id, slug)
);

CREATE TABLE brands (
  id          INTEGER PRIMARY KEY,
  slug        TEXT NOT NULL UNIQUE,
  name        TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT ''
);

CREATE TABLE products (
  id                  INTEGER PRIMARY KEY,
  sku                 TEXT NOT NULL UNIQUE,
  slug                TEXT NOT NULL UNIQUE,
  name                TEXT NOT NULL,
  brand_id            INTEGER NOT NULL REFERENCES brands(id),
  category_id         INTEGER NOT NULL REFERENCES categories(id),
  subcategory_id      INTEGER NOT NULL REFERENCES subcategories(id),
  short_description   TEXT NOT NULL DEFAULT '',
  description         TEXT NOT NULL DEFAULT '',
  highlights          TEXT NOT NULL DEFAULT '[]',
  specifications      TEXT NOT NULL DEFAULT '[]',
  tags                TEXT NOT NULL DEFAULT '[]',
  variant_label       TEXT NOT NULL DEFAULT '',
  original_price      INTEGER NOT NULL CHECK (original_price > 0),
  selling_price       INTEGER NOT NULL CHECK (selling_price > 0 AND selling_price <= original_price),
  discount_percent    INTEGER GENERATED ALWAYS AS ((original_price - selling_price) * 100 / original_price) VIRTUAL,
  stock_quantity      INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  low_stock_threshold INTEGER NOT NULL DEFAULT 10 CHECK (low_stock_threshold >= 0),
  availability        TEXT GENERATED ALWAYS AS (
                        CASE WHEN stock_quantity <= 0 THEN 'out_of_stock'
                             WHEN stock_quantity <= low_stock_threshold THEN 'low_stock'
                             ELSE 'in_stock' END) VIRTUAL,
  is_active           INTEGER NOT NULL DEFAULT 1,
  is_featured         INTEGER NOT NULL DEFAULT 0,
  is_new_arrival      INTEGER NOT NULL DEFAULT 0,
  rating_avg          REAL NOT NULL DEFAULT 0,
  rating_count        INTEGER NOT NULL DEFAULT 0,
  demo_review_count   INTEGER NOT NULL DEFAULT 0,
  source              TEXT NOT NULL DEFAULT 'admin' CHECK (source IN ('seed', 'admin')),
  created_at          TEXT NOT NULL DEFAULT ${NOW},
  updated_at          TEXT NOT NULL DEFAULT ${NOW}
);
CREATE INDEX idx_products_category ON products(category_id, subcategory_id);
CREATE INDEX idx_products_brand ON products(brand_id);

CREATE TABLE product_variants (
  id             INTEGER PRIMARY KEY,
  product_id     INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  sku            TEXT NOT NULL UNIQUE,
  name           TEXT NOT NULL,
  original_price INTEGER,
  selling_price  INTEGER,
  stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  sort_order     INTEGER NOT NULL DEFAULT 0,
  CHECK (
    (original_price IS NULL AND selling_price IS NULL) OR
    (original_price IS NOT NULL AND selling_price IS NOT NULL AND selling_price > 0 AND selling_price <= original_price)
  )
);
CREATE INDEX idx_variants_product ON product_variants(product_id);

CREATE TRIGGER trg_variants_ai AFTER INSERT ON product_variants BEGIN ${variantStockRefresh("NEW")} END;
CREATE TRIGGER trg_variants_au AFTER UPDATE OF stock_quantity ON product_variants BEGIN ${variantStockRefresh("NEW")} END;
CREATE TRIGGER trg_variants_ad AFTER DELETE ON product_variants BEGIN ${variantStockRefresh("OLD")} END;

CREATE TABLE product_images (
  id         INTEGER PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  url        TEXT NOT NULL,
  alt        TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_images_product ON product_images(product_id, sort_order);

CREATE VIRTUAL TABLE product_search USING fts5(
  name, brand, category, subcategory, tags, description,
  tokenize = 'unicode61 remove_diacritics 2',
  prefix = '2 3'
);

CREATE TABLE users (
  id            INTEGER PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name          TEXT NOT NULL,
  phone         TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  is_demo       INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT NOT NULL DEFAULT ${NOW}
);

CREATE TABLE sessions (
  id         TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT ${NOW}
);
CREATE INDEX idx_sessions_user ON sessions(user_id);

CREATE TABLE addresses (
  id         INTEGER PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label      TEXT NOT NULL DEFAULT 'Home',
  full_name  TEXT NOT NULL,
  phone      TEXT NOT NULL,
  line1      TEXT NOT NULL,
  line2      TEXT NOT NULL DEFAULT '',
  landmark   TEXT NOT NULL DEFAULT '',
  city       TEXT NOT NULL,
  state      TEXT NOT NULL,
  pincode    TEXT NOT NULL,
  is_default INTEGER NOT NULL DEFAULT 0,
  is_demo    INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT ${NOW}
);
CREATE INDEX idx_addresses_user ON addresses(user_id);

CREATE TABLE carts (
  id          INTEGER PRIMARY KEY,
  token       TEXT UNIQUE,
  user_id     INTEGER UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  coupon_code TEXT,
  is_demo     INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL DEFAULT ${NOW},
  updated_at  TEXT NOT NULL DEFAULT ${NOW}
);

CREATE TABLE cart_items (
  id         INTEGER PRIMARY KEY,
  cart_id    INTEGER NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  variant_id INTEGER REFERENCES product_variants(id) ON DELETE CASCADE,
  quantity   INTEGER NOT NULL CHECK (quantity > 0),
  added_at   TEXT NOT NULL DEFAULT ${NOW}
);
CREATE UNIQUE INDEX idx_cart_items_unique ON cart_items(cart_id, product_id, IFNULL(variant_id, 0));

CREATE TABLE wishlist_items (
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  is_demo    INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT ${NOW},
  PRIMARY KEY (user_id, product_id)
);

CREATE TABLE coupons (
  id               INTEGER PRIMARY KEY,
  code             TEXT NOT NULL UNIQUE COLLATE NOCASE,
  title            TEXT NOT NULL,
  description      TEXT NOT NULL DEFAULT '',
  discount_type    TEXT NOT NULL CHECK (discount_type IN ('percent', 'flat')),
  discount_value   INTEGER NOT NULL CHECK (discount_value > 0),
  min_order_value  INTEGER NOT NULL DEFAULT 0 CHECK (min_order_value >= 0),
  max_discount     INTEGER CHECK (max_discount IS NULL OR max_discount > 0),
  category_id      INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  first_order_only INTEGER NOT NULL DEFAULT 0,
  starts_at        TEXT,
  ends_at          TEXT,
  usage_limit      INTEGER CHECK (usage_limit IS NULL OR usage_limit > 0),
  used_count       INTEGER NOT NULL DEFAULT 0,
  is_active        INTEGER NOT NULL DEFAULT 1,
  is_demo          INTEGER NOT NULL DEFAULT 0,
  created_at       TEXT NOT NULL DEFAULT ${NOW},
  CHECK (discount_type <> 'percent' OR discount_value <= 90)
);

CREATE TABLE orders (
  id                INTEGER PRIMARY KEY,
  order_number      TEXT NOT NULL UNIQUE,
  user_id           INTEGER REFERENCES users(id) ON DELETE SET NULL,
  customer_name     TEXT NOT NULL,
  customer_email    TEXT NOT NULL,
  customer_phone    TEXT NOT NULL DEFAULT '',
  ship_name         TEXT NOT NULL,
  ship_phone        TEXT NOT NULL,
  ship_line1        TEXT NOT NULL,
  ship_line2        TEXT NOT NULL DEFAULT '',
  ship_landmark     TEXT NOT NULL DEFAULT '',
  ship_city         TEXT NOT NULL,
  ship_state        TEXT NOT NULL,
  ship_pincode      TEXT NOT NULL,
  status            TEXT NOT NULL CHECK (status IN ('pending_payment', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')),
  payment_method    TEXT NOT NULL CHECK (payment_method IN ('cod', 'test_online', 'demo')),
  payment_status    TEXT NOT NULL CHECK (payment_status IN ('pending', 'test_paid', 'failed', 'cod_pending', 'cod_collected', 'test_refunded', 'not_applicable')),
  payment_reference TEXT,
  mrp_total         INTEGER NOT NULL,
  items_subtotal    INTEGER NOT NULL,
  product_discount  INTEGER NOT NULL,
  coupon_code       TEXT,
  coupon_discount   INTEGER NOT NULL DEFAULT 0,
  shipping_fee      INTEGER NOT NULL DEFAULT 0,
  total             INTEGER NOT NULL CHECK (total >= 0),
  item_count        INTEGER NOT NULL,
  is_demo           INTEGER NOT NULL DEFAULT 0,
  is_test_mode      INTEGER NOT NULL DEFAULT 1,
  notes             TEXT NOT NULL DEFAULT '',
  placed_at         TEXT NOT NULL DEFAULT ${NOW},
  updated_at        TEXT NOT NULL DEFAULT ${NOW}
);
CREATE INDEX idx_orders_user ON orders(user_id, placed_at);

CREATE TABLE order_items (
  id           INTEGER PRIMARY KEY,
  order_id     INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id   INTEGER REFERENCES products(id) ON DELETE SET NULL,
  variant_id   INTEGER REFERENCES product_variants(id) ON DELETE SET NULL,
  sku          TEXT NOT NULL,
  product_name TEXT NOT NULL,
  variant_name TEXT,
  image_url    TEXT NOT NULL DEFAULT '',
  category_id  INTEGER,
  unit_mrp     INTEGER NOT NULL,
  unit_price   INTEGER NOT NULL,
  quantity     INTEGER NOT NULL CHECK (quantity > 0),
  line_total   INTEGER NOT NULL
);
CREATE INDEX idx_order_items_order ON order_items(order_id);
CREATE INDEX idx_order_items_product ON order_items(product_id);

CREATE TABLE order_status_history (
  id         INTEGER PRIMARY KEY,
  order_id   INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status     TEXT NOT NULL,
  note       TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT ${NOW}
);
CREATE INDEX idx_order_history_order ON order_status_history(order_id, created_at);

CREATE TABLE inventory_movements (
  id            INTEGER PRIMARY KEY,
  product_id    INTEGER REFERENCES products(id) ON DELETE CASCADE,
  variant_id    INTEGER REFERENCES product_variants(id) ON DELETE SET NULL,
  change        INTEGER NOT NULL,
  reason        TEXT NOT NULL CHECK (reason IN ('initial_stock', 'restock', 'sale', 'cancellation', 'adjustment', 'return')),
  reference     TEXT NOT NULL DEFAULT '',
  note          TEXT NOT NULL DEFAULT '',
  balance_after INTEGER,
  is_demo       INTEGER NOT NULL DEFAULT 0,
  seed_key      TEXT UNIQUE,
  created_by    INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at    TEXT NOT NULL DEFAULT ${NOW}
);
CREATE INDEX idx_inventory_product ON inventory_movements(product_id, created_at);

CREATE TABLE reviews (
  id                   INTEGER PRIMARY KEY,
  product_id           INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id              INTEGER REFERENCES users(id) ON DELETE SET NULL,
  display_name         TEXT NOT NULL,
  rating               INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title                TEXT NOT NULL DEFAULT '',
  body                 TEXT NOT NULL DEFAULT '',
  is_demo              INTEGER NOT NULL DEFAULT 0,
  is_verified_purchase INTEGER NOT NULL DEFAULT 0,
  status               TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'hidden')),
  seed_key             TEXT UNIQUE,
  created_at           TEXT NOT NULL DEFAULT ${NOW}
);
CREATE INDEX idx_reviews_product ON reviews(product_id, status, created_at);
CREATE UNIQUE INDEX idx_reviews_user_product ON reviews(user_id, product_id) WHERE user_id IS NOT NULL;

CREATE TRIGGER trg_reviews_ai AFTER INSERT ON reviews BEGIN ${ratingRefresh("NEW")} END;
CREATE TRIGGER trg_reviews_au AFTER UPDATE OF rating, status, is_demo ON reviews BEGIN ${ratingRefresh("NEW")} END;
CREATE TRIGGER trg_reviews_ad AFTER DELETE ON reviews BEGIN ${ratingRefresh("OLD")} END;

CREATE TABLE banners (
  id            INTEGER PRIMARY KEY,
  slug          TEXT NOT NULL UNIQUE,
  placement     TEXT NOT NULL CHECK (placement IN ('hero', 'category', 'seasonal', 'campaign', 'new_arrivals')),
  category_slug TEXT,
  eyebrow       TEXT NOT NULL DEFAULT '',
  title         TEXT NOT NULL,
  subtitle      TEXT NOT NULL DEFAULT '',
  cta_label     TEXT NOT NULL DEFAULT 'Shop now',
  cta_href      TEXT NOT NULL DEFAULT '/',
  image         TEXT NOT NULL,
  theme         TEXT NOT NULL DEFAULT 'dark' CHECK (theme IN ('dark', 'light')),
  sort_order    INTEGER NOT NULL DEFAULT 0,
  is_active     INTEGER NOT NULL DEFAULT 1,
  starts_at     TEXT,
  ends_at       TEXT
);
`;

export const MIGRATIONS: string[] = [V1];
