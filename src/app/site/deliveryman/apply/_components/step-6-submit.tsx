
"use client";

import React, { useEffect, useState } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter, useSearchParams } from 'next/navigation';
import { z } from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Checkbox } from '@/components/ui/checkbox';
import Link from 'next/link';
import { submitRiderSchema } from '@/lib/schemas';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Loader2, Check, ShieldCheck } from 'lucide-react';
import { FormImageUpload } from '@/app/site/apply/_components/form-components';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import {
  fetchRegistrationRider,
  INVALID_REGISTRATION_LINK_MESSAGE,
  registrationAuthHeaders,
} from '../_lib/registration-client';

type SubmitFormValues = z.infer<typeof submitRiderSchema>;

export function Step6_Submit() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const [riderId, setRiderId] = useState<string | null>(null);
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const methods = useForm<SubmitFormValues>({
    resolver: zodResolver(submitRiderSchema),
    mode: 'onChange',
    defaultValues: {
        avatar1x1Url: null,
        accepted_terms: false as unknown as true,
    }
  });

  useEffect(() => {
    if (!token) {
      toast({ title: "Enlace inválido", description: INVALID_REGISTRATION_LINK_MESSAGE, variant: "destructive" });
      router.push('/site/deliveryman/apply');
      return;
    }
    fetchRegistrationRider(token)
      .then((payload) => setRiderId(payload.riderId))
      .catch((error: unknown) => {
        toast({
          title: "Enlace inválido",
          description: error instanceof Error ? error.message : INVALID_REGISTRATION_LINK_MESSAGE,
          variant: "destructive",
        });
      });
  }, [token, router, toast]);

  const onSubmit = async (data: SubmitFormValues) => {
    if (!token || !riderId) {
      toast({ title: "Error de autenticación", description: INVALID_REGISTRATION_LINK_MESSAGE, variant: "destructive" });
      router.push('/site/deliveryman/apply');
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      const formData = new FormData();
      // accepted_terms solo se valida en cliente; no se envía a la API.
      if (data.avatar1x1Url instanceof File) {
        formData.append('avatar1x1Url', data.avatar1x1Url);
      } else if(data.avatar1x1Url instanceof FileList && data.avatar1x1Url.length > 0) {
        formData.append('avatar1x1Url', data.avatar1x1Url[0]);
      }
      // Envío final: el servidor pasa a revisión e invalida el token. El cliente no envía `status`.
      formData.append('submit', 'true');

      const response = await fetch(`/api/riders/${riderId}`, {
        method: 'POST',
        headers: registrationAuthHeaders(token),
        body: formData,
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || "Error al guardar tu información.");
      }
      
      router.replace('/site/deliveryman/apply/submitted');

    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error al enviar la solicitud",
        description: error instanceof Error ? error.message : "No se pudo enviar tu solicitud.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <FormProvider {...methods}>
       <Form {...methods}>
        <form onSubmit={methods.handleSubmit(onSubmit)} className="space-y-8">
           <Alert>
              <ShieldCheck className="h-4 w-4"/>
              <AlertTitle>¡Casi terminas!</AlertTitle>
              <AlertDescription>
                Sube tu foto de perfil y revisa que toda tu información sea correcta antes de enviar la solicitud.
              </AlertDescription>
           </Alert>
            <div className="max-w-xs mx-auto">
                <FormImageUpload
                name="avatar1x1Url"
                label="Foto de Perfil (1:1)"
                description="Una foto clara de tu rostro, sin lentes de sol ni gorra."
                />
            </div>
            <div className="rounded-lg bg-slate-50 dark:bg-slate-800 p-4 border border-slate-200 dark:border-slate-700">
                <h3 className="font-semibold mb-2">Antes de enviar, confirma que:</h3>
                <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                    <li className="flex items-start"><Check className="h-4 w-4 mr-2 mt-0.5 text-primary shrink-0"/>Toda la información es correcta y verídica.</li>
                    <li className="flex items-start"><Check className="h-4 w-4 mr-2 mt-0.5 text-primary shrink-0"/>Las fotos y documentos son claros y legibles.</li>
                </ul>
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
             <div className="flex justify-between">
              <Button type="button" variant="outline" onClick={() => router.back()} disabled={isSubmitting}>
                Anterior
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Enviar Solicitud
              </Button>
            </div>
        </form>
      </Form>
    </FormProvider>
  );
}
