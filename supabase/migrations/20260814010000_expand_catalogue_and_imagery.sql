-- Expand product catalogue to 52 products, 8 categories, and populate high-res product image URLs

-- 1. Insert new categories
INSERT INTO public.categories (slug, name, description, sort_order) VALUES
 ('jackets', 'Jackets & Outerwear', 'Coats, windbreakers, denim and bomber jackets', 7),
 ('smartwatches', 'Smartwatches', 'Fitness trackers, sports watches and luxury wearables', 8)
ON CONFLICT (slug) DO NOTHING;

-- 2. Populate high-res product image URLs for existing 30 products
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800&auto=format&fit=crop&q=80' WHERE slug = 'classic-cotton-tee';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=800&auto=format&fit=crop&q=80' WHERE slug = 'heavyweight-boxy-tee';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=800&auto=format&fit=crop&q=80' WHERE slug = 'pima-vneck-tee';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=800&auto=format&fit=crop&q=80' WHERE slug = 'graphic-print-tee';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=800&auto=format&fit=crop&q=80' WHERE slug = 'performance-dry-tee';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=800&auto=format&fit=crop&q=80' WHERE slug = 'striped-breton-tee';

UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800&auto=format&fit=crop&q=80' WHERE slug = 'oxford-button-down';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=800&auto=format&fit=crop&q=80' WHERE slug = 'linen-summer-shirt';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1603252109303-2751441dd157?w=800&auto=format&fit=crop&q=80' WHERE slug = 'flannel-check-shirt';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=800&auto=format&fit=crop&q=80' WHERE slug = 'denim-work-shirt';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1621072156002-e2fccdc0b176?w=800&auto=format&fit=crop&q=80' WHERE slug = 'slim-formal-shirt';

UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&auto=format&fit=crop&q=80' WHERE slug = 'everyday-runner';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=800&auto=format&fit=crop&q=80' WHERE slug = 'court-classic-sneaker';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=800&auto=format&fit=crop&q=80' WHERE slug = 'trail-grip-shoe';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?w=800&auto=format&fit=crop&q=80' WHERE slug = 'derby-formal-shoe';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?w=800&auto=format&fit=crop&q=80' WHERE slug = 'canvas-slip-on';

UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&auto=format&fit=crop&q=80' WHERE slug = 'nimbus-14-ultrabook';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=800&auto=format&fit=crop&q=80' WHERE slug = 'nimbus-13-air';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?w=800&auto=format&fit=crop&q=80' WHERE slug = 'forge-15-creator';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1603302576837-37561b2e2302?w=800&auto=format&fit=crop&q=80' WHERE slug = 'forge-16-gaming';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=800&auto=format&fit=crop&q=80' WHERE slug = 'civic-14-student';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1531297484001-80022131f5a1?w=800&auto=format&fit=crop&q=80' WHERE slug = 'civic-15-business';

UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=80' WHERE slug = 'halo-anc-over-ear';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=800&auto=format&fit=crop&q=80' WHERE slug = 'halo-studio-monitor';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=800&auto=format&fit=crop&q=80' WHERE slug = 'pulse-buds-pro';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?w=800&auto=format&fit=crop&q=80' WHERE slug = 'pulse-buds-lite';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1572536147248-ac59a8abfa4b?w=800&auto=format&fit=crop&q=80' WHERE slug = 'halo-sport-neckband';

UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=800&auto=format&fit=crop&q=80' WHERE slug = 'mech-65-keyboard';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=800&auto=format&fit=crop&q=80' WHERE slug = 'canvas-laptop-tote';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=800&auto=format&fit=crop&q=80' WHERE slug = 'gan-100w-charger';

