/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { uploadProductImage } from "@/lib/supabase/storage";
import { Edit3, Plus, RefreshCw, Save, Trash2, X } from "lucide-react";

import {
  adminCatalogService,
  type AdminCategory,
  type AdminProduct,
  type ProductVariantInput,
} from "@/features/storefront/api/admin-catalog.service";

type VariantDraft = { size: string; enabled: boolean; price: string; compare_at_price: string; stock: string; sku: string; sort_order: number };

const SIZE_PRESETS = {
  adult: ["XS", "S", "M", "L", "XL", "XXL"],
  kids: ["2Y", "4Y", "6Y", "8Y", "10Y", "12Y"],
} as const;

const makeVariantDrafts = (
  group: "adult" | "kids",
  basePrice: string,
  baseCompare: string,
  baseSku: string,
  stockTotal = 0,
): VariantDraft[] => {
  const sizes = SIZE_PRESETS[group];
  const base = Number(basePrice) || 0;
  const compare = baseCompare.trim() ? Number(baseCompare) : null;
  const deltas = group === "adult" ? [0, 0, 0, 2, 4, 6] : [0, 0, 0, 0, 0, 0];
  return sizes.map((size, index) => ({
    size, enabled: true,
    price: (base + deltas[index]).toFixed(2),
    compare_at_price: compare === null ? "" : (compare + deltas[index]).toFixed(2),
    stock: String(Math.floor(stockTotal / sizes.length) + (index < stockTotal % sizes.length ? 1 : 0)),
    sku: baseSku.trim() ? `${baseSku.trim()}-${size.replace(/\\s/g, "")}` : "",
    sort_order: index + 1,
  }));
};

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
  const [sizeGroup, setSizeGroup] = useState<"adult" | "kids">("adult");
  const [variantDrafts, setVariantDrafts] = useState<VariantDraft[]>(makeVariantDrafts("adult", "", "", "", 0));
  const [loadingVariants, setLoadingVariants] = useState(false);
  const [isVariantsModalOpen, setIsVariantsModalOpen] = useState(false);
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

  const startProductEdit = async (product: AdminProduct) => {
    setEditingProduct(product.id);
    setSelectedImage(null); setImagePreview(null);
    setLoadingVariants(true);
    const inferredGroup = product.category_id && categories.find((category) => category.id === product.category_id)?.slug === "kids" ? "kids" : "adult";
    setSizeGroup(inferredGroup);
    try {
      const existingVariants = await adminCatalogService.getProductVariants(product.id);
      if (existingVariants.length) {
        setVariantDrafts(existingVariants.map((variant) => ({
          size: variant.size, enabled: variant.is_active,
          price: String(variant.price),
          compare_at_price: variant.compare_at_price == null ? "" : String(variant.compare_at_price),
          stock: String(variant.stock), sku: variant.sku ?? "", sort_order: variant.sort_order,
        })));
      } else {
        setVariantDrafts(makeVariantDrafts(inferredGroup, String(product.price), product.compare_at_price == null ? "" : String(product.compare_at_price), product.sku ?? "", product.stock));
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load product sizes.");
    } finally { setLoadingVariants(false); }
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

  const resetProduct = () => {
    setEditingProduct(null);
    setProductDraft(emptyProduct);
    setSelectedImage(null);
    setImagePreview(null);
    setSizeGroup("adult");
    setVariantDrafts(makeVariantDrafts("adult", "", "", "", 0));
  };

  const saveProduct = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canManageProducts) return;
    const enabledVariants = variantDrafts.filter((variant) => variant.enabled);
    const lowestPricedVariant = [...enabledVariants].sort((a, b) => Number(a.price) - Number(b.price))[0];
    const price = lowestPricedVariant ? Number(lowestPricedVariant.price) : Number(productDraft.price);
    const stock = enabledVariants.reduce((sum, variant) => sum + Number(variant.stock || 0), 0);
    const compare = lowestPricedVariant?.compare_at_price.trim()
      ? Number(lowestPricedVariant.compare_at_price)
      : null;
    const invalidVariant = enabledVariants.some((variant) => {
      const variantPrice = Number(variant.price);
      const variantCompare = variant.compare_at_price.trim() ? Number(variant.compare_at_price) : null;
      return !Number.isFinite(variantPrice) || variantPrice < 0 ||
        !Number.isInteger(Number(variant.stock)) || Number(variant.stock) < 0 ||
        (variantCompare !== null && (!Number.isFinite(variantCompare) || variantCompare < variantPrice));
    });
    if (!productDraft.name.trim() || !productDraft.slug.trim() || !Number.isFinite(price) || price < 0 || !Number.isInteger(stock) || stock < 0 || enabledVariants.length === 0 || invalidVariant) {
      setError("Add at least one size. Check each enabled size: price and stock must be valid, and compare-at price cannot be lower than its price.");
      return;
    }
    setSaving(true); setError(""); setNotice("");
    try {
      const uploadedImageUrl = selectedImage ? await uploadProductImage(selectedImage) : productDraft.image_url.trim();
      const productId = await adminCatalogService.saveProduct({
        name: productDraft.name.trim(), slug: slugify(productDraft.slug),
        description: productDraft.description.trim(), sku: productDraft.sku.trim() || null,
        category_id: productDraft.category_id || null, price, compare_at_price: compare,
        stock, image_url: uploadedImageUrl || null,
        is_active: productDraft.is_active, is_featured: productDraft.is_featured,
      }, editingProduct ?? undefined);
      const variantsToSave: ProductVariantInput[] = enabledVariants.map((variant) => ({
        size: variant.size,
        sku: variant.sku.trim() || null,
        price: Number(variant.price),
        compare_at_price: variant.compare_at_price.trim() ? Number(variant.compare_at_price) : null,
        stock: Number(variant.stock),
        sort_order: variant.sort_order,
        is_active: true,
      }));
      await adminCatalogService.saveProductVariants(productId, variantsToSave);
      resetProduct(); await load(); setNotice("Product and size variants saved successfully.");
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
            <div><label className={labelClass} htmlFor="product-category">Category</label><select id="product-category" className={inputClass} value={productDraft.category_id} onChange={(e) => {
              const categoryId = e.target.value;
              setProductDraft(d => ({...d,category_id:categoryId}));
              if (!editingProduct) {
                const nextGroup = categories.find(category => category.id === categoryId)?.slug === "kids" ? "kids" : "adult";
                setSizeGroup(nextGroup);
                setVariantDrafts(makeVariantDrafts(nextGroup, productDraft.price, productDraft.compare_at_price, productDraft.sku, 0));
              }
            }}><option value="">Uncategorized</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div className="grid grid-cols-2 gap-3"><div><label className={labelClass} htmlFor="product-price">Starting price *</label><input id="product-price" type="number" min="0" step="0.01" required className={inputClass} value={productDraft.price} onChange={(e) => {
              const nextPrice = e.target.value;
              setProductDraft(d => ({...d,price:nextPrice}));
              if (!editingProduct) setVariantDrafts(makeVariantDrafts(sizeGroup, nextPrice, productDraft.compare_at_price, productDraft.sku, 0));
            }}/></div><div><label className={labelClass} htmlFor="product-compare">Starting compare at</label><input id="product-compare" type="number" min="0" step="0.01" className={inputClass} value={productDraft.compare_at_price} onChange={(e) => {
              const nextCompare = e.target.value;
              setProductDraft(d => ({...d,compare_at_price:nextCompare}));
              if (!editingProduct) setVariantDrafts(makeVariantDrafts(sizeGroup, productDraft.price, nextCompare, productDraft.sku, 0));
            }}/></div></div>
            {editingProduct && <p className="-mt-2 text-xs text-gray-500">On existing products, storefront pricing and inventory are taken from the active size variants below. These starting values are only used when creating a product.</p>}
            <div><label className={labelClass} htmlFor="product-sku">Base SKU</label><input id="product-sku" className={inputClass} value={productDraft.sku} onChange={(e) => {
              const nextSku = e.target.value;
              setProductDraft(d => ({...d,sku:nextSku}));
              setVariantDrafts(current => current.map(variant => ({...variant, sku: nextSku.trim() ? `${nextSku.trim()}-${variant.size.replace(/\\s/g, "")}` : ""})));
            }}/></div>
            <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-700">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Size variants</h3>
                  <p className="mt-1 text-xs text-gray-500">{variantDrafts.filter((variant) => variant.enabled).length} sizes enabled · {variantDrafts.filter((variant) => variant.enabled).reduce((sum, variant) => sum + (Number(variant.stock) || 0), 0)} units in stock</p>
                  <p className="mt-1 text-xs text-gray-500">Set a separate price, compare-at price, stock and SKU for each size.</p>
                </div>
                <button type="button" onClick={() => setIsVariantsModalOpen(true)} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-800 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-950 dark:text-white dark:hover:bg-gray-800">
                  Edit sizes <Edit3 size={15}/>
                </button>
              </div>
            </div>
            {isVariantsModalOpen && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-3 backdrop-blur-sm sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) setIsVariantsModalOpen(false); }}>
              <section role="dialog" aria-modal="true" aria-labelledby="size-variants-title" className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-gray-900">
                <header className="flex items-start justify-between gap-4 border-b border-gray-100 px-5 py-4 dark:border-gray-800 sm:px-6">
                  <div><h2 id="size-variants-title" className="text-lg font-semibold text-gray-900 dark:text-white">Manage size variants</h2><p className="mt-1 text-sm text-gray-500">Configure availability, pricing and inventory for each size.</p></div>
                  <button type="button" onClick={() => setIsVariantsModalOpen(false)} aria-label="Close size variants" className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-gray-800 dark:hover:text-white"><X size={18}/></button>
                </header>
                <div className="space-y-4 overflow-y-auto p-5 sm:p-6">
                  <div className="max-w-xs"><label className={labelClass} htmlFor="size-group">Size set</label><select id="size-group" className={inputClass} value={sizeGroup} onChange={(event) => {
                    const nextGroup = event.target.value as "adult" | "kids";
                    setSizeGroup(nextGroup);
                    setVariantDrafts(makeVariantDrafts(nextGroup, productDraft.price, productDraft.compare_at_price, productDraft.sku, 0));
                  }}><option value="adult">Men / Women (XS–XXL)</option><option value="kids">Kids (2Y–12Y)</option></select></div>
                  {loadingVariants ? <p className="py-8 text-center text-sm text-gray-500">Loading saved sizes…</p> : <div className="grid gap-3 md:grid-cols-2">
                    {variantDrafts.map((variant, index) => <div key={variant.size} className={`rounded-xl border p-3 transition ${variant.enabled ? "border-gray-200 bg-gray-50/70 dark:border-gray-700 dark:bg-gray-800/40" : "border-dashed border-gray-200 opacity-70 dark:border-gray-700"}`}>
                      <label className="mb-3 inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-gray-900 dark:text-white"><input type="checkbox" checked={variant.enabled} onChange={(event) => setVariantDrafts(current => current.map((item, i) => i === index ? {...item, enabled:event.target.checked} : item))}/>{variant.size}<span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${variant.enabled ? "bg-emerald-100 text-emerald-700" : "bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-300"}`}>{variant.enabled ? "Enabled" : "Disabled"}</span></label>
                      {variant.enabled && <div className="grid grid-cols-2 gap-3">
                        <div><label className={labelClass}>Price *</label><input aria-label={`${variant.size} price`} type="number" min="0" step="0.01" className={inputClass} value={variant.price} onChange={event => setVariantDrafts(current => current.map((item,i) => i === index ? {...item,price:event.target.value} : item))}/></div>
                        <div><label className={labelClass}>Compare at</label><input aria-label={`${variant.size} compare at`} type="number" min="0" step="0.01" className={inputClass} value={variant.compare_at_price} onChange={event => setVariantDrafts(current => current.map((item,i) => i === index ? {...item,compare_at_price:event.target.value} : item))}/></div>
                        <div><label className={labelClass}>Stock *</label><input aria-label={`${variant.size} stock`} type="number" min="0" step="1" className={inputClass} value={variant.stock} onChange={event => setVariantDrafts(current => current.map((item,i) => i === index ? {...item,stock:event.target.value} : item))}/></div>
                        <div><label className={labelClass}>SKU</label><input aria-label={`${variant.size} SKU`} className={inputClass} value={variant.sku} onChange={event => setVariantDrafts(current => current.map((item,i) => i === index ? {...item,sku:event.target.value} : item))}/></div>
                      </div>}
                    </div>)}
                  </div>}
                </div>
                <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 px-5 py-4 dark:border-gray-800 sm:px-6">
                  <p className="text-xs text-gray-500">Total stock: <strong className="text-gray-800 dark:text-gray-200">{variantDrafts.filter(v => v.enabled).reduce((sum,v) => sum + (Number(v.stock) || 0), 0)}</strong></p>
                  <button type="button" onClick={() => setIsVariantsModalOpen(false)} className="rounded-xl bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-700 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-200">Done</button>
                </footer>
              </section>
            </div>}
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
            <button disabled={saving || loadingVariants} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gray-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-gray-700 disabled:opacity-50 dark:bg-white dark:text-gray-900"><Save size={16}/>{saving ? "Saving…" : editingProduct ? "Save changes" : "Create product"}</button>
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
