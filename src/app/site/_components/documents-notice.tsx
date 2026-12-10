import { FileText } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { getSupportContact } from '@/lib/legal-config';

interface DocumentsNoticeProps {
  documents: string[];
}

export function DocumentsNotice({ documents }: DocumentsNoticeProps) {
  const supportContact = getSupportContact();

  return (
    <Alert role="note">
      <FileText className="h-4 w-4" aria-hidden="true" />
      <AlertTitle>Te pediremos documentos importantes para tu registro</AlertTitle>
      <AlertDescription>
        <p>Ten a la mano:</p>
        <ul className="mt-1 list-disc space-y-0.5 pl-5">
          {documents.map((doc) => (
            <li key={doc}>{doc}</li>
          ))}
        </ul>
        <p className="mt-2">
          Si tienes alguna duda, comunícate con soporte.
          {supportContact ? ` Soporte: ${supportContact}` : ''}
        </p>
      </AlertDescription>
    </Alert>
  );
}