-- 3. Insert 22 new products across categories
INSERT INTO public.products (slug, name, description, category_id, brand, base_price, image_url, tags, specs, rating)
SELECT v.slug, v.name, v.description, c.id, v.brand, v.price, v.image_url, v.tags, v.specs::jsonb, v.rating
FROM (VALUES
 -- T-Shirts
 ('merino-wool-polo','Merino Wool Polo','Temperature-regulating Australian merino wool polo with a three-button placket and tailored fit.','t-shirts','Alcove',2499,'https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?w=800&auto=format&fit=crop&q=80',ARRAY['polo','merino','premium'],'{"fabric":"100% merino wool","fit":"tailored"}',4.6),

 -- Shirts
 ('mandarin-collar-linen-shirt','Mandarin Collar Linen Shirt','Lightweight European linen featuring a band collar and mother-of-pearl buttons.','shirts','Kingsford',2199,'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?w=800&auto=format&fit=crop&q=80',ARRAY['linen','mandarin','summer'],'{"fabric":"100% linen","collar":"mandarin"}',4.5),
 ('corduroy-overshirt','Corduroy Overshirt','Fine-wale 8-oz cotton corduroy overshirt cut with dual buttoned chest pockets for versatile layering.','shirts','Timber & Co',2899,'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=800&auto=format&fit=crop&q=80',ARRAY['corduroy','overshirt','winter'],'{"fabric":"100% cotton corduroy","fit":"relaxed"}',4.7),

 -- Shoes
 ('retro-high-top-sneaker','Retro High-Top Sneaker','Padded collar high-top with perforated toe box, gum rubber outsole, and vintage off-white midsole.','shoes','Riot Press',4999,'https://images.unsplash.com/photo-1552346154-21d32810aba3?w=800&auto=format&fit=crop&q=80',ARRAY['sneaker','high-top','streetwear'],'{"upper":"leather & suede","sole":"gum rubber"}',4.6),
 ('waterproof-hiking-boot','Waterproof Hiking Boot','Seam-sealed waterproof leather boot with lugged Vibram rubber traction and memory foam footbed.','shoes','Kinetiq',7499,'https://images.unsplash.com/photo-1520639888713-7851133b1ed0?w=800&auto=format&fit=crop&q=80',ARRAY['hiking','waterproof','outdoor'],'{"upper":"waterproof leather","sole":"vibram rubber"}',4.8),

 -- Laptops
 ('nimbus-16-pro-max','Nimbus 16 Pro Max','Flagship 16-inch workstation featuring a 3.2K 120Hz Mini-LED display, 64 GB RAM, and 24-hour battery life.','laptops','Nimbus',149999,'https://images.unsplash.com/photo-1541807084-5c52b6b3adef?w=800&auto=format&fit=crop&q=80',ARRAY['workstation','programming','flagship'],'{"cpu":"Core Ultra 9","ram":"64GB","storage":"2TB SSD","display":"16 inch 3.2K Mini-LED"}',4.9),

 -- Headphones
 ('pulse-audio-bar','Pulse Audio Bar','High-fidelity desktop soundbar with dual passive radiators, Bluetooth 5.3, and custom DSP modes.','headphones','Pulse',9999,'https://images.unsplash.com/photo-1545454675-3531b543be5d?w=800&auto=format&fit=crop&q=80',ARRAY['speaker','desktop','bluetooth'],'{"power":"40W RMS","connectivity":"Bluetooth 5.3 / USB-C"}',4.5),
 ('halo-audiophile-dac-headphone','Halo Audiophile Headphone','Handcrafted open-back planar magnetic headphones delivering ultra-low distortion and expansive soundstage.','headphones','Halo',29999,'https://images.unsplash.com/photo-1484704849700-f032a568e944?w=800&auto=format&fit=crop&q=80',ARRAY['audiophile','planar','open-back'],'{"driver":"planar magnetic","impedance":"45 ohm"}',4.9),

 -- Accessories
 ('leather-commuter-backpack','Leather Commuter Backpack','Full-grain Tuscan leather backpack with a dedicated padded 16-inch laptop compartment and trolley strap.','accessories','Timber & Co',4999,'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&auto=format&fit=crop&q=80',ARRAY['bag','leather','backpack'],'{"material":"full-grain leather","fits":"16 inch laptop"}',4.7),
 ('ergonomic-wireless-mouse','Ergonomic Wireless Mouse','Sculpted thumb rest wireless mouse with dual-mode Bluetooth/2.4G connectivity and ultra-quiet switches.','accessories','Keyforge',3299,'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?w=800&auto=format&fit=crop&q=80',ARRAY['mouse','ergonomic','wireless'],'{"dpi":"4000","battery":"70 days"}',4.4),
 ('desk-mat-wool-felt','Wool Felt Desk Mat','High-density 4mm merino wool felt desk pad with anti-slip cork backing.','accessories','Alcove',1499,'https://images.unsplash.com/photo-1616440347437-b1c73416efc2?w=800&auto=format&fit=crop&q=80',ARRAY['desk-mat','felt','setup'],'{"size":"90x40cm","thickness":"4mm"}',4.6),
 ('magsafe-power-bank','MagSafe Wireless Power Bank','10,000 mAh magnetic wireless power bank with 20W USB-C fast charging output.','accessories','Voltcraft',2999,'https://images.unsplash.com/photo-1609592424089-9a74a1236166?w=800&auto=format&fit=crop&q=80',ARRAY['power-bank','magsafe','wireless'],'{"capacity":"10000mAh","wireless":"15W"}',4.3),

 -- Jackets
 ('weatherproof-shell-jacket','Weatherproof Shell Jacket','3-layer breathable waterproof shell jacket with taped seams and storm hood for alpine conditions.','jackets','Kinetiq',4999,'https://images.unsplash.com/photo-1548883354-7622d03aca27?w=800&auto=format&fit=crop&q=80',ARRAY['jacket','waterproof','outdoor'],'{"rating":"20000mm waterproof","fabric":"3-layer nylon"}',4.7),
 ('vintage-denim-trucker','Vintage Denim Trucker Jacket','Classic 14 oz selvedge denim jacket with custom brass shank buttons and adjustable waist tabs.','jackets','Timber & Co',3499,'https://images.unsplash.com/photo-1576871337622-98d48d1cf531?w=800&auto=format&fit=crop&q=80',ARRAY['jacket','denim','vintage'],'{"fabric":"14oz selvedge denim"}',4.6),
 ('quilted-puff-vest','Quilted Puff Vest','Lightweight 700-fill power down insulated vest with fleece-lined collar and packable pouch.','jackets','Northloom',2999,'https://images.unsplash.com/photo-1516826957135-700dedea698c?w=800&auto=format&fit=crop&q=80',ARRAY['vest','down','winter'],'{"insulation":"700-fill down","weight":"220g"}',4.4),
 ('minimalist-bomber-jacket','Minimalist Bomber Jacket','Satin-finish flight bomber with ribbed cuffs, heavy dual zippers, and water-repellent shell.','jackets','Alcove',3999,'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=800&auto=format&fit=crop&q=80',ARRAY['jacket','bomber','streetwear'],'{"shell":"water-repellent satin"}',4.5),
 ('heavyweight-parka','Heavyweight Winter Parka','Sub-zero arctic parka featuring recycled insulation, faux-fur trim, and fleece-lined handwarmer pockets.','jackets','Timber & Co',7999,'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?w=800&auto=format&fit=crop&q=80',ARRAY['parka','winter','heavyweight'],'{"temp_rating":"-20C","hood":"removable faux fur"}',4.8),

 -- Smartwatches
 ('apex-sport-smartwatch','Apex Sport Smartwatch','AMOLED display GPS multisport watch with dual-band positioning, heart rate variability, and 14-day battery.','smartwatches','Kinetiq',12999,'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?w=800&auto=format&fit=crop&q=80',ARRAY['smartwatch','gps','fitness'],'{"display":"1.4 inch AMOLED","water_resistance":"50m","battery":"14 days"}',4.7),
 ('element-classic-watch','Element Hybrid Smartwatch','Stainless steel hybrid smartwatch with mechanical hands, hidden OLED screen, and ECG monitoring.','smartwatches','Kingsford',14999,'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80',ARRAY['smartwatch','hybrid','classic'],'{"casing":"316L stainless steel","sensors":"ECG / SpO2"}',4.6),
 ('pulse-band-active','Pulse Active Fitness Band','Slim lightweight fitness tracker with continuous SpO2 monitoring, 30 workout modes, and sleep analysis.','smartwatches','Pulse',2499,'https://images.unsplash.com/photo-1575311373937-040b8e1fd5b6?w=800&auto=format&fit=crop&q=80',ARRAY['fitness-band','tracker','budget'],'{"weight":"22g","battery":"10 days"}',4.3),
 ('titanium-adventure-watch','Titanium Adventure Watch','Grade 5 titanium sapphire glass multisport watch with offline topo maps and solar charging lens.','smartwatches','Kinetiq',24999,'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=800&auto=format&fit=crop&q=80',ARRAY['smartwatch','titanium','solar'],'{"glass":"Sapphire","case":"Grade 5 Titanium"}',4.9),
 ('luxe-edition-smartwatch','Luxe Edition Smartwatch','Ceramic bezel smartwatch with handcrafted Italian leather strap and customizable luxury watch faces.','smartwatches','Alcove',19999,'https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=800&auto=format&fit=crop&q=80',ARRAY['smartwatch','luxury','leather'],'{"bezel":"Zirconia Ceramic","strap":"Italian Leather"}',4.8)
) AS v(slug,name,description,cat,brand,price,image_url,tags,specs,rating)
JOIN public.categories c ON c.slug = v.cat
ON CONFLICT (slug) DO NOTHING;

