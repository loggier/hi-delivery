"use client";

import React from 'react';
import { useForm, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import { businessAccountCreationClientSchema } from '@/lib/schemas';
import { FormInput } from '@/app/site/apply/_components/form-components';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Checkbox } from '@/components/ui/checkbox';
import Link from 'next/link';
import { api } from '@/lib/api';

type AccountCreationFormValues = z.infer<typeof businessAccountCreationClientSchema>;

export function Step1_AccountCreation() {
  const router = useRouter();
  const { toast } = useToast();
  const createBusinessMutation = api.businesses.useCreateWithFormData();

  const methods = useForm<AccountCreationFormValues>({
    resolver: zodResolver(businessAccountCreationClientSchema),
    defaultValues: {
      owner_name: '',
      email: '',
      password: '',
      passwordConfirmation: '',
      accepted_terms: false as unknown as true, // el esquema exige true; arranca sin marcar
    },
  });

  const onSubmit = async (data: AccountCreationFormValues) => {
    try {
      const formData = new FormData();
      Object.entries(data).forEach(([key, value]) => {
          // accepted_terms solo se valida en cliente; la API copiaría claves desconocidas.
          if (key === 'accepted_terms') return;
          formData.append(key, String(value));
      });

      const result = await createBusinessMutation.mutateAsync(formData as any);
      
      if (result && result.businessId) {
        if (typeof window !== 'undefined') {
          sessionStorage.setItem('businessId', result.businessId);
        }
        toast({
          title: "Cuenta Creada Exitosamente",
          description: "Ahora completa el perfil de tu negocio.",
          variant: "success",
        });
        router.push(`/site/store/apply/business-info?id=${result.businessId}`);
      } else {
        throw new Error("No se pudo obtener el ID del negocio creado.");
      }
    } catch (error) {
      // The onError in useMutation will handle the toast
    }
  };

  return (
    <FormProvider {...methods}>
      <Form {...methods}>
        <form onSubmit={methods.handleSubmit(onSubmit)} className="space-y-8">
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormInput name="owner_name" label="Tu Nombre Completo" placeholder="Ej. Juan Pérez" />
              <FormInput name="email" label="Email de Contacto" type="email" placeholder="tu.email@ejemplo.com" />
              <FormInput name="password" label="Contraseña" type="password" placeholder="********" description="Mínimo 8 caracteres y una mayúscula, un número o un símbolo."/>
              <FormInput name="passwordConfirmation" label="Confirmar Contraseña" type="password" placeholder="********" />
            </div>
          </div>
          <FormField
            control={methods.control}
            name="accepted_terms"
            render={({ field }) => (
              <FormItem>
                <div className="flex flex-row items-start space-x-3 space-y-0">
                  <FormControl>
                    <Checkbox
                      checked={field.value === true}
                      onCheckedChange={(checked) => field.onChange(checked === true)}
                      onBlur={field.onBlur}
                      ref={field.ref}
                      aria-required="true"
                    />
                  </FormControl>
                  <FormLabel className="font-normal leading-snug">
                    He leído y acepto los{' '}
                    <Link href="/site/terminos" target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline underline-offset-2">
                      Términos y Condiciones
                    </Link>
                  </FormLabel>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="flex justify-end">
            <Button type="submit" disabled={createBusinessMutation.isPending}>
              {createBusinessMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {createBusinessMutation.isPending ? "Creando cuenta..." : "Crear Cuenta y Continuar"}
            </Button>
          </div>
        </form>
      </Form>
    </FormProvider>
  );
}
