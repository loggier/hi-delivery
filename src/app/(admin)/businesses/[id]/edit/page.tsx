"use client";

import { api } from "@/lib/api";
import { BusinessFormWrapper } from "../../business-form";
import { OwnerAccountCard } from "../owner-account-card";
import { useAuthStore } from "@/store/auth-store";
import { PageHeader } from "@/components/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { notFound, useParams } from "next/navigation";
import React from 'react';

export default function EditBusinessPage() {
  const params = useParams();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  
  const { data: business, isLoading: isLoadingBusiness, isError } = api.businesses.useGetOne(id);
  const { data: categories, isLoading: isLoadingCategories } = api.business_categories.useGetAll();
  const { data: zones, isLoading: isLoadingZones } = api.zones.useGetAll();

  const isMasterAdmin = useAuthStore((state) => state.user?.role_id === 'role-admin');

  const isLoading = isLoadingBusiness || isLoadingCategories || isLoadingZones;

  if (isError) {
    notFound();
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Editar Negocio" />
      {isLoading ? (
        <div className="space-y-8 rounded-md border p-8">
            <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
            </div>
            <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
            </div>
            <div className="flex justify-end gap-2">
                <Skeleton className="h-10 w-24" />
                <Skeleton className="h-10 w-32" />
            </div>
        </div>
      ) : (
        <>
          <BusinessFormWrapper 
            initialData={business} 
            categories={categories || []}
            zones={zones || []}
          />
          {isMasterAdmin && business?.id && (
            <div className="max-w-xl">
              <OwnerAccountCard businessId={business.id} />
            </div>
          )}
        </>
      )}
    </div>
  );
}