-- 4. Insert variants for new products
INSERT INTO public.product_variants (product_id, sku, size, color, price, stock, low_stock_threshold)
SELECT p.id, upper(p.slug) || '-' || s.size || '-' || upper(col.color),
       s.size, col.color, p.base_price,
       (abs(hashtext(p.slug || s.size || col.color)) % 15) + 3, 4
FROM public.products p
JOIN public.categories c ON c.id = p.category_id AND c.slug IN ('t-shirts','shirts','jackets')
CROSS JOIN (VALUES ('S'),('M'),('L'),('XL')) AS s(size)
CROSS JOIN (VALUES ('Black'),('Navy'),('Olive')) AS col(color)
WHERE p.slug IN (
  'merino-wool-polo','mandarin-collar-linen-shirt','corduroy-overshirt',
  'weatherproof-shell-jacket','vintage-denim-trucker','quilted-puff-vest',
  'minimalist-bomber-jacket','heavyweight-parka'
)
ON CONFLICT (sku) DO NOTHING;

INSERT INTO public.product_variants (product_id, sku, size, color, price, stock, low_stock_threshold)
SELECT p.id, upper(p.slug) || '-' || s.size || '-' || upper(col.color),
       s.size, col.color, p.base_price,
       (abs(hashtext(p.slug || s.size || col.color)) % 10) + 2, 3
