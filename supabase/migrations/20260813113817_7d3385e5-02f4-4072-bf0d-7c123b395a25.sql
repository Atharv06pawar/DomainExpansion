INSERT INTO public.categories (slug, name, description, sort_order) VALUES
 ('t-shirts','T-Shirts','Everyday tees and graphic prints',1),
 ('shirts','Shirts','Formal and casual button-downs',2),
 ('shoes','Shoes','Sneakers, runners and formals',3),
 ('laptops','Laptops','Ultrabooks, creator and gaming machines',4),
 ('headphones','Headphones','Over-ear, in-ear and true wireless',5),
 ('accessories','Accessories','Bags, keyboards, chargers and more',6);

INSERT INTO public.products (slug, name, description, category_id, brand, base_price, tags, specs, rating)
SELECT v.slug, v.name, v.description, c.id, v.brand, v.price, v.tags, v.specs::jsonb, v.rating
FROM (VALUES
 ('classic-cotton-tee','Classic Cotton Tee','A 100% combed-cotton crew neck that keeps its shape wash after wash. Pre-shrunk, mid-weight 180 GSM.','t-shirts','Northloom',799,ARRAY['cotton','casual','basic'],'{"fabric":"100% cotton","gsm":"180","fit":"regular"}',4.4),
 ('heavyweight-boxy-tee','Heavyweight Boxy Tee','Structured 240 GSM boxy tee with dropped shoulders for a relaxed streetwear silhouette.','t-shirts','Northloom',1299,ARRAY['oversized','streetwear'],'{"fabric":"100% cotton","gsm":"240","fit":"boxy"}',4.6),
 ('pima-vneck-tee','Pima V-Neck Tee','Featherlight Peruvian pima cotton with a soft drape and a clean v-neckline.','t-shirts','Alcove',1499,ARRAY['premium','soft'],'{"fabric":"pima cotton","fit":"slim"}',4.5),
 ('graphic-print-tee','Graphic Print Tee','Water-based screen print that stays soft and never cracks.','t-shirts','Riot Press',999,ARRAY['graphic','print'],'{"fabric":"cotton blend","print":"water-based"}',4.1),
 ('performance-dry-tee','Performance Dry Tee','Moisture-wicking knit with mesh side panels for training and long runs.','t-shirts','Kinetiq',1199,ARRAY['sports','dry-fit'],'{"fabric":"polyester blend","feature":"moisture wicking"}',4.3),
 ('striped-breton-tee','Striped Breton Tee','Long-sleeve Breton stripes in heavier jersey with a ribbed collar.','t-shirts','Alcove',1699,ARRAY['stripes','long-sleeve'],'{"fabric":"cotton","sleeve":"long"}',4.2),
 ('oxford-button-down','Oxford Button-Down','The workhorse oxford: buttoned collar, single chest pocket, softened finish.','shirts','Kingsford',1899,ARRAY['formal','oxford'],'{"fabric":"oxford cotton","collar":"button-down"}',4.7),
 ('linen-summer-shirt','Linen Summer Shirt','Breathable pure linen with a relaxed camp collar for hot afternoons.','shirts','Kingsford',2299,ARRAY['linen','summer'],'{"fabric":"100% linen","collar":"camp"}',4.4),
 ('flannel-check-shirt','Flannel Check Shirt','Brushed cotton flannel in a muted check, cut for layering.','shirts','Timber & Co',1999,ARRAY['flannel','winter'],'{"fabric":"brushed cotton"}',4.3),
 ('denim-work-shirt','Denim Work Shirt','10 oz washed denim with twin flap pockets and reinforced seams.','shirts','Timber & Co',2499,ARRAY['denim','rugged'],'{"fabric":"10oz denim"}',4.5),
 ('slim-formal-shirt','Slim Formal Shirt','Wrinkle-resistant twill with a cutaway collar, sharp enough for interviews.','shirts','Kingsford',1799,ARRAY['formal','office'],'{"fabric":"twill","fit":"slim"}',4.2),
 ('everyday-runner','Everyday Runner','A cushioned daily trainer with a breathable knit upper and 8 mm drop.','shoes','Kinetiq',4499,ARRAY['running','cushioned'],'{"drop":"8mm","weight":"260g"}',4.6),
 ('court-classic-sneaker','Court Classic Sneaker','Full-grain leather court shoe with a vulcanised rubber sole.','shoes','Alcove',3999,ARRAY['sneaker','leather'],'{"upper":"leather","sole":"vulcanised rubber"}',4.5),
 ('trail-grip-shoe','Trail Grip Shoe','Aggressive 5 mm lugs and a rock plate for wet, broken ground.','shoes','Kinetiq',5999,ARRAY['trail','outdoor'],'{"lug":"5mm","feature":"rock plate"}',4.4),
 ('derby-formal-shoe','Derby Formal Shoe','Hand-finished calf leather derby on a leather welted sole.','shoes','Kingsford',6999,ARRAY['formal','leather'],'{"construction":"welted"}',4.7),
 ('canvas-slip-on','Canvas Slip-On','Lightweight cotton canvas slip-ons with a padded footbed.','shoes','Northloom',1999,ARRAY['casual','canvas'],'{"upper":"canvas"}',4.0),
 ('nimbus-14-ultrabook','Nimbus 14 Ultrabook','A 1.1 kg magnesium ultrabook with a 14-inch 2.8K OLED display and 18-hour battery. Ideal for students who write code on the move.','laptops','Nimbus',74999,ARRAY['ultrabook','portable','programming'],'{"cpu":"Core Ultra 7","ram":"16GB","storage":"512GB SSD","display":"14 inch 2.8K OLED","weight":"1.1kg"}',4.7),
 ('nimbus-13-air','Nimbus 13 Air','Fanless 13-inch laptop, 16 GB RAM and a silent chassis. Comfortable for full-day coding at a budget.','laptops','Nimbus',58999,ARRAY['budget','programming','light'],'{"cpu":"Core Ultra 5","ram":"16GB","storage":"512GB SSD","display":"13.3 inch IPS","weight":"1.0kg"}',4.5),
 ('forge-15-creator','Forge 15 Creator','Colour-accurate 15.6-inch 4K panel with a discrete GPU for editing and 3D work.','laptops','Forge',96999,ARRAY['creator','gpu'],'{"cpu":"Ryzen 9","ram":"32GB","storage":"1TB SSD","gpu":"RTX 4060"}',4.6),
 ('forge-16-gaming','Forge 16 Gaming','165 Hz QHD panel, vapour-chamber cooling and a full-size RGB keyboard.','laptops','Forge',124999,ARRAY['gaming','high-refresh'],'{"cpu":"Core i9","ram":"32GB","gpu":"RTX 4070","display":"16 inch QHD 165Hz"}',4.5),
 ('civic-14-student','Civic 14 Student','A dependable 14-inch machine for notes, browsing and light development work.','laptops','Civic',42999,ARRAY['student','budget','programming'],'{"cpu":"Core i5","ram":"16GB","storage":"512GB SSD"}',4.2),
 ('civic-15-business','Civic 15 Business','Spill-resistant keyboard, fingerprint reader and a full port selection.','laptops','Civic',66999,ARRAY['business','office'],'{"cpu":"Core i7","ram":"16GB","storage":"1TB SSD"}',4.3),
 ('halo-anc-over-ear','Halo ANC Over-Ear','Adaptive noise cancelling, 40-hour battery and memory-foam earcups.','headphones','Halo',18999,ARRAY['anc','over-ear','wireless'],'{"battery":"40h","anc":"adaptive","codec":"LDAC"}',4.7),
 ('halo-studio-monitor','Halo Studio Monitor','Wired open-back reference headphones with a flat response curve.','headphones','Halo',12999,ARRAY['studio','wired'],'{"type":"open-back","impedance":"32 ohm"}',4.6),
 ('pulse-buds-pro','Pulse Buds Pro','Compact true-wireless buds with hybrid ANC and wireless charging.','headphones','Pulse',7999,ARRAY['tws','anc'],'{"battery":"8h + 24h case","anc":"hybrid"}',4.4),
 ('pulse-buds-lite','Pulse Buds Lite','Everyday true-wireless buds with a secure fit and IPX5 sweat resistance.','headphones','Pulse',2999,ARRAY['tws','budget'],'{"battery":"6h + 18h case","rating":"IPX5"}',4.1),
 ('halo-sport-neckband','Halo Sport Neckband','Magnetic neckband earphones tuned for running, 20-hour battery.','headphones','Halo',3499,ARRAY['sports','neckband'],'{"battery":"20h","rating":"IPX6"}',4.0),
 ('mech-65-keyboard','Mech 65 Keyboard','Hot-swappable 65% mechanical keyboard with gasket mounting and PBT keycaps.','accessories','Keyforge',8999,ARRAY['keyboard','mechanical'],'{"layout":"65%","switches":"hot-swap"}',4.8),
 ('canvas-laptop-tote','Canvas Laptop Tote','Waxed canvas tote with a padded 16-inch laptop sleeve.','accessories','Timber & Co',3499,ARRAY['bag','laptop'],'{"fits":"16 inch"}',4.3),
 ('gan-100w-charger','GaN 100W Charger','Three-port GaN charger that runs a laptop and two phones at once.','accessories','Voltcraft',4299,ARRAY['charger','usb-c'],'{"output":"100W","ports":"2C+1A"}',4.5)
) AS v(slug,name,description,cat,brand,price,tags,specs,rating)
JOIN public.categories c ON c.slug = v.cat;

