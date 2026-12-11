"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { uploadProductImage } from "@/lib/supabase/storage";
import { Edit3, Plus, RefreshCw, Save, Trash2, X } from "lucide-react";

import {
  adminCatalogService,
  type AdminCategory,
  type AdminProduct,
} from "@/features/storefront/api/admin-catalog.service";

type Props = {
  canManageProducts: boolean;
  canManageCategories: boolean;
  canReadProducts: boolean;
  canReadCategories: boolean;
  initialTab?: "products" | "categories";
};

type ProductDraft = {
  name: string;
  slug: string;
  description: string;
  sku: string;
  category_id: string;
  price: string;
  compare_at_price: string;
  stock: string;
  image_url: string;
  is_active: boolean;
  is_featured: boolean;
};

const emptyProduct: ProductDraft = {
  name: "", slug: "", description: "", sku: "", category_id: "",
  price: "", compare_at_price: "", stock: "0", image_url: "",
  is_active: false, is_featured: false,
};

const slugify = (value: string) =>
  value.toLowerCase().trim().normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const inputClass = "w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-gray-500 focus:ring-2 focus:ring-gray-100 dark:border-gray-700 dark:bg-gray-950 dark:text-white dark:focus:ring-gray-800";
const labelClass = "mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300";

export default function ProductsManagement({
  canManageProducts,
  canManageCategories,
  canReadProducts,
  canReadCategories,
  initialTab = "products",
}: Props) {
  const [tab, setTab] = useState(initialTab);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editingProduct, setEditingProduct] = useState<string | null>(null);
  const [productDraft, setProductDraft] = useState<ProductDraft>(emptyProduct);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [categoryDraft, setCategoryDraft] = useState({ name: "", slug: "", description: "", image_url: "", is_active: true, sort_order: "0" });

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [nextProducts, nextCategories] = await Promise.all([
        adminCatalogService.getProducts(),
        adminCatalogService.getCategories(),
      ]);
      setProducts(nextProducts);
      setCategories(nextCategories);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load catalog data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);
  useEffect(() => () => { if (imagePreview) URL.revokeObjectURL(imagePreview); }, [imagePreview]);

  const categoryNames = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories],
  );

  const startProductEdit = (product: AdminProduct) => {
    setEditingProduct(product.id);
    setSelectedImage(null); setImagePreview(null);
    setProductDraft({
      name: product.name, slug: product.slug, description: product.description,
      sku: product.sku ?? "", category_id: product.category_id ?? "",
      price: String(product.price), compare_at_price: product.compare_at_price == null ? "" : String(product.compare_at_price),
      stock: String(product.stock), image_url: product.image_url ?? "",
      is_active: product.is_active, is_featured: product.is_featured,
    });
    setTab("products");
    setNotice("");
  };

  const resetProduct = () => { setEditingProduct(null); setProductDraft(emptyProduct); setSelectedImage(null); setImagePreview(null); };

  const saveProduct = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canManageProducts) return;
    const price = Number(productDraft.price);
    const stock = Number(productDraft.stock);
    const compare = productDraft.compare_at_price.trim() ? Number(productDraft.compare_at_price) : null;
    if (!productDraft.name.trim() || !productDraft.slug.trim() || !Number.isFinite(price) || price < 0 || !Number.isInteger(stock) || stock < 0 || (compare !== null && (!Number.isFinite(compare) || compare < price))) {
      setError("Check the required fields. Price and stock must be valid; compare-at price cannot be lower than price.");
      return;
    }
    setSaving(true); setError(""); setNotice("");
    try {
      const uploadedImageUrl = selectedImage ? await uploadProductImage(selectedImage) : productDraft.image_url.trim();
      await adminCatalogService.saveProduct({
        name: productDraft.name.trim(), slug: slugify(productDraft.slug),
        description: productDraft.description.trim(), sku: productDraft.sku.trim() || null,
        category_id: productDraft.category_id || null, price, compare_at_price: compare,
        stock, image_url: uploadedImageUrl || null,
        is_active: productDraft.is_active, is_featured: productDraft.is_featured,
      }, editingProduct ?? undefined);
      resetProduct(); await load(); setNotice("Product saved successfully.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save product. Check the slug and SKU for duplicates.");
    } finally { setSaving(false); }
  };

  const removeProduct = async (product: AdminProduct) => {
    if (!canManageProducts || !window.confirm(`Delete “${product.name}” permanently?`)) return;
    setError(""); setNotice("");
    try { await adminCatalogService.deleteProduct(product.id); await load(); setNotice("Product deleted."); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not delete product."); }
  };

  const startCategoryEdit = (category: AdminCategory) => {
    setEditingCategory(category.id);
    setCategoryDraft({ name: category.name, slug: category.slug, description: category.description ?? "", image_url: category.image_url ?? "", is_active: category.is_active, sort_order: String(category.sort_order) });
  };

  const resetCategory = () => { setEditingCategory(null); setCategoryDraft({ name: "", slug: "", description: "", image_url: "", is_active: true, sort_order: "0" }); };

  const saveCategory = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canManageCategories) return;
    if (!categoryDraft.name.trim() || !categoryDraft.slug.trim() || !Number.isInteger(Number(categoryDraft.sort_order))) {
      setError("Category name, slug and a whole-number sort order are required."); return;
    }
    setSaving(true); setError(""); setNotice("");
    try {
      await adminCatalogService.saveCategory({
        name: categoryDraft.name.trim(), slug: slugify(categoryDraft.slug),
        description: categoryDraft.description.trim() || null,
        image_url: categoryDraft.image_url.trim() || null,
        is_active: categoryDraft.is_active, sort_order: Number(categoryDraft.sort_order),
      }, editingCategory ?? undefined);
      resetCategory(); await load(); setNotice("Category saved successfully.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save category. The slug may already exist.");
    } finally { setSaving(false); }
  };

  const removeCategory = async (category: AdminCategory) => {
    if (!canManageCategories || !window.confirm(`Delete category “${category.name}”? Products in it will remain uncategorized.`)) return;
    setError(""); setNotice("");
    try { await adminCatalogService.deleteCategory(category.id); await load(); setNotice("Category deleted."); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not delete category."); }
  };

  return (
    <section className="w-full space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-400">Store management</p><h1 className="mt-2 text-2xl font-semibold text-gray-900 dark:text-white">Catalog</h1><p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Manage the products and categories shown in your storefront.</p></div>
        <button type="button" onClick={() => void load()} className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800"><RefreshCw size={15}/> Refresh</button>
      </div>

      <div className="flex gap-2 border-b border-gray-200 dark:border-gray-800">
        {(canReadProducts || canManageProducts) && <button type="button" onClick={() => setTab("products")} className={`border-b-2 px-4 py-3 text-sm font-medium ${tab === "products" ? "border-gray-900 text-gray-900 dark:border-white dark:text-white" : "border-transparent text-gray-500"}`}>Products ({products.length})</button>}
        {(canReadCategories || canManageCategories) && <button type="button" onClick={() => setTab("categories")} className={`border-b-2 px-4 py-3 text-sm font-medium ${tab === "categories" ? "border-gray-900 text-gray-900 dark:border-white dark:text-white" : "border-transparent text-gray-500"}`}>Categories ({categories.length})</button>}
      </div>

      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {notice && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}
      {loading ? <div className="rounded-2xl border border-gray-200 p-10 text-center text-sm text-gray-500 dark:border-gray-800">Loading catalog…</div> : null}

      {!loading && tab === "products" && (canReadProducts || canManageProducts) && (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.8fr)]">
          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-gray-800"><h2 className="font-semibold text-gray-900 dark:text-white">Product list</h2><span className="text-xs text-gray-500">{products.length} total</span></div>
            {products.length === 0 ? <p className="p-8 text-center text-sm text-gray-500">No products yet. Add your first product using the form.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-800/60"><tr><th className="px-4 py-3">Product</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Price</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Actions</th></tr></thead><tbody className="divide-y divide-gray-100 dark:divide-gray-800">{products.map((product) => <tr key={product.id}><td className="px-4 py-3"><p className="font-medium text-gray-900 dark:text-white">{product.name}</p><p className="mt-0.5 text-xs text-gray-500">{product.slug}</p></td><td className="px-4 py-3 text-gray-600 dark:text-gray-300">{product.category_id ? categoryNames.get(product.category_id) ?? "—" : "—"}</td><td className="px-4 py-3 text-gray-700 dark:text-gray-200">${Number(product.price).toFixed(2)}</td><td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs ${product.is_active ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-600"}`}>{product.is_active ? "Active" : "Draft"}</span>{product.is_featured && <span className="ml-1 rounded-full bg-amber-50 px-2 py-1 text-xs text-amber-700">Featured</span>}</td><td className="px-4 py-3"><div className="flex items-center gap-2">{canManageProducts && <><button type="button" onClick={() => startProductEdit(product)} aria-label={`Edit ${product.name}`} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-gray-800"><Edit3 size={15}/></button><button type="button" onClick={() => void removeProduct(product)} aria-label={`Delete ${product.name}`} className="rounded-lg p-2 text-red-500 hover:bg-red-50"><Trash2 size={15}/></button></>}</div></td></tr>)}</tbody></table></div>}
          </div>

          {canManageProducts ? <form onSubmit={saveProduct} className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center justify-between"><h2 className="font-semibold text-gray-900 dark:text-white">{editingProduct ? "Edit product" : "Add a product"}</h2>{editingProduct && <button type="button" onClick={resetProduct} aria-label="Cancel editing" className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"><X size={17}/></button>}</div>
            <div><label className={labelClass} htmlFor="product-name">Name *</label><input id="product-name" required maxLength={160} className={inputClass} value={productDraft.name} onChange={(e) => setProductDraft(d => ({...d, name:e.target.value, slug: editingProduct ? d.slug : slugify(e.target.value)}))}/></div>
            <div><label className={labelClass} htmlFor="product-slug">URL slug *</label><input id="product-slug" required className={inputClass} value={productDraft.slug} onChange={(e) => setProductDraft(d => ({...d,slug:e.target.value}))}/></div>
            <div><label className={labelClass} htmlFor="product-description">Description</label><textarea id="product-description" rows={3} className={inputClass} value={productDraft.description} onChange={(e) => setProductDraft(d => ({...d,description:e.target.value}))}/></div>
            <div><label className={labelClass} htmlFor="product-category">Category</label><select id="product-category" className={inputClass} value={productDraft.category_id} onChange={(e) => setProductDraft(d => ({...d,category_id:e.target.value}))}><option value="">Uncategorized</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div className="grid grid-cols-2 gap-3"><div><label className={labelClass} htmlFor="product-price">Price *</label><input id="product-price" type="number" min="0" step="0.01" required className={inputClass} value={productDraft.price} onChange={(e) => setProductDraft(d => ({...d,price:e.target.value}))}/></div><div><label className={labelClass} htmlFor="product-compare">Compare at</label><input id="product-compare" type="number" min="0" step="0.01" className={inputClass} value={productDraft.compare_at_price} onChange={(e) => setProductDraft(d => ({...d,compare_at_price:e.target.value}))}/></div></div>
            <div className="grid grid-cols-2 gap-3"><div><label className={labelClass} htmlFor="product-stock">Stock *</label><input id="product-stock" type="number" min="0" step="1" required className={inputClass} value={productDraft.stock} onChange={(e) => setProductDraft(d => ({...d,stock:e.target.value}))}/></div><div><label className={labelClass} htmlFor="product-sku">SKU</label><input id="product-sku" className={inputClass} value={productDraft.sku} onChange={(e) => setProductDraft(d => ({...d,sku:e.target.value}))}/></div></div>
            <div className="space-y-3">
              <div><label className={labelClass} htmlFor="product-image">Image URL</label><input id="product-image" type="url" placeholder="https://…" className={inputClass} value={productDraft.image_url} onChange={(e) => { setSelectedImage(null); setImagePreview(null); setProductDraft(d => ({...d,image_url:e.target.value})); }}/></div>
              <div><label className={labelClass} htmlFor="product-image-file">Or upload image</label><input id="product-image-file" type="file" accept="image/jpeg,image/png,image/webp,image/gif" className={inputClass} onChange={(event) => {
                const file = event.target.files?.[0] ?? null;
                if (!file) { setSelectedImage(null); setImagePreview(null); return; }
                if (!["image/jpeg","image/png","image/webp","image/gif"].includes(file.type) || file.size > 5 * 1024 * 1024) {
                  setError("Choose a JPG, PNG, WEBP or GIF image up to 5 MB."); event.target.value = ""; return;
                }
                setError(""); setSelectedImage(file); setImagePreview(URL.createObjectURL(file)); setProductDraft(d => ({...d,image_url:""}));
              }}/><p className="mt-1 text-xs text-gray-500">JPG, PNG, WEBP or GIF · max 5 MB</p></div>
              {(imagePreview || productDraft.image_url) && <div className="relative h-40 w-full overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700">
                <Image src={imagePreview || productDraft.image_url} alt="Product image preview" fill unoptimized className="object-contain"/>
              </div>}
            </div>
            <div className="flex flex-wrap gap-5 text-sm"><label className="inline-flex items-center gap-2"><input type="checkbox" checked={productDraft.is_active} onChange={(e) => setProductDraft(d => ({...d,is_active:e.target.checked}))}/> Active (visible in store)</label><label className="inline-flex items-center gap-2"><input type="checkbox" checked={productDraft.is_featured} onChange={(e) => setProductDraft(d => ({...d,is_featured:e.target.checked}))}/> Featured</label></div>
            <button disabled={saving} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gray-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-gray-700 disabled:opacity-50 dark:bg-white dark:text-gray-900"><Save size={16}/>{saving ? "Saving…" : editingProduct ? "Save changes" : "Create product"}</button>
          </form> : <div className="rounded-2xl border border-dashed border-gray-300 p-6 text-sm text-gray-500 dark:border-gray-700">You have read-only access to products.</div>}
        </div>
      )}

      {!loading && tab === "categories" && (canReadCategories || canManageCategories) && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
            <div className="border-b border-gray-100 px-5 py-4 dark:border-gray-800"><h2 className="font-semibold text-gray-900 dark:text-white">Categories</h2></div>
            {categories.length === 0 ? <p className="p-8 text-center text-sm text-gray-500">No categories created yet.</p> : <div className="divide-y divide-gray-100 dark:divide-gray-800">{categories.map(category => <div key={category.id} className="flex items-center justify-between gap-3 px-5 py-4"><div className="min-w-0"><p className="font-medium text-gray-900 dark:text-white">{category.name}</p><p className="text-xs text-gray-500">{category.slug} · {category.is_active ? "Active" : "Inactive"}</p></div>{canManageCategories && <div className="flex shrink-0 gap-1"><button type="button" onClick={() => startCategoryEdit(category)} aria-label={`Edit ${category.name}`} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"><Edit3 size={15}/></button><button type="button" onClick={() => void removeCategory(category)} aria-label={`Delete ${category.name}`} className="rounded-lg p-2 text-red-500 hover:bg-red-50"><Trash2 size={15}/></button></div>}</div>)}</div>}
          </div>
          {canManageCategories ? <form onSubmit={saveCategory} className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"><div className="flex items-center justify-between"><h2 className="font-semibold text-gray-900 dark:text-white">{editingCategory ? "Edit category" : "Add a category"}</h2>{editingCategory && <button type="button" onClick={resetCategory} aria-label="Cancel editing" className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100"><X size={17}/></button>}</div><div><label className={labelClass} htmlFor="category-name">Name *</label><input id="category-name" required className={inputClass} value={categoryDraft.name} onChange={e => setCategoryDraft(d => ({...d,name:e.target.value,slug:editingCategory ? d.slug : slugify(e.target.value)}))}/></div><div><label className={labelClass} htmlFor="category-slug">Slug *</label><input id="category-slug" required className={inputClass} value={categoryDraft.slug} onChange={e => setCategoryDraft(d => ({...d,slug:e.target.value}))}/></div><div><label className={labelClass} htmlFor="category-description">Description</label><textarea id="category-description" rows={2} className={inputClass} value={categoryDraft.description} onChange={e => setCategoryDraft(d => ({...d,description:e.target.value}))}/></div><div><label className={labelClass} htmlFor="category-image">Image URL</label><input id="category-image" type="url" className={inputClass} value={categoryDraft.image_url} onChange={e => setCategoryDraft(d => ({...d,image_url:e.target.value}))}/></div><div><label className={labelClass} htmlFor="category-order">Sort order</label><input id="category-order" type="number" step="1" className={inputClass} value={categoryDraft.sort_order} onChange={e => setCategoryDraft(d => ({...d,sort_order:e.target.value}))}/></div><label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={categoryDraft.is_active} onChange={e => setCategoryDraft(d => ({...d,is_active:e.target.checked}))}/> Active (visible in store)</label><button disabled={saving} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gray-900 px-4 py-3 text-sm font-semibold text-white hover:bg-gray-700 disabled:opacity-50 dark:bg-white dark:text-gray-900"><Plus size={16}/>{saving ? "Saving…" : editingCategory ? "Save changes" : "Create category"}</button></form> : <div className="rounded-2xl border border-dashed border-gray-300 p-6 text-sm text-gray-500 dark:border-gray-700">You have read-only access to categories.</div>}
        </div>
      )}
    </section>
  );
}
