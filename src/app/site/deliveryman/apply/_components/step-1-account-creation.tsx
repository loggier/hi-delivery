"use client";

import React from 'react';
import { useForm, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import { riderAccountCreationClientSchema } from '@/lib/schemas';
import { FormInput } from '@/app/site/apply/_components/form-components';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Checkbox } from '@/components/ui/checkbox';
import Link from 'next/link';
import { buildRegistrationStepUrl } from '../_lib/registration-client';

type AccountCreationFormValues = z.infer<typeof riderAccountCreationClientSchema>;

export function Step1_AccountCreation() {
  const router = useRouter();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const methods = useForm<AccountCreationFormValues>({
    resolver: zodResolver(riderAccountCreationClientSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phoneE164: '',
      password: '',
      passwordConfirmation: '',
      accepted_terms: false as unknown as true, // el esquema exige true; arranca sin marcar
    },
  });

  const onSubmit = async (data: AccountCreationFormValues) => {
    setIsSubmitting(true);
    
    try {
      // accepted_terms solo se valida en cliente; no se envía a la API.
      const { accepted_terms: _acceptedTerms, ...payload } = data;
      const response = await fetch('/api/riders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Ocurrió un error al crear la cuenta.');
      }
      
      toast({
        title: "Cuenta Creada Exitosamente",
        description: "Ahora completa el resto de tu información.",
        variant: "success",
      });
      if (typeof result.registrationToken !== 'string' || !result.registrationToken) {
        throw new Error('No se pudo iniciar tu registro. Intenta de nuevo.');
      }
      router.push(buildRegistrationStepUrl('personal-info', result.registrationToken));

    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error al crear la cuenta",
        description: error instanceof Error ? error.message : "No se pudo crear tu cuenta.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <FormProvider {...methods}>
      <Form {...methods}>
        <form onSubmit={methods.handleSubmit(onSubmit)} className="space-y-8">
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormInput name="firstName" label="Nombre(s)" placeholder="Ej. Juan" />
              <FormInput name="lastName" label="Apellido Paterno" placeholder="Ej. Pérez" />
              <FormInput name="email" label="Email" type="email" placeholder="tu.email@ejemplo.com" />
              <FormInput name="phoneE164" label="WhatsApp (requerido)" type="tel" placeholder="Ej. 5512345678 o +525512345678" description="Se usará para notificaciones y contacto."/>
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
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isSubmitting ? "Creando cuenta..." : "Crear Cuenta y Continuar"}
            </Button>
          </div>
        </form>
      </Form>
    </FormProvider>
  );
}
