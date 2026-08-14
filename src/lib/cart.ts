import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/use-auth";

export type CartLine = {
  id: string;
  qty: number;
  variant_id: string;
  price: number;
  stock: number;
  size: string | null;
  color: string | null;
  product_name: string;
  product_slug: string;
  image_url?: string | null;
};

async function ensureCart(userId: string) {
  const { data } = await supabase.from("carts").select("id").eq("user_id", userId).maybeSingle();
  if (data?.id) return data.id;
  const { data: created, error } = await supabase
    .from("carts")
    .insert({ user_id: userId })
    .select("id")
    .single();
  if (error) throw error;
  return created.id;
}

export function useCart() {
  const { user } = useAuth();
  const userId = user?.id;

  return useQuery({
    queryKey: ["cart", userId],
    enabled: Boolean(userId),
    queryFn: async (): Promise<CartLine[]> => {
      const cartId = await ensureCart(userId!);
      const { data, error } = await supabase
        .from("cart_items")
        .select(
          "id, qty, variant_id, product_variants(price, stock, size, color, products(name, slug, image_url))",
        )
        .eq("cart_id", cartId)
        .order("created_at");
      if (error) throw error;
      return (data ?? []).map((row) => {
        const v = row.product_variants as unknown as {
          price: number;
          stock: number;
          size: string | null;
          color: string | null;
          products: { name: string; slug: string; image_url: string | null };
        };
        return {
          id: row.id,
          qty: row.qty,
          variant_id: row.variant_id,
          price: Number(v.price),
          stock: v.stock,
          size: v.size,
          color: v.color,
          product_name: v.products.name,
          product_slug: v.products.slug,
          image_url: v.products.image_url ?? null,
        };
      });
    },
  });
}

export function useCartMutations() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ["cart", user?.id] });

  const add = useMutation({
    mutationFn: async ({ variantId, qty = 1 }: { variantId: string; qty?: number }) => {
      if (!user) throw new Error("Please sign in first.");
      const cartId = await ensureCart(user.id);
      const { data: existing } = await supabase
        .from("cart_items")
        .select("id, qty")
        .eq("cart_id", cartId)
        .eq("variant_id", variantId)
        .maybeSingle();
      if (existing) {
        const { error } = await supabase
          .from("cart_items")
          .update({ qty: existing.qty + qty })
          .eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("cart_items")
          .insert({ cart_id: cartId, variant_id: variantId, qty });
        if (error) throw error;
      }
    },
    onSuccess: invalidate,
  });

  const setQty = useMutation({
    mutationFn: async ({ id, qty }: { id: string; qty: number }) => {
      if (qty <= 0) {
        const { error } = await supabase.from("cart_items").delete().eq("id", id);
        if (error) throw error;
        return;
      }
      const { error } = await supabase.from("cart_items").update({ qty }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("cart_items").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  return { add, setQty, remove };
}

export function cartTotal(lines: CartLine[] | undefined) {
  return (lines ?? []).reduce((sum, l) => sum + l.price * l.qty, 0);
}