INSERT INTO public.product_variants (product_id, sku, size, color, price, stock, low_stock_threshold)
SELECT p.id, upper(p.slug) || '-' || s.size || '-' || upper(col.color),
       s.size, col.color, p.base_price,
       (abs(hashtext(p.slug || s.size || col.color)) % 18) + 2, 4
FROM public.products p
JOIN public.categories c ON c.id = p.category_id AND c.slug IN ('t-shirts','shirts')
CROSS JOIN (VALUES ('S'),('M'),('L'),('XL')) AS s(size)
CROSS JOIN (VALUES ('Black'),('White'),('Navy')) AS col(color);

INSERT INTO public.product_variants (product_id, sku, size, color, price, stock, low_stock_threshold)
SELECT p.id, upper(p.slug) || '-' || s.size || '-' || upper(col.color),
       s.size, col.color, p.base_price,
       (abs(hashtext(p.slug || s.size || col.color)) % 12) + 1, 3
FROM public.products p
JOIN public.categories c ON c.id = p.category_id AND c.slug = 'shoes'
CROSS JOIN (VALUES ('7'),('8'),('9'),('10'),('11')) AS s(size)
CROSS JOIN (VALUES ('Black'),('White')) AS col(color);

INSERT INTO public.product_variants (product_id, sku, size, color, price, stock, low_stock_threshold)
SELECT p.id, upper(p.slug) || '-' || upper(col.color), NULL, col.color, p.base_price,
       (abs(hashtext(p.slug || col.color)) % 10) + 1, 3
FROM public.products p
JOIN public.categories c ON c.id = p.category_id AND c.slug IN ('laptops','headphones','accessories')
CROSS JOIN (VALUES ('Graphite'),('Silver')) AS col(color);

UPDATE public.product_variants v SET stock = 1
FROM public.products p WHERE p.id = v.product_id AND p.slug = 'mech-65-keyboard' AND v.color = 'Graphite';
UPDATE public.product_variants v SET stock = 2
FROM public.products p WHERE p.id = v.product_id AND p.slug = 'nimbus-14-ultrabook' AND v.color = 'Silver';