FROM public.products p
JOIN public.categories c ON c.id = p.category_id AND c.slug = 'shoes'
CROSS JOIN (VALUES ('8'),('9'),('10'),('11')) AS s(size)
CROSS JOIN (VALUES ('Black'),('Brown')) AS col(color)
WHERE p.slug IN ('retro-high-top-sneaker','waterproof-hiking-boot')
ON CONFLICT (sku) DO NOTHING;

INSERT INTO public.product_variants (product_id, sku, size, color, price, stock, low_stock_threshold)
SELECT p.id, upper(p.slug) || '-' || upper(col.color), NULL, col.color, p.base_price,
       (abs(hashtext(p.slug || col.color)) % 12) + 2, 3
FROM public.products p
JOIN public.categories c ON c.id = p.category_id AND c.slug IN ('laptops','headphones','accessories','smartwatches')
CROSS JOIN (VALUES ('Graphite'),('Silver')) AS col(color)
WHERE p.slug IN (
  'nimbus-16-pro-max','pulse-audio-bar','halo-audiophile-dac-headphone',
  'leather-commuter-backpack','ergonomic-wireless-mouse','desk-mat-wool-felt',
  'magsafe-power-bank','apex-sport-smartwatch','element-classic-watch',
  'pulse-band-active','titanium-adventure-watch','luxe-edition-smartwatch'
)
ON CONFLICT (sku) DO NOTHING;
