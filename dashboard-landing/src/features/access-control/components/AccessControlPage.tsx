"use client";

import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  Check,
  LoaderCircle,
  LockKeyhole,
  ShieldCheck,
  Users,
} from "lucide-react";

import {
  accessControlService,
  type AccessPermission,
} from "@/features/access-control/api/access-control.service";

const groupLabels: Record<string, string> = {
  categories: "Categories",
  products: "Products",
  product_images: "Product images",
  customers: "Customers",
  orders: "Orders",
  storefront: "Storefront content",
  settings: "Store settings",
  roles: "Role visibility",
};

const groupDescriptions: Record<string, string> = {
  categories: "Control access to the product category catalog.",
  products: "Control product catalog visibility and maintenance.",
  product_images: "Control product media and image records.",
  customers: "Control access to customer profile records.",
  orders: "Control access to orders and order items.",
  storefront: "Control published and unpublished storefront content.",
  settings: "Control store configuration access.",
  roles: "Allow the Admin role to view role and permission definitions.",
};

function permissionAction(permission: AccessPermission) {
  if (permission.code.endsWith(".manage")) return "Manage";
  if (permission.code.endsWith(".read")) return "View";
  return "Access";
}

function PermissionRow({
  permission,
  enabled,
  disabled,
  onToggle,
}: {
  permission: AccessPermission;
  enabled: boolean;
  disabled: boolean;
  onToggle: (enabled: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-t border-gray-100 py-4 first:border-t-0 dark:border-gray-800">
      <div className="min-w-0">
        <p className="text-sm font-medium text-gray-800 dark:text-gray-100">
          {permission.name}
        </p>
        {permission.description && (
          <p className="mt-1 max-w-2xl text-xs leading-5 text-gray-500 dark:text-gray-400">
            {permission.description}
          </p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-label={`Grant ${permission.name} to the Admin role`}
        disabled={disabled}
        onClick={() => onToggle(!enabled)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
          enabled ? "bg-brand-600" : "bg-gray-300 dark:bg-gray-700"
        }`}
      >
        <span
          className={`inline-flex h-5 w-5 transform items-center justify-center rounded-full bg-white shadow-sm transition-transform ${
            enabled ? "translate-x-[22px]" : "translate-x-0.5"
          }`}
        >
          {enabled && <Check className="h-3 w-3 text-brand-600" />}
        </span>
      </button>
    </div>
  );
}

export default function AccessControlPage() {
  const queryClient = useQueryClient();
  const accessQuery = useQuery({
    queryKey: ["admin-access-control"],
    queryFn: accessControlService.getAccessControlData,
    staleTime: 30_000,
  });

  const permissionMutation = useMutation({
    mutationFn: ({
      permissionCode,
      enabled,
    }: {
      permissionCode: string;
      enabled: boolean;
    }) =>
      accessControlService.setAdminPermission(permissionCode, enabled),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["admin-access-control"],
      });
    },
  });

  const groups = useMemo(() => {
    const grouped = new Map<string, AccessPermission[]>();
    for (const permission of accessQuery.data?.permissions ?? []) {
      const group = permission.code.split(".")[0];
      grouped.set(group, [...(grouped.get(group) ?? []), permission]);
    }
    return [...grouped.entries()];
  }, [accessQuery.data?.permissions]);

  const assigned = new Set(accessQuery.data?.assignedPermissionCodes ?? []);
  const members = accessQuery.data?.members ?? [];

  return (
    <div className="mx-auto w-full max-w-6xl space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-brand-600">
            <ShieldCheck className="h-4 w-4" />
            Super Admin workspace
          </div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-gray-900 dark:text-white">
            Access control
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500 dark:text-gray-400">
            Configure the capabilities available to Admin accounts. These
            permissions are enforced by Supabase Row Level Security, not only
            by the dashboard interface.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
          <LockKeyhole className="h-4 w-4" />
          Super Admin only
        </div>
      </header>

      {permissionMutation.isError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            The permission could not be updated. Your current access policy may
            have rejected the change. Please refresh and try again.
          </span>
        </div>
      )}

      {accessQuery.isPending && (
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-gray-200 bg-white p-12 text-sm text-gray-500 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400">
          <LoaderCircle className="h-5 w-5 animate-spin" />
          Loading access configuration…
        </div>
      )}

      {accessQuery.isError && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
        >
          Access configuration could not be loaded. Confirm that the RBAC
          migration has been applied and refresh this page.
          <button
            type="button"
            onClick={() => void accessQuery.refetch()}
            className="ml-2 font-semibold underline underline-offset-2"
          >
            Retry
          </button>
        </div>
      )}

      {accessQuery.data && (
        <>
          <section className="grid gap-4 sm:grid-cols-2">
            <article className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
              <div className="flex items-center gap-3">
                <span className="rounded-xl bg-brand-50 p-2.5 text-brand-600 dark:bg-brand-500/10">
                  <Users className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Admin members
                  </p>
                  <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                    {members.length}
                  </p>
                </div>
              </div>
            </article>
            <article className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
              <div className="flex items-center gap-3">
                <span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600 dark:bg-emerald-500/10">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Admin permissions enabled
                  </p>
                  <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                    {assigned.size}
                    <span className="ml-1 text-sm font-normal text-gray-400">
                      / {accessQuery.data.permissions.length}
                    </span>
                  </p>
                </div>
              </div>
            </article>
          </section>

          <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
            <div className="border-b border-gray-100 px-5 py-5 dark:border-gray-800 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-gray-900 dark:text-white">
                    Admin role permissions
                  </h2>
                  <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">
                    Changes apply to every account with the Admin role.
                    Super Admin always retains full access.
                  </p>
                </div>
                {permissionMutation.isPending && (
                  <span className="inline-flex items-center gap-2 text-xs text-brand-600">
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                    Saving permission…
                  </span>
                )}
              </div>
            </div>

            <div className="divide-y divide-gray-100 px-5 dark:divide-gray-800 sm:px-6">
              {groups.map(([group, permissions]) => (
                <section key={group} className="py-5">
                  <div className="mb-2">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                      {groupLabels[group] ?? group}
                    </h3>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {groupDescriptions[group] ?? "Configure this capability."}
                    </p>
                  </div>
                  {permissions.map((permission) => (
                    <div key={permission.code}>
                      <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                        {permissionAction(permission)}
                      </div>
                      <PermissionRow
                        permission={permission}
                        enabled={assigned.has(permission.code)}
                        disabled={permissionMutation.isPending}
                        onToggle={(enabled) =>
                          permissionMutation.mutate({
                            permissionCode: permission.code,
                            enabled,
                          })
                        }
                      />
                    </div>
                  ))}
                </section>
              ))}
            </div>
          </section>

          <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
            <div className="border-b border-gray-100 px-5 py-5 dark:border-gray-800 sm:px-6">
              <h2 className="font-semibold text-gray-900 dark:text-white">
                Admin team
              </h2>
              <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">
                Existing accounts registered for administrative access.
              </p>
            </div>

            {members.length ? (
              <div className="divide-y divide-gray-100 dark:divide-gray-800">
                {members.map((member) => {
                  const isSuperAdmin =
                    member.role.toLowerCase() === "super_admin";
                  const active = member.isverified !== false;
                  return (
                    <div
                      key={member.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                          {[member.firstname, member.lastname]
                            .filter(Boolean)
                            .join(" ") || member.email}
                        </p>
                        <p className="mt-1 truncate text-xs text-gray-500 dark:text-gray-400">
                          {member.email}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            isSuperAdmin
                              ? "bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300"
                              : "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300"
                          }`}
                        >
                          {isSuperAdmin ? "Super Admin" : "Admin"}
                        </span>
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            active
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
                              : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                          }`}
                        >
                          {active ? "Active" : "Unverified"}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="px-6 py-10 text-center text-sm text-gray-500">
                No administrative members are registered.
              </p>
            )}

            <div className="border-t border-gray-100 bg-gray-50 px-5 py-4 dark:border-gray-800 dark:bg-gray-950/40 sm:px-6">
              <p className="text-xs leading-5 text-gray-500 dark:text-gray-400">
                Account creation and customer promotion are intentionally
                disabled. This workspace only manages permissions for existing
                Admin-role accounts; it does not create Supabase Auth users.
              </p>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
