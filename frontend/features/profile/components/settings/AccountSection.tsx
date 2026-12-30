'use client';

import { CreditCard, Eraser, LogOut, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { DeleteAccountDialog } from '@/features/auth/components/DeleteAccountDialog';

import { useProfileActions } from '../../hooks/useProfileActions';
import { SettingsAction } from './SettingsRow';

export default function AccountSection({
  canClear,
  isClearing,
  onClear,
}: {
  canClear: boolean;
  isClearing: boolean;
  onClear: () => void;
}) {
  const { handleLogout, isPending } = useProfileActions();
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  return (
    <>
      <SettingsAction
        title="Płatności i subskrypcja"
        description="Plan, historia płatności i zgody marketingowe."
      >
        <Button asChild variant="outline" size="lg" className="rounded-lg">
          <Link href="/dashboard/profile/payments">
            <CreditCard /> Zarządzaj
          </Link>
        </Button>
      </SettingsAction>

      <SettingsAction title="Wyloguj się" description="Zakończ sesję na tym urządzeniu.">
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="rounded-lg"
          onClick={handleLogout}
          disabled={isPending}
        >
          <LogOut /> {isPending ? 'Wylogowywanie...' : 'Wyloguj'}
        </Button>
      </SettingsAction>

      {canClear && (
        <SettingsAction
          title="Wyczyść profil"
          description="Usuwa dane profilu. Konto i tokeny zostają."
        >
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="rounded-lg"
                disabled={isClearing}
              >
                <Eraser /> Wyczyść profil
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="font-poppins">
              <AlertDialogHeader>
                <AlertDialogTitle>Wyczyścić profil?</AlertDialogTitle>
                <AlertDialogDescription>
                  Usuniemy wszystkie dane, które tu wpisano. Tej akcji nie można cofnąć.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Anuluj</AlertDialogCancel>
                <AlertDialogAction
                  onClick={onClear}
                  className="bg-destructive hover:bg-destructive/80 text-white"
                >
                  Wyczyść profil
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </SettingsAction>
      )}

      <SettingsAction
        title="Usuń konto"
        description="Trwale usuwa konto razem ze wszystkimi danymi."
      >
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="border-destructive/40 dark:hover:bg-destructive/15 rounded-lg text-red-400 hover:text-red-300"
          onClick={() => setIsDeleteDialogOpen(true)}
        >
          <Trash2 /> Usuń konto
        </Button>
      </SettingsAction>

      <DeleteAccountDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => setIsDeleteDialogOpen(false)}
      />
    </>
  );
}
