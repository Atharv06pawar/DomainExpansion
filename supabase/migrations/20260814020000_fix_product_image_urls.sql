-- Migration: Fix broken and duplicate product image URLs
-- Created: 2026-08-14
--
-- Fixes:
--   1. magsafe-power-bank: previous URL returned HTTP 404
--   2. minimalist-bomber-jacket: shared same Unsplash photo as corduroy-overshirt
--
-- All replacement URLs verified as HTTP 200 before insertion.

-- Fix 1: MagSafe Wireless Power Bank (USB-C wireless portable charger)
UPDATE public.products
SET image_url = 'https://images.unsplash.com/photo-1618478594486-c65b899c4936?w=800&auto=format&fit=crop&q=80'
WHERE slug = 'magsafe-power-bank';

-- Fix 2: Minimalist Bomber Jacket (satin flight bomber jacket — unique image)
UPDATE public.products
SET image_url = 'https://images.unsplash.com/photo-1520975954732-35dd22299614?w=800&auto=format&fit=crop&q=80'
WHERE slug = 'minimalist-bomber-jacket';
